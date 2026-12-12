import { connection } from "next/server";
import { generateJson, geminiConfigured } from "@/lib/ai/gemini";

/**
 * Setup check. Visit /api/health to see whether the Gemini key is set,
 * or /api/health?test=1 to make one tiny Gemini call and confirm the key works.
 */
export async function GET(req: Request) {
  await connection();
  const configured = geminiConfigured();
  const test = new URL(req.url).searchParams.get("test") === "1";
  if (!configured) {
    return Response.json({ ok: false, gemini: "GEMINI_API_KEY is not set — reports will use Roomee's built-in templates." });
  }
  if (!test) return Response.json({ ok: true, gemini: "Key is set. Add ?test=1 to this address to test it." });
  try {
    const { data, model } = await generateJson<{ reply: string }>({
      system: "Reply with the single word ready.",
      prompt: "Status check",
      schema: { type: "object", properties: { reply: { type: "string" } }, required: ["reply"] },
      effort: "minimal",
      temperature: 0,
      timeoutMs: 20_000,
    });
    return Response.json({ ok: true, gemini: "Working", model, reply: data.reply });
  } catch (err) {
    return Response.json({ ok: false, gemini: "Key is set but the test call failed", error: String((err as Error)?.message ?? err).slice(0, 400) }, { status: 502 });
  }
}

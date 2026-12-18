import { connection } from "next/server";
import { generateJson, geminiConfigured } from "@/lib/ai/gemini";
import { buildReport } from "@/lib/report";
import { PERSONAS } from "@/lib/personas";

/**
 * Setup checks:
 *   /api/health           — is the Gemini key set?
 *   /api/health?test=1    — one tiny Gemini call (uses 1 request of your quota)
 *   /api/health?report=1  — writes a full sample report and says whether Gemini succeeded (uses 1–2 requests)
 */
export const maxDuration = 300;

export async function GET(req: Request) {
  await connection();
  const params = new URL(req.url).searchParams;
  if (!geminiConfigured()) {
    return Response.json({ ok: false, gemini: "GEMINI_API_KEY is not set — reports will use Roomee's basic version." });
  }
  if (params.get("report") === "1") {
    const started = Date.now();
    const r = await buildReport(PERSONAS.sample_manager);
    const seconds = Math.round((Date.now() - started) / 1000);
    if (r.kind !== "report") return Response.json({ ok: false, result: r.kind, seconds });
    return Response.json(
      { ok: r.writer.source === "gemini", writer: r.writer, seconds, headline: r.narrative.headline },
      { status: r.writer.source === "gemini" ? 200 : 502 }
    );
  }
  if (params.get("test") !== "1") return Response.json({ ok: true, gemini: "Key is set. Add ?test=1 or ?report=1 to this address to test it." });
  try {
    const { data, model } = await generateJson<{ reply: string }>({
      system: "Reply with the single word ready.",
      prompt: "Status check",
      schema: { type: "object", properties: { reply: { type: "string" } }, required: ["reply"] },
      effort: "minimal",
      temperature: 0,
      idleMs: 30_000,
      maxMs: 40_000,
    });
    return Response.json({ ok: true, gemini: "Working", model, reply: data.reply });
  } catch (err) {
    return Response.json({ ok: false, gemini: "Key is set but the test call failed", error: String((err as Error)?.message ?? err).slice(0, 400) }, { status: 502 });
  }
}

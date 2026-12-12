import "server-only";
import { generateJson, geminiConfigured } from "./gemini";

/**
 * Crisis check: looks ONLY for explicit intent to self-harm or end one's life in the free-text answers.
 * Low mood, "stuck", "pointless", "no purpose" do NOT trigger it — those people get the full report.
 */
const EXPLICIT = [
  /\b(kill|hurt|harm|cut) (myself|my self)\b/i,
  /\b(end|take) (my|my own) life\b/i,
  /\bsuicid(e|al)\b/i,
  /\bwant(ing)? to die\b/i,
  /\bdon'?t want to (live|be alive)\b/i,
  /\bbetter off dead\b/i,
  /\b(khudkushi|aatmhatya|atmahatya)\b/i,
  /\bmar(na|ne) (chahta|chahti)\b/i,
  /\bjeena nahi(n)? chahta\b/i,
];

export function keywordCrisis(texts: string[]): boolean {
  return texts.some((t) => EXPLICIT.some((re) => re.test(t)));
}

export async function crisisCheck(texts: string[]): Promise<{ crisis: boolean; method: "keywords" | "model" | "none" }> {
  const joined = texts.map((t) => t.trim()).filter(Boolean);
  if (!joined.length) return { crisis: false, method: "none" };
  if (keywordCrisis(joined)) return { crisis: true, method: "keywords" };
  if (!geminiConfigured()) return { crisis: false, method: "keywords" };
  try {
    const { data } = await generateJson<{ explicitIntent: boolean }>({
      system:
        "You screen short free-text answers for EXPLICIT current intent or plans to self-harm or end one's life (in any language). Feeling low, stuck, hopeless, purposeless or nihilistic is NOT explicit intent. Answer true only for explicit intent or plans.",
      prompt: `Answers:\n${joined.map((t, i) => `${i + 1}. ${t}`).join("\n")}`,
      schema: { type: "object", properties: { explicitIntent: { type: "boolean" } }, required: ["explicitIntent"] },
      effort: "minimal",
      temperature: 0,
      timeoutMs: 20_000,
    });
    return { crisis: !!data.explicitIntent, method: "model" };
  } catch {
    return { crisis: false, method: "keywords" };
  }
}

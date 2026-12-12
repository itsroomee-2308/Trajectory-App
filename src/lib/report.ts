import "server-only";
import { analyze, type Analysis } from "./engine/analyze";
import { generateJson, geminiConfigured } from "./ai/gemini";
import { buildPrompt, SYSTEM_PROMPT, allowedNumberText } from "./ai/prompt";
import { narrativeSchema, type Narrative } from "./ai/narrative";
import { validateNarrative } from "./ai/validate";
import { fallbackNarrative } from "./ai/fallback";
import { crisisCheck } from "./ai/crisis";
import type { Answers } from "./questions";

export type ReportResult =
  | { kind: "crisis" }
  | { kind: "report"; analysis: Analysis; narrative: Narrative; writer: { source: "gemini" | "template"; model?: string; note?: string } };

export async function buildReport(answers: Answers): Promise<ReportResult> {
  const freeText = ["fiveYears", "anythingElse", "condition"].map((k) => String(answers[k] ?? ""));
  const analysis = analyze(answers);

  // Run the crisis screen and the writer in parallel to keep the wait short.
  const crisisP = crisisCheck(freeText);
  const writerP = writeNarrative(analysis);
  const crisis = await crisisP;
  if (crisis.crisis) return { kind: "crisis" };
  const writer = await writerP;
  return { kind: "report", analysis, ...writer };
}

async function writeNarrative(analysis: Analysis): Promise<{ narrative: Narrative; writer: { source: "gemini" | "template"; model?: string; note?: string } }> {
  if (!geminiConfigured()) {
    return { narrative: fallbackNarrative(analysis), writer: { source: "template", note: "GEMINI_API_KEY is not set" } };
  }
  const prompt = buildPrompt(analysis);
  const allowed = allowedNumberText(analysis, prompt);
  const schema = narrativeSchema(analysis.dataIds);
  let feedback = "";
  let lastNote = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const { data, model } = await generateJson<Narrative>({
        system: SYSTEM_PROMPT,
        prompt: feedback ? `${prompt}\n\nYOUR PREVIOUS DRAFT BROKE THESE RULES — fix them:\n${feedback}` : prompt,
        schema,
        effort: "low",
        temperature: 0.7,
      });
      const check = validateNarrative(data, allowed, analysis.dataIds);
      if (check.ok) return { narrative: data, writer: { source: "gemini", model } };
      feedback = check.issues.map((i) => `- ${i}`).join("\n");
      lastNote = `Validator: ${check.issues.join(" ")}`;
    } catch (err) {
      lastNote = `Gemini error: ${String((err as Error)?.message ?? err).slice(0, 300)}`;
      break;
    }
  }
  console.warn("[roomee] using template report:", lastNote);
  return { narrative: fallbackNarrative(analysis), writer: { source: "template", note: lastNote } };
}

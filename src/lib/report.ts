import "server-only";
import { analyze, type Analysis } from "./engine/analyze";
import { generateJson, geminiConfigured, GeminiError, type QueueWatcher } from "./ai/gemini";
import { buildPrompt, SYSTEM_PROMPT } from "./ai/prompt";
import { NARRATIVE_SCHEMA, type Narrative } from "./ai/narrative";
import { fallbackNarrative } from "./ai/fallback";
import { keywordCrisis } from "./ai/crisis";
import type { Answers } from "./questions";

export type Writer = { source: "gemini" | "template"; model?: string; reason?: "no_key" | "quota" | "busy" | "timeout" | "unavailable" | "other"; detail?: string };
export type ReportResult = { kind: "crisis" } | { kind: "report"; analysis: Analysis; narrative: Narrative; writer: Writer };

export async function buildReport(answers: Answers, onQueued?: QueueWatcher): Promise<ReportResult> {
  const freeText = ["fiveYears", "anythingElse", "condition"].map((k) => String(answers[k] ?? ""));
  if (keywordCrisis(freeText)) return { kind: "crisis" };

  const analysis = analyze(answers);
  if (!geminiConfigured()) return { kind: "report", analysis, narrative: fallbackNarrative(analysis), writer: { source: "template", reason: "no_key" } };

  try {
    // One Gemini request per report (plus retries only when needed) keeps usage low.
    const { data, model } = await generateJson<Narrative>(
      { system: SYSTEM_PROMPT, prompt: buildPrompt(analysis, answers), schema: NARRATIVE_SCHEMA, temperature: 1 },
      onQueued
    );
    if (data.explicitSelfHarmIntent) return { kind: "crisis" };
    return { kind: "report", analysis, narrative: tidy(data, analysis), writer: { source: "gemini", model } };
  } catch (err) {
    const reason = err instanceof GeminiError ? (err.kind === "quota" && err.daily ? "quota" : err.kind === "quota" ? "busy" : err.kind) : "other";
    console.warn("[roomee] using basic report:", String((err as Error)?.message ?? err));
    const detail = String((err as Error)?.message ?? err).slice(0, 300);
    return { kind: "report", analysis, narrative: fallbackNarrative(analysis), writer: { source: "template", reason, detail } };
  }
}

/** Fills any gaps so the page never breaks, without changing what Gemini wrote. */
function tidy(n: Narrative, a: Analysis): Narrative {
  const fb = fallbackNarrative(a);
  const out = { ...fb, ...n } as Narrative;
  out.areas = { ...fb.areas, ...(n.areas ?? {}) };
  for (const k of Object.keys(out.areas) as (keyof Narrative["areas"])[]) {
    out.areas[k] = { ...fb.areas[k], ...out.areas[k], score: a.scores[k] };
  }
  out.careerDeepDive = { ...fb.careerDeepDive, ...(n.careerDeepDive ?? {}) };
  out.moneyDeepDive = { ...fb.moneyDeepDive, ...(n.moneyDeepDive ?? {}) };
  out.healthDeepDive = { ...fb.healthDeepDive, ...(n.healthDeepDive ?? {}) };
  out.mindAndRelationships = { ...fb.mindAndRelationships, ...(n.mindAndRelationships ?? {}) };
  out.realisticTimeline = { ...fb.realisticTimeline, ...(n.realisticTimeline ?? {}) };
  for (const key of ["secondaryInfluences", "shortTerm", "midTerm", "longTerm", "probabilities", "hardTruths", "roadmap", "keyTakeaways", "sourcesReferred"] as const) {
    if (!Array.isArray(out[key]) || !(out[key] as unknown[]).length) (out as Record<string, unknown>)[key] = fb[key];
  }
  return out;
}

import "server-only";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

/**
 * Gemini (Google AI Studio) client.
 * Set GEMINI_API_KEY in the hosting settings. GEMINI_MODEL is optional (comma-separated list allowed).
 *
 * For each model, Roomee first asks for output in the exact report structure (structured output).
 * If Gemini rejects that request or returns broken JSON, it retries once in plain JSON mode with the
 * structure described in the prompt. If a model is missing, overloaded or out of free quota, the next
 * model in the list is tried.
 */
const DEFAULT_MODELS = ["gemini-3.6-flash", "gemini-3.8-flash"];

export function geminiConfigured(): boolean {
  return !!process.env.GEMINI_API_KEY;
}

function models(): string[] {
  const chosen = (process.env.GEMINI_MODEL ?? "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  return Array.from(new Set([...chosen, ...DEFAULT_MODELS]));
}

let client: GoogleGenAI | null = null;
function ai(): GoogleGenAI {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not set");
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

export class GeminiError extends Error {
  constructor(
    message: string,
    public readonly kind: "quota" | "timeout" | "unavailable" | "other"
  ) {
    super(message);
  }
}

function classify(msg: string): GeminiError["kind"] {
  if (/429|RESOURCE_EXHAUSTED|quota|rate limit/i.test(msg)) return "quota";
  if (/timed out|deadline/i.test(msg)) return "timeout";
  if (/model.*not found|404|not supported for|does not exist|UNAVAILABLE|503|overloaded|PERMISSION_DENIED/i.test(msg)) return "unavailable";
  return "other";
}

/** Pulls the JSON object out of a reply, even if it's wrapped in ``` fences or has text around it. */
function parseJson<T>(text: string): T {
  const t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try {
    return JSON.parse(t) as T;
  } catch {
    const start = t.indexOf("{");
    const end = t.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(t.slice(start, end + 1)) as T;
    throw new Error("no JSON object found");
  }
}

async function callOnce<T>(model: string, mode: "schema" | "plain", opts: GenerateOpts): Promise<T> {
  const isGemini3 = model.startsWith("gemini-3");
  const level = opts.effort === "minimal" ? ThinkingLevel.MINIMAL : opts.effort === "medium" ? ThinkingLevel.MEDIUM : ThinkingLevel.LOW;
  const prompt =
    mode === "schema"
      ? opts.prompt
      : `${opts.prompt}\n\nReturn ONLY one JSON object (no markdown, no commentary) that follows this JSON Schema exactly — every required field, written in full:\n${JSON.stringify(opts.schema)}`;
  const res = await withTimeout(
    ai().models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: opts.system,
        responseMimeType: "application/json",
        ...(mode === "schema" ? { responseJsonSchema: opts.schema } : {}),
        temperature: opts.temperature ?? 1,
        ...(isGemini3 ? { thinkingConfig: { thinkingLevel: level } } : {}),
      },
    }),
    opts.timeoutMs ?? 120_000
  );
  const text = res.text ?? "";
  const finish = res.candidates?.[0]?.finishReason ?? "unknown";
  if (!text) throw new Error(`Gemini returned no text (finish reason: ${finish}${res.promptFeedback?.blockReason ? `, blocked: ${res.promptFeedback.blockReason}` : ""})`);
  try {
    return parseJson<T>(text);
  } catch {
    throw new Error(`Gemini's reply wasn't complete JSON (${text.length} characters, finish reason: ${finish})`);
  }
}

type GenerateOpts = {
  system: string;
  prompt: string;
  schema: object;
  effort?: "minimal" | "low" | "medium";
  temperature?: number;
  timeoutMs?: number;
};

export async function generateJson<T>(opts: GenerateOpts): Promise<{ data: T; model: string }> {
  let last: GeminiError | null = null;
  for (const model of models()) {
    for (const mode of ["schema", "plain"] as const) {
      try {
        return { data: await callOnce<T>(model, mode, opts), model };
      } catch (err) {
        const msg = String((err as Error)?.message ?? err);
        last = new GeminiError(`${model} (${mode}): ${msg.slice(0, 600)}`, classify(msg));
        console.warn("[roomee] Gemini call failed:", last.message);
        if (last.kind !== "other") break; // quota/missing/busy → next model; timeout → stop below
      }
    }
    if (last && last.kind === "timeout") break;
    if (last && last.kind === "other") break; // both modes failed for a non-quota reason
  }
  throw last ?? new GeminiError("No Gemini model configured", "other");
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`Gemini timed out after ${ms / 1000}s`)), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      }
    );
  });
}

import "server-only";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

/**
 * Gemini (Google AI Studio) client.
 * Set GEMINI_API_KEY in the hosting settings. GEMINI_MODEL is optional.
 * If a model isn't available on the account, or its free-tier quota is used up,
 * the next model in the list is tried.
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
  if (/not found|404|not supported|permission|403|does not exist|unavailable|503|overloaded/i.test(msg)) return "unavailable";
  return "other";
}

export async function generateJson<T>(opts: {
  system: string;
  prompt: string;
  schema: object;
  effort?: "minimal" | "low" | "medium";
  temperature?: number;
  maxOutputTokens?: number;
  timeoutMs?: number;
}): Promise<{ data: T; model: string }> {
  let last: GeminiError | null = null;
  for (const model of models()) {
    try {
      const isGemini3 = model.startsWith("gemini-3");
      const level = opts.effort === "minimal" ? ThinkingLevel.MINIMAL : opts.effort === "medium" ? ThinkingLevel.MEDIUM : ThinkingLevel.LOW;
      const res = await withTimeout(
        ai().models.generateContent({
          model,
          contents: opts.prompt,
          config: {
            systemInstruction: opts.system,
            responseMimeType: "application/json",
            responseJsonSchema: opts.schema,
            temperature: opts.temperature ?? 1,
            ...(opts.maxOutputTokens ? { maxOutputTokens: opts.maxOutputTokens } : {}),
            ...(isGemini3 ? { thinkingConfig: { thinkingLevel: level } } : {}),
          },
        }),
        opts.timeoutMs ?? 120_000
      );
      const text = res.text ?? "";
      try {
        return { data: JSON.parse(text) as T, model };
      } catch {
        throw new Error(`Gemini returned text that isn't valid JSON (${text.length} characters, finish reason ${res.candidates?.[0]?.finishReason ?? "unknown"})`);
      }
    } catch (err) {
      const msg = String((err as Error)?.message ?? err);
      last = new GeminiError(`${model}: ${msg.slice(0, 500)}`, classify(msg));
      console.warn("[roomee] Gemini call failed:", last.message);
      // Try the next model only when this one is missing, overloaded or out of quota.
      if (last.kind === "other" || last.kind === "timeout") break;
    }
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

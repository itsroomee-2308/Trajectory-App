import "server-only";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

/**
 * Gemini (Google AI Studio) client.
 * Set GEMINI_API_KEY in the hosting settings. GEMINI_MODEL is optional.
 * If the chosen model isn't available, the next one in the list is tried.
 */
const FALLBACK_MODELS = ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-2.5-flash"];

export function geminiConfigured(): boolean {
  return !!process.env.GEMINI_API_KEY;
}

function models(): string[] {
  const chosen = process.env.GEMINI_MODEL?.trim();
  return Array.from(new Set([...(chosen ? [chosen] : []), ...FALLBACK_MODELS]));
}

let client: GoogleGenAI | null = null;
function ai(): GoogleGenAI {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not set");
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

export async function generateJson<T>(opts: {
  system: string;
  prompt: string;
  schema: object;
  effort?: "minimal" | "low";
  temperature?: number;
  timeoutMs?: number;
}): Promise<{ data: T; model: string }> {
  let lastErr: unknown;
  for (const model of models()) {
    try {
      const isGemini3 = model.startsWith("gemini-3");
      const res = await withTimeout(
        ai().models.generateContent({
          model,
          contents: opts.prompt,
          config: {
            systemInstruction: opts.system,
            responseMimeType: "application/json",
            responseJsonSchema: opts.schema,
            temperature: opts.temperature ?? 0.6,
            ...(isGemini3
              ? { thinkingConfig: { thinkingLevel: opts.effort === "minimal" ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW } }
              : {}),
          },
        }),
        opts.timeoutMs ?? 90_000
      );
      const text = res.text ?? "";
      return { data: JSON.parse(text) as T, model };
    } catch (err) {
      lastErr = err;
      const msg = String((err as Error)?.message ?? err);
      // Only fall through to the next model when this one doesn't exist or isn't allowed.
      if (!/not found|404|not supported|permission|403|unavailable for|does not exist/i.test(msg)) break;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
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

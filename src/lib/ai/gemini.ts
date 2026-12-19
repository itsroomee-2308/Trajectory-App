import "server-only";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

/**
 * Gemini (Google AI Studio) client.
 *
 * Settings (Render → Environment):
 *   GEMINI_API_KEY      required
 *   GEMINI_MODEL        optional, comma-separated list; the next is tried if one is missing or out of quota
 *   GEMINI_THINKING     optional: "low" (default, faster) or "medium" (deeper, slower)
 *   GEMINI_CONCURRENCY  optional: how many reports Gemini writes at once (default 2; raise to 6+ on a paid key)
 *
 * Reliability:
 *   - Replies are streamed, so a long report doesn't hit a fixed time limit; we only give up if
 *     Gemini goes silent for too long (GEMINI_IDLE_SECONDS, default 90) or the whole call passes
 *     a hard cap (GEMINI_MAX_SECONDS, default 280).
 *   - Short "busy" or per-minute limit errors are retried after a pause.
 *   - Calls are queued so a burst of users doesn't hit Gemini's per-minute limit all at once.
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
  client ??= new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    ...(process.env.GEMINI_BASE_URL ? { httpOptions: { baseUrl: process.env.GEMINI_BASE_URL } } : {}),
  });
  return client;
}

export class GeminiError extends Error {
  constructor(
    message: string,
    public readonly kind: "quota" | "timeout" | "unavailable" | "other",
    public readonly daily = false
  ) {
    super(message);
  }
}

function classify(msg: string): GeminiError["kind"] {
  if (/429|RESOURCE_EXHAUSTED|quota|rate limit/i.test(msg)) return "quota";
  if (/timed out|went silent|deadline/i.test(msg)) return "timeout";
  if (/model.*not found|404|not supported for|does not exist|UNAVAILABLE|503|500|INTERNAL|overloaded|PERMISSION_DENIED/i.test(msg)) return "unavailable";
  return "other";
}
const isDailyQuota = (msg: string) => /per ?day|PerDay|daily/i.test(msg);
const retryAfterMs = (msg: string) => {
  const m = msg.match(/retry(?:Delay)?["':\s]*in?\s*"?(\d+(?:\.\d+)?)s/i) ?? msg.match(/"retryDelay":\s*"(\d+)s"/);
  return m ? Math.min(60_000, Math.ceil(parseFloat(m[1]) * 1000)) : 20_000;
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ── A small queue so only a few Gemini calls run at once ──────────────────
const MAX_PARALLEL = Math.max(1, Number(process.env.GEMINI_CONCURRENCY ?? 2));
let running = 0;
const waiting: (() => void)[] = [];
export function queueLength() {
  return waiting.length;
}
/** onQueued receives a function that returns the caller's current place in line (0 = running). */
export type QueueWatcher = (place: () => number) => void;
async function withSlot<T>(fn: () => Promise<T>, onQueued?: QueueWatcher): Promise<T> {
  if (running >= MAX_PARALLEL) {
    let me: () => void = () => {};
    const turn = new Promise<void>((resolve) => {
      me = resolve;
    });
    waiting.push(me);
    onQueued?.(() => waiting.indexOf(me) + 1);
    await turn;
  }
  running++;
  try {
    return await fn();
  } finally {
    running--;
    waiting.shift()?.();
  }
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

type GenerateOpts = {
  system: string;
  prompt: string;
  schema: object;
  effort?: "minimal" | "low" | "medium";
  temperature?: number;
  /** Give up if Gemini sends nothing for this long. */
  idleMs?: number;
  /** Give up after this long in total. */
  maxMs?: number;
};

async function streamOnce<T>(model: string, mode: "schema" | "plain", effort: NonNullable<GenerateOpts["effort"]>, opts: GenerateOpts, onStream?: StreamWatcher): Promise<T> {
  const isGemini3 = model.startsWith("gemini-3");
  const level = effort === "minimal" ? ThinkingLevel.MINIMAL : effort === "medium" ? ThinkingLevel.MEDIUM : ThinkingLevel.LOW;
  const prompt =
    mode === "schema"
      ? opts.prompt
      : `${opts.prompt}\n\nReturn ONLY one JSON object (no markdown, no commentary) that follows this JSON Schema exactly — every required field, written in full:\n${JSON.stringify(opts.schema)}`;

  const idleMs = opts.idleMs ?? Number(process.env.GEMINI_IDLE_SECONDS ?? 90) * 1000;
  const maxMs = opts.maxMs ?? Number(process.env.GEMINI_MAX_SECONDS ?? 280) * 1000;
  const controller = new AbortController();
  let idleTimer: ReturnType<typeof setTimeout> | undefined;
  let why = "";
  const armIdle = () => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      why = `Gemini went silent for ${Math.round(idleMs / 1000)}s`;
      controller.abort();
    }, idleMs);
  };
  const hardTimer = setTimeout(() => {
    why = `Gemini timed out after ${Math.round(maxMs / 1000)}s`;
    controller.abort();
  }, maxMs);

  let text = "";
  let finish = "unknown";
  try {
    armIdle();
    const stream = await ai().models.generateContentStream({
      model,
      contents: prompt,
      config: {
        abortSignal: controller.signal,
        systemInstruction: opts.system,
        responseMimeType: "application/json",
        ...(mode === "schema" ? { responseJsonSchema: opts.schema } : {}),
        temperature: opts.temperature ?? 1,
        ...(isGemini3 ? { thinkingConfig: { thinkingLevel: level } } : {}),
      },
    });
    for await (const chunk of stream) {
      armIdle(); // thinking and text chunks both count as "still working"
      if (chunk.text) {
        text += chunk.text;
        onStream?.({ type: "text", text });
      }
      finish = chunk.candidates?.[0]?.finishReason ?? finish;
    }
  } catch (err) {
    if (why) throw new Error(why);
    throw err;
  } finally {
    clearTimeout(idleTimer);
    clearTimeout(hardTimer);
  }
  if (!text) throw new Error(`Gemini returned no text (finish reason: ${finish})`);
  try {
    return parseJson<T>(text);
  } catch {
    throw new Error(`Gemini's reply wasn't complete JSON (${text.length} characters, finish reason: ${finish})`);
  }
}

/** Real progress while Gemini works: "retry" when an attempt restarts, "text" with everything written so far. */
export type StreamWatcher = (e: { type: "start" } | { type: "text"; text: string } | { type: "retry"; why: string }) => void;

export async function generateJson<T>(opts: GenerateOpts, onQueued?: QueueWatcher, onStream?: StreamWatcher): Promise<{ data: T; model: string }> {
  return withSlot(async () => {
    let last: GeminiError | null = null;
    const baseEffort = opts.effort ?? ((process.env.GEMINI_THINKING as GenerateOpts["effort"]) || "low");
    for (const model of models()) {
      // Up to 4 tries per model: schema → (busy/limit pause) → plain JSON → lighter thinking after a timeout.
      let mode: "schema" | "plain" = "schema";
      let effort = baseEffort;
      for (let attempt = 0; attempt < 4; attempt++) {
        try {
          onStream?.({ type: attempt === 0 && model === models()[0] ? "start" : "retry", why: last?.kind ?? "" } as Parameters<StreamWatcher>[0]);
          return { data: await streamOnce<T>(model, mode, effort, opts, onStream), model };
        } catch (err) {
          const msg = String((err as Error)?.message ?? err);
          const kind = classify(msg);
          last = new GeminiError(`${model} (${mode}, ${effort}): ${msg.slice(0, 600)}`, kind, kind === "quota" && isDailyQuota(msg));
          console.warn("[roomee] Gemini call failed:", last.message);
          if (kind === "quota" && !last.daily && attempt < 2) {
            await sleep(retryAfterMs(msg)); // per-minute limit: wait and try again
            continue;
          }
          if (kind === "unavailable" && /503|UNAVAILABLE|overloaded|500|INTERNAL/i.test(msg) && attempt < 2) {
            await sleep(5_000 * (attempt + 1)); // Gemini busy: short pause, try again
            continue;
          }
          if (kind === "timeout" && effort !== "minimal" && attempt < 3) {
            effort = effort === "medium" ? "low" : "minimal"; // think less, answer sooner
            continue;
          }
          if (kind === "other" && mode === "schema") {
            mode = "plain"; // structure rejected or broken JSON: ask again without the strict schema
            continue;
          }
          break; // daily quota, missing model, or still failing → next model
        }
      }
    }
    throw last ?? new GeminiError("No Gemini model configured", "other");
  }, onQueued);
}

import { z } from "zod";
import { ALL_QUESTIONS, type Answers } from "@/lib/questions";
import { startJob, getJob } from "@/lib/jobs";
import { hasUsed, identityFrom } from "@/lib/usage";

export const maxDuration = 300;

// Best-effort rate limit per IP (resets when the server restarts). Protects the Gemini key from abuse.
const hits = new Map<string, number[]>();
const LIMIT = Number(process.env.REPORTS_PER_HOUR_PER_IP ?? 6);

const answerValue = z.union([z.string().max(1000), z.number().finite(), z.array(z.string().max(40)).max(10)]);
const body = z.object({ answers: z.record(z.string().max(40), answerValue), deviceId: z.string().max(80).optional(), fingerprint: z.string().max(80).optional() });

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3600_000);
  if (recent.length >= LIMIT) {
    return Response.json({ error: "You've made several reports in the last hour. Please try again a little later." }, { status: 429 });
  }
  hits.set(ip, [...recent, now]);

  let parsed;
  try {
    parsed = body.parse(await req.json());
  } catch {
    return Response.json({ error: "Your answers couldn't be read. Please go back and try again." }, { status: 400 });
  }

  const answers: Answers = {};
  const missing: string[] = [];
  for (const q of ALL_QUESTIONS) {
    const v = parsed.answers[q.id];
    const empty = v === undefined || v === "" || (Array.isArray(v) && v.length === 0);
    if (empty) {
      if (!q.optional) missing.push(q.label);
      continue;
    }
    if (q.kind === "number" || q.kind === "scale") {
      const n = typeof v === "number" ? v : Number(v);
      const min = q.kind === "number" ? q.min : 1;
      const max = q.kind === "number" ? q.max : q.steps;
      if (!Number.isFinite(n) || n < min || n > max) {
        missing.push(q.label);
        continue;
      }
      answers[q.id] = n;
    } else if (q.kind === "select") {
      if (typeof v !== "string" || !q.options.some((o) => o.value === v)) {
        missing.push(q.label);
        continue;
      }
      answers[q.id] = v;
    } else if (q.kind === "multi") {
      answers[q.id] = (Array.isArray(v) ? v : [String(v)]).filter((x) => q.options.some((o) => o.value === x));
    } else {
      answers[q.id] = String(v).slice(0, q.maxLength ?? 600);
    }
  }
  if (missing.length) {
    return Response.json({ error: `Please answer: ${missing.slice(0, 3).join("; ")}${missing.length > 3 ? "…" : ""}` }, { status: 400 });
  }

  // One full report per person (see src/lib/usage.ts).
  const identity = identityFrom(req, parsed);
  const prior = await hasUsed(identity);
  if (prior.used) {
    return Response.json({ used: true, at: prior.at, error: "You've already received your Roomee report." }, { status: 403 });
  }

  // Start the report in the background; the browser checks on it with GET /api/report?id=…
  return Response.json({ jobId: startJob(answers, identity) });
}

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") ?? "";
  const job = getJob(id);
  if (!job) {
    return Response.json({ status: "missing", error: "This report request has expired or the server restarted. Please submit again — your answers are saved." }, { status: 404 });
  }
  if (job.status === "done") return Response.json({ status: "done", result: job.result });
  if (job.status === "failed") return Response.json({ status: "failed", error: job.error }, { status: 500 });
  return Response.json({ status: job.status, position: job.position });
}

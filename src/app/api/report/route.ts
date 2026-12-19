import { z } from "zod";
import { cleanAnswers } from "@/lib/clean-answers";
import { startJob, getJob } from "@/lib/jobs";
import { hasUsed, identityFrom } from "@/lib/usage";

export const maxDuration = 300;

// Best-effort rate limit per IP (resets when the server restarts). Protects the Gemini key from abuse.
const hits = new Map<string, number[]>();
const LIMIT = Number(process.env.REPORTS_PER_HOUR_PER_IP ?? 6);

const answerValue = z.union([z.string().max(1000), z.number().finite(), z.array(z.string().max(40)).max(15)]);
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

  const { answers, missing } = cleanAnswers(parsed.answers);
  if (missing.length) {
    return Response.json({ error: "Please tell us your age, where you live and your work situation — the report needs those." }, { status: 400 });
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
  return Response.json({ status: job.status, position: job.position, stage: job.stage, stageSeconds: job.stageSeconds, elapsedSeconds: job.elapsedSeconds, written: job.written, retrying: job.retrying });
}

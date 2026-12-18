import "server-only";
import { randomUUID } from "node:crypto";
import { buildReport, type ReportResult } from "./report";
import type { Answers } from "./questions";
import { markUsed, type Identity } from "./usage";

/**
 * Report jobs. Building a report can take a few minutes, and phones often drop long-waiting
 * requests, so the browser starts a job and then checks on it every few seconds.
 * Jobs live in this server's memory for 30 minutes (Roomee runs as one server on Render).
 */
type Job = {
  status: "working" | "done" | "failed";
  place?: () => number; // current place in the queue; 0 = being written
  createdAt: number;
  result?: ReportResult;
  error?: string;
};

const jobs = new Map<string, Job>();
const KEEP_MS = 30 * 60_000;

function sweep() {
  const now = Date.now();
  for (const [id, j] of jobs) if (now - j.createdAt > KEEP_MS) jobs.delete(id);
}

export function startJob(answers: Answers, identity?: Identity): string {
  sweep();
  const id = randomUUID();
  const job: Job = { status: "working", createdAt: Date.now() };
  jobs.set(id, job);
  buildReport(answers, (place) => {
    job.place = place;
  })
    .then(async (result) => {
      // Only a full AI-written report counts as the person's one report.
      if (identity && result.kind === "report" && result.writer.source === "gemini") await markUsed(identity);
      job.result = result;
      job.status = "done";
    })
    .catch((err) => {
      console.error("[roomee] report job failed", err);
      job.error = "Something went wrong while building your report. Please try again.";
      job.status = "failed";
    });
  return id;
}

export function getJob(id: string) {
  const job = jobs.get(id);
  if (!job) return undefined;
  const position = job.status === "working" ? (job.place?.() ?? 0) : 0;
  return { status: job.status === "working" && position > 0 ? ("queued" as const) : job.status, position, result: job.result, error: job.error };
}

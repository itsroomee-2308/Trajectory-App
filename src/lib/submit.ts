"use client";

import type { Answers } from "./questions";
import { identity } from "./identity";

export const DRAFT_KEY = "roomee-draft-v3";
export const JOB_KEY = "roomee-job-v3";
export const REPORT_KEY = "roomee-report-v3";

export type Stage = "understanding" | "reading" | "connecting" | "exploring" | "mapping" | "done";
export type JobStatus = {
  status: "queued" | "working" | "done" | "failed" | "missing";
  position?: number;
  stage?: Stage;
  stageSeconds?: number;
  elapsedSeconds?: number;
  written?: number;
  retrying?: boolean;
  result?: unknown;
  error?: string;
};

export class AlreadyUsedError extends Error {
  constructor() {
    super("You've already received your Roomee report.");
  }
}

/** Asks the server whether this person has already had their full report. */
export async function checkEligibility(): Promise<{ used: boolean }> {
  try {
    const res = await fetch("/api/eligibility", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(await identity()) });
    const j = await res.json();
    return { used: !!j.used };
  } catch {
    return { used: false }; // never block someone because the check itself failed
  }
}

/** Sends the answers and returns the job ID. The job ID is kept so the person can leave and come back. */
export async function startReport(answers: Answers): Promise<string> {
  const res = await fetch("/api/report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers, ...(await identity()) }) });
  const data = await res.json().catch(() => ({}));
  if (res.status === 403 && data.used) throw new AlreadyUsedError();
  if (!res.ok || !data.jobId) throw new Error(data?.error || "Your answers couldn't be sent. Please try again.");
  try {
    localStorage.setItem(JOB_KEY, JSON.stringify({ id: data.jobId, at: Date.now() }));
  } catch {}
  return data.jobId as string;
}

export function savedJob(): string | null {
  try {
    const raw = localStorage.getItem(JOB_KEY);
    if (!raw) return null;
    const j = JSON.parse(raw) as { id: string; at: number };
    return Date.now() - j.at < 30 * 60_000 ? j.id : null; // the server keeps jobs for 30 minutes
  } catch {
    return null;
  }
}

export function clearJob() {
  try {
    localStorage.removeItem(JOB_KEY);
  } catch {}
}

/** One check on a job. Network hiccups come back as null so the caller can simply try again. */
export async function checkJob(id: string): Promise<JobStatus | null> {
  try {
    const r = await fetch(`/api/report?id=${encodeURIComponent(id)}`, { cache: "no-store" });
    return (await r.json()) as JobStatus;
  } catch {
    return null;
  }
}

export function saveReport(result: unknown) {
  const s = JSON.stringify(result);
  try {
    sessionStorage.setItem(REPORT_KEY, s);
  } catch {}
  try {
    localStorage.setItem(REPORT_KEY, s);
  } catch {}
}

export function loadReport<T>(): T | null {
  try {
    const raw = sessionStorage.getItem(REPORT_KEY) ?? localStorage.getItem(REPORT_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export type Draft = { answers: Answers; at: { chapter: number; index: number } | null; doneChapters: string[]; skipped: string[] };

export function loadDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

export function saveDraft(d: Draft) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
  } catch {}
}

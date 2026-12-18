"use client";

import type { Answers } from "./questions";
import { identity } from "./identity";

export const DRAFT_KEY = "roomee-draft-v1";
export const REPORT_KEY = "roomee-report-v1";

export type Progress = { status: "sending" | "queued" | "working"; position?: number };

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

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Starts a report on the server and waits for it, checking every few seconds.
 * Survives brief network drops (common on phones) by simply checking again.
 */
export async function requestReport(answers: Answers, onProgress: (p: Progress) => void): Promise<{ kind: "crisis" } | { kind: "report"; [k: string]: unknown }> {
  onProgress({ status: "sending" });
  const res = await fetch("/api/report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers, ...(await identity()) }) });
  const data = await res.json().catch(() => ({}));
  if (res.status === 403 && data.used) throw new AlreadyUsedError();
  if (!res.ok || !data.jobId) throw new Error(data?.error || "Your answers couldn't be sent. Please try again.");

  const started = Date.now();
  let networkErrors = 0;
  while (Date.now() - started < 12 * 60_000) {
    await sleep(3000);
    try {
      const r = await fetch(`/api/report?id=${encodeURIComponent(data.jobId)}`, { cache: "no-store" });
      const j = await r.json();
      networkErrors = 0;
      if (j.status === "done") return j.result;
      if (j.status === "failed" || j.status === "missing") throw new Error(j.error || "Something went wrong. Please try again.");
      onProgress({ status: j.status, position: j.position });
    } catch (e) {
      if (e instanceof Error && /try again|expired/i.test(e.message)) throw e;
      if (++networkErrors > 10) throw new Error("We lost the connection while building your report. Please check your internet and try again.");
    }
  }
  throw new Error("Your report is taking unusually long. Please try again in a few minutes.");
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

export function loadDraft(): Answers | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Answers) : null;
  } catch {
    return null;
  }
}

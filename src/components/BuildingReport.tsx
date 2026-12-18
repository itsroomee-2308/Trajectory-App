"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Answers } from "@/lib/questions";
import { AlreadyUsedError, requestReport, saveReport, type Progress } from "@/lib/submit";
import { markUsedLocally } from "@/lib/identity";

const LOADING = [
  "Matching you to people like you in national data…",
  "Running 4,000 simulations of your money…",
  "Checking IMF, RBI, PLFS and salary-survey figures…",
  "Working out your odds…",
  "Our AI is analysing your career, money, health and mind…",
  "Writing your report — straight talk, no sugar-coating…",
  "Going deep on your roadmap…",
  "Still writing — detailed reports can take a few minutes…",
];

/** Full-screen "building your report" state: starts the report, waits for it, then opens it. */
export default function BuildingReport({ answers, onError, onAlreadyUsed }: { answers: Answers; onError: (message: string) => void; onAlreadyUsed: () => void }) {
  const router = useRouter();
  const [idx, setIdx] = useState(0);
  const [progress, setProgress] = useState<Progress>({ status: "sending" });
  const started = useRef(false);

  useEffect(() => {
    const t = setInterval(() => setIdx((i) => Math.min(i + 1, LOADING.length - 1)), 10_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    requestReport(answers, setProgress)
      .then((result) => {
        if (result.kind === "crisis") {
          router.push("/support");
          return;
        }
        if ((result as { writer?: { source?: string } }).writer?.source === "gemini") markUsedLocally();
        saveReport(result);
        router.push("/report");
      })
      .catch((e) => (e instanceof AlreadyUsedError ? onAlreadyUsed() : onError((e as Error).message)));
  }, [answers, onError, onAlreadyUsed, router]);

  const queued = progress.status === "queued" && (progress.position ?? 0) > 0;
  return (
    <div className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-6 py-24 text-center" aria-live="polite">
      <div className="h-14 w-14 animate-spin rounded-full border-4 border-mint border-t-teal-600" aria-hidden />
      <h1 className="mt-8 text-2xl font-extrabold">{queued ? "You're in the queue" : "Building your forecast"}</h1>
      <p className="mt-3 text-navy-500">
        {queued ? `A few people are getting their reports right now. You're number ${progress.position} in line — it won't be long.` : LOADING[idx]}
      </p>
      <p className="mt-8 text-xs text-navy-300">This usually takes 1–3 minutes. You can keep this page open in the background.</p>
    </div>
  );
}

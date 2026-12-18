"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { REPORT_KEY } from "@/lib/submit";

/** Shown to someone who has already received their full report. */
export default function AlreadyUsed() {
  const [hasSaved, setHasSaved] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(REPORT_KEY) ?? sessionStorage.getItem(REPORT_KEY);
      const saved = raw ? JSON.parse(raw) : null;
      // Checking for a report saved in this browser.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setHasSaved(saved?.writer?.source === "gemini");
    } catch {}
  }, []);

  return (
    <div className="mx-auto flex max-w-xl flex-1 flex-col justify-center px-6 py-20">
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-700">One report per person</p>
      <h1 className="mt-2 text-3xl font-extrabold">You&apos;ve already received your Roomee report.</h1>
      <p className="mt-4 leading-relaxed text-navy-700">
        Each person gets one full, AI-written life forecast. It&apos;s built from your honest answers at one moment in time — retaking it to get a different answer
        doesn&apos;t change where your life is heading. What changes it is the roadmap.
      </p>
      {hasSaved ? (
        <Link href="/report" className="mt-8 inline-block w-fit rounded-full bg-teal-700 px-6 py-3 font-semibold text-white hover:bg-teal-800">
          View my report
        </Link>
      ) : (
        <p className="mt-6 rounded-2xl bg-sky/70 px-4 py-3 text-sm text-navy-700">
          Your report is saved in the browser and on the device where you took the assessment. Open Roomee there to see it again — and download it as a PDF so you always have it.
        </p>
      )}
      <Link href="/sample" className="mt-6 text-sm font-semibold text-teal-700 underline underline-offset-4">
        See a sample report
      </Link>
    </div>
  );
}

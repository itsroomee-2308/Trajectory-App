"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/Brand";
import { Report } from "@/components/Report";
import type { Analysis } from "@/lib/engine/analyze";
import type { Narrative } from "@/lib/ai/narrative";

type Stored = { kind: "report"; analysis: Analysis; narrative: Narrative; writer: { source: string; model?: string; reason?: string; detail?: string } };
const REPORT_KEY = "roomee-report-v1";

export default function ReportPage() {
  const [data, setData] = useState<Stored | null | undefined>(undefined);

  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = sessionStorage.getItem(REPORT_KEY) ?? localStorage.getItem(REPORT_KEY);
    } catch {}
    // Reading the report saved in this browser after the assessment.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setData(raw ? (JSON.parse(raw) as Stored) : null);
  }, []);

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {data === undefined && <p className="p-10 text-center text-navy-500">Loading your report…</p>}
        {data === null && (
          <div className="mx-auto max-w-lg px-6 py-24 text-center">
            <h1 className="text-2xl font-extrabold">No report here yet</h1>
            <p className="mt-3 text-navy-500">Reports are kept only in the browser that created them. Take the assessment to get yours.</p>
            <Link href="/assessment" className="mt-6 inline-block rounded-full bg-teal-700 px-6 py-3 font-semibold text-white">
              Start the assessment
            </Link>
          </div>
        )}
        {data && <Report analysis={data.analysis} narrative={data.narrative} writer={data.writer} />}
      </main>
      <SiteFooter />
    </>
  );
}

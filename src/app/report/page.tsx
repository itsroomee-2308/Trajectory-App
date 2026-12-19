"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/Brand";
import { Dashboard } from "@/components/dashboard/Dashboard";
import type { Writer } from "@/components/dashboard/shared";
import type { Analysis } from "@/lib/engine/analyze";
import type { Narrative } from "@/lib/ai/narrative";
import { loadReport } from "@/lib/submit";

type Stored = { kind: "report"; analysis: Analysis; narrative: Narrative; writer: Writer };

export default function ReportPage() {
  const [data, setData] = useState<Stored | null | undefined>(undefined);

  useEffect(() => {
    const r = loadReport<Stored>();
    // Reading the report saved in this browser (older-format reports can't be shown in the new dashboard).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setData(r && r.analysis?.version === 3 ? r : null);
  }, []);

  return (
    <>
      <SiteHeader />
      <div className="flex-1">
        {data === undefined && <p className="p-10 text-center text-navy-500">Loading your Life Dashboard…</p>}
        {data === null && (
          <div className="mx-auto max-w-lg px-6 py-24 text-center">
            <h1 className="text-2xl font-extrabold">No report here yet</h1>
            <p className="mt-3 text-navy-500">Reports are kept only in the browser that created them. Take your Life Journey to get yours.</p>
            <Link href="/assessment" className="mt-6 inline-block rounded-full bg-teal-700 px-6 py-3 font-semibold text-white">
              Start my journey
            </Link>
          </div>
        )}
        {data && <Dashboard analysis={data.analysis} narrative={data.narrative} writer={data.writer} />}
      </div>
      <SiteFooter />
    </>
  );
}

import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/Brand";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { analyze } from "@/lib/engine/analyze";
import { PERSONAS } from "@/lib/personas";
import { SAMPLE_NARRATIVE } from "@/lib/sample-narrative";

export const metadata: Metadata = { title: "Sample report — Roomee" };

export default function SamplePage() {
  const analysis = { ...analyze(PERSONAS.sample_manager), generatedAt: "2026-12-12T00:00:00.000Z" };
  return (
    <>
      <SiteHeader />
      <div className="flex-1">
        <Dashboard analysis={analysis} narrative={SAMPLE_NARRATIVE} writer={{ source: "gemini" }} sample />
      </div>
      <SiteFooter />
    </>
  );
}

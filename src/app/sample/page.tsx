import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/Brand";
import { Report } from "@/components/Report";
import { analyze } from "@/lib/engine/analyze";
import { fallbackNarrative } from "@/lib/ai/fallback";
import { PERSONAS } from "@/lib/personas";

export const metadata: Metadata = { title: "Sample report — Roomee" };

export default function SamplePage() {
  const analysis = { ...analyze(PERSONAS.pune_analyst), generatedAt: "2026-12-12T00:00:00.000Z" };
  const narrative = fallbackNarrative(analysis);
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <Report analysis={analysis} narrative={narrative} writer={{ source: "template" }} sample />
      </main>
      <SiteFooter />
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/Brand";

export const metadata: Metadata = { title: "Let's pause here — Roomee" };

export default function SupportPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-6 py-16">
        <h1 className="text-3xl font-extrabold">Let&apos;s pause the forecast here.</h1>
        <p className="mt-4 text-lg leading-relaxed text-navy-700">
          Something you wrote tells us you may be thinking about hurting yourself. A forecast can wait. Right now, talking to someone matters more.
        </p>
        <div className="mt-8 grid gap-3">
          <a href="tel:14416" className="rounded-3xl bg-navy p-6 text-white hover:bg-navy-700">
            <p className="text-sm text-teal">Free · confidential · 24/7</p>
            <p className="mt-1 text-2xl font-extrabold">Call Tele-MANAS: 14416</p>
            <p className="mt-1 text-sm text-white/70">India&apos;s national mental-health helpline, in many languages.</p>
          </a>
          <a href="tel:112" className="rounded-3xl border border-navy/10 bg-white p-6 hover:bg-ivory">
            <p className="text-xl font-bold">In immediate danger? Call 112</p>
          </a>
        </div>
        <p className="mt-8 text-navy-700">
          Your answers are still saved in this browser. When you feel ready, you can come back and get your full report — there&apos;s no charge and nothing is lost.
        </p>
        <Link href="/" className="mt-8 text-sm font-semibold text-teal-700 underline underline-offset-4">
          Back to the home page
        </Link>
      </main>
    </>
  );
}

import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/Brand";

export const metadata: Metadata = { title: "Terms — Roomee" };

export default function Terms() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-14 leading-relaxed">
        <p className="rounded-2xl bg-amber-soft px-4 py-3 text-sm text-amber-700">Draft — to be reviewed by a lawyer before public launch.</p>
        <h1 className="mt-6 text-3xl font-extrabold">Terms of use</h1>
        <h2 className="mt-8 text-xl font-bold">A forecast, not a certainty</h2>
        <p className="mt-2">
          Roomee&apos;s reports are data-based estimates built from your answers, public statistics and stated assumptions. The future is uncertain, and your real outcomes may be very different.
        </p>
        <h2 className="mt-8 text-xl font-bold">Not professional advice</h2>
        <p className="mt-2">
          Roomee is not medical, psychological, legal or financial advice. Health points describe risk, not a diagnosis — talk to a doctor. Money points describe general strategies — for investment advice, talk to a SEBI-registered investment adviser.
        </p>
        <h2 className="mt-8 text-xl font-bold">Your wellbeing</h2>
        <p className="mt-2">If you are in distress, call Tele-MANAS on 14416 (free, 24/7), or 112 in an emergency.</p>
        <h2 className="mt-8 text-xl font-bold">Fair use</h2>
        <p className="mt-2">Please don&apos;t misuse the service, scrape it or try to overload it. We may limit how many reports can be made in a short time.</p>
      </main>
      <SiteFooter />
    </>
  );
}

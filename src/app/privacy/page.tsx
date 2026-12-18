import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/Brand";

export const metadata: Metadata = { title: "Privacy — Roomee" };

export default function Privacy() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-14 leading-relaxed">
        <p className="rounded-2xl bg-amber-soft px-4 py-3 text-sm text-amber-700">Draft — to be reviewed by a lawyer before public launch.</p>
        <h1 className="mt-6 text-3xl font-extrabold">Privacy</h1>
        <p className="mt-4">Roomee is built to know as little about you as possible.</p>
        <h2 className="mt-8 text-xl font-bold">What we collect</h2>
        <p className="mt-2">Your answers to the assessment. No account, no email, no phone number. Your first name is optional.</p>
        <h2 className="mt-8 text-xl font-bold">How it is used</h2>
        <p className="mt-2">
          Your answers are sent once to our server to build your report. To write the report text, a summary of your answers and the results of our calculations are sent to Google&apos;s Gemini API, which may process data outside India. We do not save your answers or your report on our servers.
        </p>
        <h2 className="mt-8 text-xl font-bold">Where your report lives</h2>
        <p className="mt-2">Your answers and report are saved only in your own browser, so you can come back to them. Clearing your browser data deletes them.</p>
        <h2 className="mt-8 text-xl font-bold">One report per person</h2>
        <p className="mt-2">
          To give each person one full report, Roomee keeps a random device ID in a cookie and in your browser, and works out a device fingerprint from general
          settings (screen size, time zone, language and graphics). On our server we store only scrambled (hashed) versions of these, combined with part of your
          network address, and the date you received your report. They can&apos;t be turned back into your device details, and they&apos;re never linked to your answers.
        </p>
        <h2 className="mt-8 text-xl font-bold">Who can use Roomee</h2>
        <p className="mt-2">Roomee is for people aged 18 and over.</p>
        <h2 className="mt-8 text-xl font-bold">Contact</h2>
        <p className="mt-2">Questions about privacy: contact the Roomee team.</p>
      </main>
      <SiteFooter />
    </>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Analysis } from "@/lib/engine/analyze";
import type { Forecast, Narrative } from "@/lib/ai/narrative";
import { AREA_LABEL, type AreaId } from "@/lib/engine/score";
import { LIBRARY, formatDataValue } from "@/lib/data/library";
import { inr } from "@/lib/engine/util";
import { CHAPTERS } from "@/lib/questions";
import { AlreadyUsedError, loadDraft, startReport } from "@/lib/submit";
import { CHAPTER_TINT, ChapterIcon, GuideOrb } from "@/components/journey/Art";
import { LifeRadar, TwoFutures } from "@/components/Charts";
import { AREAS, AREA_CHAPTER, AreaBadge, Bullets, Card, Chance, Kicker, Meter, ScoreRing, TabTitle, Tip, bandStyle, has, type Writer } from "./shared";
import { PrintReport } from "./PrintReport";

type Tab = "overview" | "life" | "connections" | "future" | "roadmap" | "deep";
const TABS: { id: Tab; label: string; short: string; icon: React.ReactNode }[] = [
  { id: "overview", label: "Overview", short: "Overview", icon: <Icon d="M4 11.5 12 5l8 6.5M6 10v9h12v-9" /> },
  { id: "life", label: "My Life", short: "Life", icon: <Icon d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" /> },
  { id: "connections", label: "Connections", short: "Links", icon: <Icon d="M6 6h.01M18 6h.01M12 18h.01M7.5 7.5l3.5 9M16.5 7.5l-3.5 9M8 6h8" /> },
  { id: "future", label: "My Future", short: "Future", icon: <Icon d="M3.5 17h17M7 17a5 5 0 0 1 10 0M12 5.5v2.5M5.6 8.6l1.6 1.6M18.4 8.6l-1.6 1.6" /> },
  { id: "roadmap", label: "My Roadmap", short: "Roadmap", icon: <Icon d="M4 19c4-1 3-6 8-7s5-6 8-7M4 19h.01M20 5h.01" /> },
  { id: "deep", label: "Deep Insights", short: "Deep", icon: <Icon d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4" /> },
];

function Icon({ d }: { d: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

const REASON: Record<string, string> = {
  quota: "Roomee's AI has reached its daily limit, so this is the basic version built from our calculations. Try again tomorrow for your full AI-written report.",
  busy: "Lots of people are using Roomee right now and the AI hit its per-minute limit, so this is the basic version built from our calculations. Try again in a minute or two.",
  timeout: "The AI took too long to respond, so this is the basic version built from our calculations. Please try again in a few minutes.",
  unavailable: "The AI service is busy right now, so this is the basic version built from our calculations. Please try again in a few minutes.",
  no_key: "The AI isn't connected yet (GEMINI_API_KEY is not set), so this is the basic version built from our calculations.",
  other: "The AI couldn't write your report this time, so this is the basic version built from our calculations. Please try again.",
};

export function Dashboard({ analysis: a, narrative: n, writer, sample = false }: { analysis: Analysis; narrative: Narrative; writer?: Writer; sample?: boolean }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [openArea, setOpenArea] = useState<AreaId | null>(null);
  const isAi = writer?.source === "gemini" || sample;

  useEffect(() => {
    const read = () => {
      const h = window.location.hash.replace("#", "") as Tab;
      if (TABS.some((t) => t.id === h)) setTab(h);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const go = useCallback((t: Tab, area?: AreaId) => {
    setTab(t);
    if (area) setOpenArea(area);
    window.history.replaceState(null, "", `#${t}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const name = a.person.firstName;
  const date = new Date(a.generatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

  return (
    <>
      <div className="no-print mx-auto w-full max-w-7xl px-4 pb-24 pt-4 sm:px-6 lg:flex lg:gap-8 lg:pb-16 lg:pt-8">
        {/* Desktop: sticky left sidebar */}
        <aside className="hidden w-60 shrink-0 lg:block">
          <div className="sticky top-24">
            <div className="rounded-3xl bg-navy p-5 text-white">
              <p className="text-xs text-teal">{name ? `${name}'s` : "Your"} Life Dashboard</p>
              <p className="mt-1 font-display text-lg font-extrabold leading-snug">{n.identityName}</p>
              <p className="mt-1 text-xs text-white/50">{date}</p>
            </div>
            <nav className="mt-4 flex flex-col gap-1" aria-label="Report sections">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => go(t.id)}
                  aria-current={tab === t.id ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-2xl px-4 py-2.5 text-left text-[15px] font-semibold transition ${tab === t.id ? "bg-white text-navy shadow-sm" : "text-navy-500 hover:bg-white/60 hover:text-navy"}`}
                >
                  <span className={tab === t.id ? "text-teal-700" : ""}>{t.icon}</span>
                  {t.label}
                </button>
              ))}
            </nav>
            <button onClick={() => window.print()} className="mt-5 w-full rounded-full border border-navy/10 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-ivory">
              Download PDF summary
            </button>
          </div>
        </aside>

        {/* Mobile: sticky horizontal tabs */}
        <nav className="sticky top-[57px] z-10 -mx-4 mb-5 flex gap-1 overflow-x-auto border-b border-navy/5 bg-ivory/95 px-4 py-2 backdrop-blur lg:hidden" aria-label="Report sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => go(t.id)}
              aria-current={tab === t.id ? "page" : undefined}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition ${tab === t.id ? "bg-navy text-white" : "text-navy-500"}`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </nav>

        <main className="min-w-0 flex-1">
          {sample && (
            <p className="mb-5 rounded-2xl bg-lavender px-4 py-3 text-sm">
              <strong>Sample report for a made-up person.</strong> It shows the depth and style of a Roomee report. Yours is written by AI from your own answers.
            </p>
          )}
          {!isAi && <BasicBanner writer={writer} />}

          <div key={tab} className="fade-up">
            {tab === "overview" && <Overview a={a} n={n} go={go} date={date} />}
            {tab === "life" && <MyLife a={a} n={n} open={openArea} setOpen={setOpenArea} />}
            {tab === "connections" && <Connections a={a} n={n} />}
            {tab === "future" && <MyFuture a={a} n={n} />}
            {tab === "roadmap" && <MyRoadmap a={a} n={n} />}
            {tab === "deep" && <DeepInsights a={a} n={n} writer={writer} isAi={isAi} />}
          </div>

          <NextTab tab={tab} go={go} />
          <p className="mt-10 rounded-2xl bg-lavender px-5 py-4 text-sm">
            If any of this feels like too much, <strong>Tele-MANAS (14416)</strong> is free, confidential and open 24/7.
          </p>
          <div className="mt-6 flex flex-wrap gap-3 lg:hidden">
            <button onClick={() => window.print()} className="rounded-full bg-teal-700 px-5 py-3 text-sm font-semibold text-white">
              Download PDF summary
            </button>
            {sample && (
              <Link href="/assessment" className="rounded-full border border-navy/15 bg-white px-5 py-3 text-sm font-semibold">
                Get your own report
              </Link>
            )}
          </div>
        </main>
      </div>
      <PrintReport a={a} n={n} isAi={isAi} writer={writer} />
    </>
  );
}

function BasicBanner({ writer }: { writer?: Writer }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const retry = async () => {
    const d = loadDraft();
    if (!d) return setErr("Your answers aren't saved in this browser any more. Please go through the journey again.");
    setBusy(true);
    try {
      await startReport(d.answers);
      router.push("/generating");
    } catch (e) {
      setErr(e instanceof AlreadyUsedError ? "You've already received your full report." : (e as Error).message);
      setBusy(false);
    }
  };
  return (
    <div className="mb-5 rounded-2xl bg-amber-soft px-4 py-3 text-sm text-amber-700">
      <strong>Basic report. </strong>
      {REASON[writer?.reason ?? "other"] ?? REASON.other}
      {writer?.detail && <span className="mt-1 block font-mono text-xs opacity-80">Technical detail: {writer.detail}</span>}
      {writer?.reason !== "no_key" && (
        <button onClick={retry} disabled={busy} className="mt-3 block rounded-full bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60">
          {busy ? "Starting…" : "Try the AI report again"}
        </button>
      )}
      {err && <p className="mt-2">{err}</p>}
    </div>
  );
}

function NextTab({ tab, go }: { tab: Tab; go: (t: Tab) => void }) {
  const i = TABS.findIndex((t) => t.id === tab);
  const next = TABS[i + 1];
  if (!next) return null;
  return (
    <button onClick={() => go(next.id)} className="mt-10 flex w-full items-center justify-between rounded-3xl bg-white px-6 py-5 text-left transition hover:shadow-sm">
      <span>
        <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-navy-500">Next</span>
        <span className="font-display text-lg font-bold">{next.label}</span>
      </span>
      <span className="text-2xl text-teal-700">→</span>
    </button>
  );
}

// ── Overview ────────────────────────────────────────────────────────────────
function Overview({ a, n, go, date }: { a: Analysis; n: Narrative; go: (t: Tab, area?: AreaId) => void; date: string }) {
  const s = a.strongest;
  const p = a.priority;
  return (
    <div className="space-y-5">
      <header className="relative overflow-hidden rounded-[2rem] bg-navy p-6 text-white sm:p-9">
        <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-[#ffc58f] opacity-20 blur-2xl" />
        <div className="flex flex-col-reverse gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm text-teal">
              {a.person.firstName ? `${a.person.firstName}, your` : "Your"} trajectory identity · {date}
            </p>
            <h1 className="mt-2 text-4xl font-extrabold leading-tight sm:text-5xl">{n.identityName}</h1>
            {has(n.identityLine) && <p className="mt-3 text-lg leading-relaxed text-white/85">{n.identityLine}</p>}
          </div>
          <div className="shrink-0 text-center">
            <ScoreRing score={a.overall} light />
            <p className="text-xs text-white/60">
              Overall life score <Tip text="The average of your six area scores, each 0–100. Questions you skipped are left out, never counted against you." />
            </p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          <span className="rounded-full bg-teal/20 px-3 py-1 text-sm font-semibold text-teal">{n.trajectoryTitle || a.trajectory.primary}</span>
          {n.secondaryInfluences
            .filter((x) => x && x !== "—")
            .map((x) => (
              <span key={x} className="rounded-full bg-white/10 px-3 py-1 text-sm">
                {x}
              </span>
            ))}
        </div>
        <p className="mt-6 border-t border-white/10 pt-5 text-xl font-semibold leading-snug">{n.headline}</p>
        <p className="mt-3 leading-relaxed text-white/75">{n.outlook}</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {[
          { k: s, label: "Strongest area", tone: "bg-mint/70 border-teal/30" },
          { k: p, label: "Priority area", tone: "bg-[#fdf0ec] border-coral/40" },
        ].map(({ k, label, tone }) => (
          <Card key={label} tone={tone}>
            <div className="flex items-center gap-3">
              <AreaBadge area={k} size={40} />
              <div className="flex-1">
                <Kicker className={label === "Priority area" ? "!text-[#a14a37]" : ""}>{label}</Kicker>
                <p className="font-display text-xl font-extrabold">
                  {AREA_LABEL[k]} · {a.scores[k]}
                </p>
              </div>
            </div>
            <p className="mt-3 leading-relaxed text-navy-700">{n.areas[k]?.verdict}</p>
            <button onClick={() => go("life", k)} className="mt-3 text-sm font-semibold text-teal-700 hover:underline">
              See what&apos;s behind this →
            </button>
          </Card>
        ))}
      </div>

      <div>
        <h2 className="mb-3 mt-8 text-2xl font-extrabold">Your three biggest insights</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {n.topInsights.slice(0, 3).map((x, i) => {
            const area = (AREAS.includes(x.area as AreaId) ? x.area : a.priority) as AreaId;
            return (
              <Card key={i} className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="font-display text-3xl font-extrabold text-teal-600">{i + 1}</span>
                  <AreaBadge area={area} size={28} />
                </div>
                <h3 className="mt-3 text-lg font-bold leading-snug">{x.title}</h3>
                <p className="mt-2 flex-1 text-[15px] leading-relaxed text-navy-700">{x.detail}</p>
              </Card>
            );
          })}
        </div>
      </div>

      <Card className="mt-2">
        <div className="grid items-center gap-6 md:grid-cols-[1fr_1fr]">
          <LifeRadar data={AREAS.map((k) => ({ area: AREA_LABEL[k], score: a.scores[k] }))} />
          <div>
            <h2 className="text-2xl font-extrabold">Six dimensions of your life</h2>
            <div className="mt-4 space-y-3">
              {AREAS.map((k) => (
                <button key={k} onClick={() => go("life", k)} className="flex w-full items-center gap-3 text-left">
                  <span className="w-28 text-[15px] font-medium">{AREA_LABEL[k]}</span>
                  <span className="flex-1">
                    <Meter score={a.scores[k]} band={a.bands[k]} />
                  </span>
                  <span className="w-8 text-right font-display font-bold">{a.scores[k]}</span>
                </button>
              ))}
            </div>
            <button onClick={() => go("life")} className="mt-6 rounded-full bg-teal-700 px-6 py-3 font-semibold text-white hover:bg-teal-800">
              Explore my life dimensions
            </button>
          </div>
        </div>
      </Card>

      <Card>
        <Kicker>Your journey</Kicker>
        <p className="mt-1 text-[15px] text-navy-500">Badges for completing each chapter — they mark the journey, not your answers.</p>
        <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-8">
          {CHAPTERS.map((c) => (
            <div key={c.id} className="flex flex-col items-center text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full" style={{ background: CHAPTER_TINT[c.id].bg, color: CHAPTER_TINT[c.id].ink }}>
                <ChapterIcon id={c.id} size={22} />
              </span>
              <span className="mt-1.5 text-xs font-semibold">{c.badge.name}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ── My Life ─────────────────────────────────────────────────────────────────
function MyLife({ a, n, open, setOpen }: { a: Analysis; n: Narrative; open: AreaId | null; setOpen: (k: AreaId | null) => void }) {
  useEffect(() => {
    if (open) document.getElementById(`area-${open}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [open]);
  return (
    <div>
      <TabTitle kicker="My Life" title="Six dimensions, one life" intro={`Each area is scored 0–100 from your answers and compared with ${a.person.cohort}. Open any card to see what's behind it.`} />
      <div className="space-y-3">
        {AREAS.map((k) => {
          const x = n.areas[k];
          const isOpen = open === k;
          const r = a.areas[k];
          return (
            <div key={k} id={`area-${k}`} className="scroll-mt-32 overflow-hidden rounded-3xl border border-navy/5 bg-white">
              <button onClick={() => setOpen(isOpen ? null : k)} aria-expanded={isOpen} className="flex w-full items-center gap-4 p-5 text-left sm:p-6">
                <AreaBadge area={k} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="text-xl font-extrabold">{AREA_LABEL[k]}</h3>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${bandStyle[a.bands[k]].chip}`}>{bandStyle[a.bands[k]].label}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[15px] text-navy-700">{x.verdict}</p>
                  <div className="mt-3 flex items-center gap-3">
                    <Meter score={a.scores[k]} band={a.bands[k]} />
                    <span className="font-display text-lg font-extrabold">{a.scores[k]}</span>
                  </div>
                </div>
                <span className={`text-xl text-navy-300 transition ${isOpen ? "rotate-180" : ""}`}>⌄</span>
              </button>
              {isOpen && (
                <div className="fade-in border-t border-navy/5 px-5 pb-6 pt-5 sm:px-6">
                  {k === "finance" && <MoneyBreakdown a={a} />}
                  {has(x.analysis) && <p className="leading-relaxed text-navy-700">{x.analysis}</p>}
                  {has(x.versusPeers) && (
                    <p className="mt-4 rounded-2xl bg-sky/60 px-4 py-3 text-sm text-navy-700">
                      <span className="font-semibold text-navy">Versus people like you: </span>
                      {x.versusPeers}
                    </p>
                  )}
                  <div className="mt-5 grid gap-5 md:grid-cols-3">
                    {has(x.strengths) && (
                      <div>
                        <Kicker>What&apos;s working</Kicker>
                        <Bullets items={x.strengths} className="mt-2 text-sm text-navy-700" />
                      </div>
                    )}
                    {has(x.risks) && (
                      <div>
                        <Kicker className="!text-[#a14a37]">What needs attention</Kicker>
                        <Bullets items={x.risks} className="mt-2 text-sm text-navy-700" />
                      </div>
                    )}
                    {has(x.actions) && (
                      <div>
                        <Kicker className="!text-navy">What to do</Kicker>
                        <Bullets items={x.actions} className="mt-2 text-sm text-navy-700" />
                      </div>
                    )}
                  </div>
                  <details className="group mt-6 rounded-2xl bg-ivory px-4 py-3">
                    <summary className="cursor-pointer text-sm font-semibold text-teal-700">Why am I seeing this?</summary>
                    <p className="mt-3 text-sm text-navy-500">
                      This score is built from {r.factors.length} of your answers{r.confidence < 0.6 ? " — you skipped several questions here, so treat it as a rough guide" : ""}. Lowest first:
                    </p>
                    <ul className="mt-3 space-y-2">
                      {r.factors.map((f, i) => (
                        <li key={i} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[minmax(0,14rem)_1fr_auto]">
                          <span className="font-medium">{f.label}</span>
                          <span className="order-3 col-span-2 sm:order-none sm:col-span-1">
                            <Meter score={f.score} band={f.score >= 70 ? "green" : f.score >= 45 ? "amber" : "red"} />
                          </span>
                          <span className="text-navy-500">{f.answer}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MoneyBreakdown({ a }: { a: Analysis }) {
  const m = a.money;
  if (!m.known)
    return <p className="mb-5 rounded-2xl bg-ivory px-4 py-3 text-sm text-navy-500">You didn&apos;t share monthly income and spending, so there&apos;s no money breakdown. Your money score comes from your other answers.</p>;
  const emi = m.emi + m.upcomingEmi;
  const out = m.essentials + m.discretionary + emi;
  const left = m.income - out;
  const total = Math.max(m.income, out, 1);
  const segs = [
    { label: "Essentials", v: m.essentials, c: "#2a5f86" },
    { label: "Other spending", v: m.discretionary, c: "#8a93a1" },
    { label: m.upcomingEmi > 0 ? "EMIs (with new loan)" : "EMIs", v: emi, c: "#c2614c" },
    ...(left > 0 ? [{ label: "Left over", v: left, c: "#12937a" }] : []),
  ].filter((s) => s.v > 0);
  const risks: { label: string; tip: string }[] = [];
  if (a.flags.includes("debt_trap_risk")) risks.push({ label: "Debt-trap risk", tip: "EMIs above 40% of income, spending more than you earn, or a 1-in-5 chance of needing emergency borrowing in our simulation." });
  if (a.flags.includes("no_buffer")) risks.push({ label: "Under a month of savings", tip: "If income stopped, savings would cover essentials for less than a month." });
  if (a.flags.includes("repayment_stress")) risks.push({ label: "Repayments are a struggle", tip: "You said repayments are often hard or you've missed some." });
  if (a.flags.includes("no_health_insurance")) risks.push({ label: "No health insurance", tip: "One hospital stay can cost more than several months of income." });
  return (
    <div className="mb-6 rounded-2xl bg-ivory p-4 sm:p-5">
      <Kicker>Where each month&apos;s money goes</Kicker>
      <div className="mt-3 flex h-6 w-full gap-[2px] overflow-hidden rounded-lg" role="img" aria-label={segs.map((s) => `${s.label} ${inr(s.v)}`).join(", ")}>
        {segs.map((s) => (
          <div key={s.label} title={`${s.label}: ${inr(s.v)}`} style={{ width: `${(s.v / total) * 100}%`, background: s.c }} className="first:rounded-l-lg last:rounded-r-lg" />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {segs.map((s) => (
          <li key={s.label} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.c }} />
            {s.label} <strong>{inr(s.v)}</strong>
          </li>
        ))}
      </ul>
      {left < 0 && <p className="mt-2 text-sm font-semibold text-red-700">You&apos;re {inr(-left)} short each month — out of {inr(m.income)} coming in.</p>}
      <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          ["Income / month", inr(m.income), "Everything coming in each month, after tax."],
          ["Savings buffer", `${m.savingsMonths.toFixed(1)} months`, "How long your savings would cover essentials if income stopped. 6 months is a common target."],
          ["Debt", m.debt + m.upcomingDebt > 0 ? inr(m.debt + m.upcomingDebt) : "None", "What you owe today plus any loan you plan to take in the next year."],
          ["EMIs vs income", m.income > 0 ? a.money.emiShareNextText : "—", "Share of monthly income going to loan repayments. Lenders start worrying around 40–50%."],
        ].map(([k, v, tip]) => (
          <div key={k}>
            <dt className="text-xs text-navy-500">
              {k}
              <Tip text={tip} />
            </dt>
            <dd className="mt-1 font-display text-xl font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      {risks.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {risks.map((r) => (
            <span key={r.label} className="inline-flex items-center rounded-full bg-red-soft px-3 py-1 text-xs font-semibold text-red-700">
              ⚠ {r.label}
              <Tip text={r.tip} />
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Connections ─────────────────────────────────────────────────────────────
function Connections({ a, n }: { a: Analysis; n: Narrative }) {
  const [hi, setHi] = useState<number | null>(null);
  const links = n.connections.filter((c) => AREAS.includes(c.from as AreaId) && AREAS.includes(c.to as AreaId));
  const pos = useMemo(() => {
    const out = {} as Record<AreaId, { x: number; y: number }>;
    AREAS.forEach((k, i) => {
      const ang = (i / AREAS.length) * Math.PI * 2 - Math.PI / 2;
      out[k] = { x: 200 + Math.cos(ang) * 140, y: 180 + Math.sin(ang) * 140 };
    });
    return out;
  }, []);
  return (
    <div>
      <TabTitle kicker="Connections" title="How your life fits together" intro="No part of life moves alone. These are the links our analysis found between the areas of your life — and the change that breaks or strengthens each one." />
      {links.length === 0 ? (
        <Card>
          <p className="text-navy-700">The detailed connections are written by our AI, and this basic report doesn&apos;t have them. Your lowest areas — {AREA_LABEL[a.priority].toLowerCase()} first — are the most likely to be pulling the others down.</p>
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
          <Card className="self-start">
            <svg viewBox="0 0 400 360" className="w-full" role="img" aria-label={links.map((l) => `${AREA_LABEL[l.from as AreaId]} affects ${AREA_LABEL[l.to as AreaId]}`).join("; ")}>
              <defs>
                <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0 0 10 5 0 10z" fill="#12937a" />
                </marker>
                <marker id="arrow-dim" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0 0 10 5 0 10z" fill="#c9cdd3" />
                </marker>
              </defs>
              {links.map((l, i) => {
                const f = pos[l.from as AreaId], t = pos[l.to as AreaId];
                const dx = t.x - f.x, dy = t.y - f.y, len = Math.hypot(dx, dy) || 1;
                const ux = dx / len, uy = dy / len;
                const x1 = f.x + ux * 34, y1 = f.y + uy * 34, x2 = t.x - ux * 36, y2 = t.y - uy * 36;
                const cx = (x1 + x2) / 2 - uy * 28, cy = (y1 + y2) / 2 + ux * 28;
                const on = hi === null || hi === i;
                return <path key={i} d={`M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`} fill="none" stroke={on ? "#12937a" : "#c9cdd3"} strokeWidth={hi === i ? 4 : 2.5} markerEnd={`url(#${on ? "arrow" : "arrow-dim"})`} className="transition-all" />;
              })}
              {AREAS.map((k) => {
                const t = CHAPTER_TINT[AREA_CHAPTER[k]];
                return (
                  <g key={k}>
                    <circle cx={pos[k].x} cy={pos[k].y} r="30" fill={t.bg} stroke="#fff" strokeWidth="3" />
                    <text x={pos[k].x} y={pos[k].y - 2} textAnchor="middle" fontSize="11" fontWeight="700" fill="#17202d">
                      {AREA_LABEL[k]}
                    </text>
                    <text x={pos[k].x} y={pos[k].y + 13} textAnchor="middle" fontSize="11" fill="#4b5667">
                      {a.scores[k]}
                    </text>
                  </g>
                );
              })}
            </svg>
          </Card>
          <div className="space-y-3">
            {links.map((l, i) => (
              <button key={i} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} onFocus={() => setHi(i)} onBlur={() => setHi(null)} className="block w-full text-left">
                <Card className={`transition ${hi === i ? "ring-2 ring-teal-600" : ""}`}>
                  <div className="flex items-center gap-2 text-sm font-semibold text-navy-500">
                    <AreaBadge area={l.from as AreaId} size={24} />
                    {AREA_LABEL[l.from as AreaId]}
                    <span className="text-teal-700">→</span>
                    <AreaBadge area={l.to as AreaId} size={24} />
                    {AREA_LABEL[l.to as AreaId]}
                  </div>
                  <h3 className="mt-2 text-lg font-bold">{l.title}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-navy-700">{l.explanation}</p>
                  {has(l.lever) && (
                    <p className="mt-3 rounded-2xl bg-mint/70 px-4 py-2.5 text-sm">
                      <span className="font-semibold">The lever: </span>
                      {l.lever}
                    </p>
                  )}
                </Card>
              </button>
            ))}
          </div>
        </div>
      )}
      {a.context.length > 0 && (
        <Card className="mt-5">
          <Kicker>Context we took into account</Kicker>
          <Bullets items={a.context} className="mt-3 text-sm text-navy-700" />
        </Card>
      )}
    </div>
  );
}

// ── My Future ───────────────────────────────────────────────────────────────
function MyFuture({ a, n }: { a: Analysis; n: Narrative }) {
  const [range, setRange] = useState<"short" | "mid" | "long">("short");
  const items: Forecast[] = range === "short" ? n.shortTerm : range === "mid" ? n.midTerm : n.longTerm;
  return (
    <div className="space-y-5">
      <TabTitle kicker="My Future" title="Where this is heading" intro="Your trajectory if nothing changes, the odds that matter, and what moves them. Money odds come from 4,000 simulations of your finances; other odds are estimates from your answers and public data." />

      {a.sims && (
        <Card>
          <h3 className="text-xl font-extrabold">Two futures: your median net worth</h3>
          <p className="mb-4 mt-1 text-sm text-navy-500">The middle outcome of 4,000 simulated futures for each path. Half of futures end above the line, half below.</p>
          <TwoFutures noChange={a.sims.noChange.netWorthMedian} roadmap={a.sims.roadmap.netWorthMedian} />
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer font-semibold text-teal-700">What we assumed</summary>
            <Bullets items={a.assumptions} className="mt-3 text-navy-700" />
          </details>
        </Card>
      )}

      <div>
        <div className="mb-4 mt-8 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-2xl font-extrabold">If nothing changes</h3>
          <div className="flex rounded-full bg-white p-1" role="tablist">
            {(
              [
                ["short", "1–3 years"],
                ["mid", "3–7 years"],
                ["long", "7–15 years"],
              ] as const
            ).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={range === k} onClick={() => setRange(k)} className={`rounded-full px-4 py-2 text-sm font-semibold transition ${range === k ? "bg-navy text-white" : "text-navy-500"}`}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <div key={range} className="fade-in grid gap-3">
          {items.length === 0 && <p className="text-navy-500">Nothing for this period in your report.</p>}
          {items.map((b, i) => (
            <Card key={i}>
              <div className="flex items-start justify-between gap-3">
                <h4 className="text-lg font-bold">{b.title}</h4>
                <Chance text={b.chance} />
              </div>
              <p className="mt-2 leading-relaxed">{b.forecast}</p>
              {has(b.because) && <p className="mt-2 text-sm italic text-navy-500">{b.because}</p>}
              {has(b.dataSays) && (
                <p className="mt-3 rounded-2xl bg-sky/60 px-4 py-3 text-sm text-navy-700">
                  <span className="font-semibold text-navy">Data says: </span>
                  {b.dataSays}
                </p>
              )}
            </Card>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card tone="border-coral/40 bg-[#fdf3f0]">
          <h4 className="font-bold">Worst realistic case</h4>
          <p className="mt-2 text-[15px] leading-relaxed text-navy-700">{n.worstCase}</p>
        </Card>
        <Card>
          <h4 className="font-bold">Best case without change</h4>
          <p className="mt-2 text-[15px] leading-relaxed text-navy-700">{n.bestCaseWithoutChange}</p>
        </Card>
        <Card>
          <h4 className="font-bold">Your later years</h4>
          <p className="mt-2 text-[15px] leading-relaxed text-navy-700">{n.oldAge}</p>
        </Card>
      </div>

      <div>
        <h3 className="mb-3 mt-8 text-2xl font-extrabold">The odds</h3>
        <div className="grid gap-3">
          {n.probabilities.map((o, i) => (
            <Card key={i} className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-center">
              <div>
                <p className="font-semibold">{o.outcome}</p>
                <p className="mt-1 text-sm text-navy-500">{o.why}</p>
              </div>
              <div className="sm:text-center">
                <p className="text-xs text-navy-500">If nothing changes</p>
                <p className="font-display text-lg font-extrabold text-[#a14a37]">{o.ifNothingChanges}</p>
              </div>
              <div className="sm:text-center">
                <p className="text-xs text-navy-500">On the roadmap</p>
                <p className="font-display text-lg font-extrabold text-teal-700">{o.withTheRoadmap || "—"}</p>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {a.levers.length > 0 && (
        <div>
          <h3 className="mb-3 mt-8 text-2xl font-extrabold">What changes your odds most</h3>
          <div className="grid gap-3 md:grid-cols-2">
            {a.levers.map((l) => (
              <Card key={l.id}>
                <div className="flex items-center gap-2">
                  <AreaBadge area={l.area} size={26} />
                  <Kicker>{AREA_LABEL[l.area]}</Kicker>
                </div>
                <h4 className="mt-2 font-bold">{l.title}</h4>
                <p className="mt-1 text-[15px] text-navy-700">{l.effect}</p>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── My Roadmap ──────────────────────────────────────────────────────────────
const CHECK_KEY = "roomee-roadmap-checks";
function MyRoadmap({ a, n }: { a: Analysis; n: Narrative }) {
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try {
      // Restoring ticked actions saved in this browser.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setChecks(JSON.parse(localStorage.getItem(CHECK_KEY) ?? "{}"));
    } catch {}
  }, []);
  const toggle = (id: string) =>
    setChecks((c) => {
      const next = { ...c, [id]: !c[id] };
      try {
        localStorage.setItem(CHECK_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  const t = n.realisticTimeline;
  const goal = a.person.fiveYears || a.person.fiveYearPicks;
  return (
    <div className="space-y-5">
      <TabTitle kicker="My Roadmap" title="Your next chapter, step by step" intro="Tick actions off as you go — your progress is saved in this browser." />
      {goal && (
        <Card tone="border-teal/30 bg-mint/70">
          <Kicker>Where you want to be in five years</Kicker>
          <p className="mt-2 font-display text-lg font-semibold italic leading-snug">&ldquo;{goal}&rdquo;</p>
        </Card>
      )}
      <ol className="relative space-y-4 border-l-2 border-teal/40 pl-6 sm:pl-8">
        {n.roadmap.map((p, i) => {
          const done = p.actions.filter((_, j) => checks[`${i}-${j}`]).length;
          return (
            <li key={i} className="relative">
              <span className="absolute -left-[33px] top-7 flex h-5 w-5 items-center justify-center rounded-full border-[3px] border-ivory bg-teal-600 sm:-left-[41px]" aria-hidden />
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Kicker>
                      Phase {i + 1} · {p.timeframe}
                    </Kicker>
                    <h3 className="mt-1 text-xl font-extrabold">{p.name}</h3>
                  </div>
                  <Chance text={p.chanceOfSuccess ? `${p.chanceOfSuccess} chance` : ""} tone="teal" />
                </div>
                {has(p.goal) && <p className="mt-1 text-navy-500">{p.goal}</p>}
                <ul className="mt-4 space-y-2">
                  {p.actions.map((x, j) => {
                    const id = `${i}-${j}`;
                    return (
                      <li key={j}>
                        <label className="flex cursor-pointer gap-3 rounded-xl px-2 py-1.5 hover:bg-ivory">
                          <input type="checkbox" checked={!!checks[id]} onChange={() => toggle(id)} className="mt-1 h-4 w-4 shrink-0 accent-teal-700" />
                          <span className={checks[id] ? "text-navy-300 line-through" : ""}>{x}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
                {p.actions.length > 0 && (
                  <p className="mt-2 text-xs text-navy-500">
                    {done} of {p.actions.length} done
                  </p>
                )}
                {has(p.milestones) && (
                  <div className="mt-4">
                    <Kicker>Milestones</Kicker>
                    <Bullets items={p.milestones} className="mt-2 text-sm text-navy-700" />
                  </div>
                )}
                {has(p.whatCouldDerailIt) && <p className="mt-4 text-sm text-[#a14a37]">What could derail it: {p.whatCouldDerailIt}</p>}
              </Card>
            </li>
          );
        })}
      </ol>
      {(has(t.oneYear) || has(t.fiveYears)) && (
        <div>
          <h3 className="mb-3 mt-8 text-2xl font-extrabold">A realistic timeline</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ["1 year", t.oneYear],
              ["2–3 years", t.twoToThreeYears],
              ["5 years", t.fiveYears],
              ["7–10 years", t.sevenToTenYears],
            ]
              .filter(([, v]) => has(v))
              .map(([k, v]) => (
                <Card key={k}>
                  <Kicker>{k}</Kicker>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-navy-700">{v}</p>
                </Card>
              ))}
          </div>
        </div>
      )}
      {has(n.keyTakeaways) && (
        <Card tone="border-teal/40 bg-mint">
          <h3 className="font-bold">Key takeaways</h3>
          <Bullets items={n.keyTakeaways} className="mt-3" />
        </Card>
      )}
      <div className="flex items-start gap-3 pt-4">
        <GuideOrb size={36} />
        <p className="font-display text-2xl font-extrabold leading-snug">{n.closing}</p>
      </div>
    </div>
  );
}

// ── Deep Insights ───────────────────────────────────────────────────────────
function DeepInsights({ a, n, writer, isAi }: { a: Analysis; n: Narrative; writer?: Writer; isAi: boolean }) {
  const published = a.dataIds.map((id) => LIBRARY[id]).filter((d) => d && d.kind === "published");
  const assumptions = Object.values(LIBRARY).filter((d) => d.kind === "assumption");
  const dives: { title: string; area: AreaId; rows: [string, string | string[]][] }[] = [
    { title: "Your career", area: "career", rows: [["Where your role is heading", n.careerDeepDive.roleOutlook], ["What people like you earn", n.careerDeepDive.payBenchmark], ["Skills to add, in order", n.careerDeepDive.skillsToAdd], ["Roles you could move into", n.careerDeepDive.targetRoles]] },
    { title: "Your money plan", area: "finance", rows: [["Debt", n.moneyDeepDive.debtPlan], ["Emergency fund", n.moneyDeepDive.savingsPlan], ["Investing", n.moneyDeepDive.investingPlan], ["A monthly budget for you", n.moneyDeepDive.monthlyBudget]] },
    { title: "Your health", area: "health", rows: [["Your main risks", n.healthDeepDive.keyRisks], ["What the evidence says", n.healthDeepDive.conditionNotes], ["Daily habits to build", n.healthDeepDive.dailyHabits], ["Check-ups and specialists", n.healthDeepDive.checkups]] },
    { title: "Mind, relationships and purpose", area: "mind", rows: [["Your mind", n.mindAndRelationships.mind], ["Your relationships", n.mindAndRelationships.relationships], ["Your purpose", n.mindAndRelationships.purpose]] },
  ];
  return (
    <div className="space-y-5">
      <TabTitle kicker="Deep Insights" title="The detailed analysis" intro="The full depth behind your dashboard: hard truths, deep dives, benchmarks, how we calculated everything, and every source." />
      {has(n.hardTruths) && (
        <Card tone="border-navy bg-navy text-white">
          <h3 className="font-bold text-teal">Hard truths</h3>
          <ol className="mt-3 list-decimal space-y-2 pl-5 leading-relaxed">
            {n.hardTruths.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ol>
        </Card>
      )}
      {dives.map((d) => {
        const shown = d.rows.filter(([, v]) => has(v));
        if (!shown.length) return null;
        return (
          <details key={d.title} className="group rounded-3xl border border-navy/5 bg-white" open={d.area === a.priority}>
            <summary className="flex cursor-pointer list-none items-center gap-3 p-5 sm:p-6">
              <AreaBadge area={d.area} size={36} />
              <h3 className="flex-1 text-xl font-extrabold">{d.title}</h3>
              <span className="text-xl text-navy-300 transition group-open:rotate-180">⌄</span>
            </summary>
            <div className="grid gap-5 px-5 pb-6 sm:px-6">
              {shown.map(([label, v]) => (
                <div key={label}>
                  <Kicker>{label}</Kicker>
                  {Array.isArray(v) ? <Bullets items={v} className="mt-2 text-navy-700" /> : <p className="mt-1.5 leading-relaxed text-navy-700">{v}</p>}
                </div>
              ))}
            </div>
          </details>
        );
      })}

      <Card>
        <h3 className="text-xl font-extrabold">Benchmarks</h3>
        <p className="mt-1 text-sm text-navy-500">Verified public figures from Roomee&apos;s data library that shaped your report.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {published.map((d) => {
            const v = formatDataValue(d);
            return (
              <div key={d.id} className="rounded-2xl bg-ivory px-4 py-3">
                <p className="text-sm text-navy-700">{d.label}</p>
                {v && <p className="mt-0.5 font-display text-lg font-bold">{v}</p>}
                <p className="mt-0.5 text-xs text-navy-500">
                  {d.url ? (
                    <a className="underline decoration-teal-600 underline-offset-2" href={d.url} target="_blank" rel="noopener noreferrer">
                      {d.source}
                    </a>
                  ) : (
                    d.source
                  )}{" "}
                  · {d.asOf}
                </p>
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        <h3 className="text-xl font-extrabold">Methodology</h3>
        <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-navy-700">
          <p>
            <strong>Scores.</strong> Each of the six areas is scored 0–100 from the answers that relate to it, with the most direct questions counting more. Skipped and &ldquo;not sure&rdquo; answers are left out — never treated as a bad answer. Bands: 70+ on track, 45–69 watch, under 45 needs change.
          </p>
          <p>
            <strong>Money simulation.</strong> {a.sims ? "Your monthly finances are simulated 4,000 times over 10 years, for two paths: no change, and the roadmap." : "Not run for you, because there wasn't a monthly income and spending to simulate."}
          </p>
          <Bullets items={a.assumptions} className="text-sm" />
          <p>
            <strong>Other odds.</strong> Health, career, burnout and relationship odds come from Roomee&apos;s risk model (your scores and risk factors) and the AI&apos;s reading of public research. They&apos;re estimates, shown as ranges or levels.
          </p>
          <p>
            <strong>Writing.</strong>{" "}
            {isAi ? `The written analysis is by Google Gemini${writer?.model ? ` (${writer.model})` : ""}, given all your answers, Roomee's calculations and the data library. AI can make mistakes, so check anything important.` : "This basic report is built from Roomee's calculations and templates."}
          </p>
        </div>
        <h4 className="mt-5 font-bold">Roomee&apos;s own assumptions</h4>
        <Bullets items={assumptions.map((d) => `${d.label}: ${formatDataValue(d)}`)} className="mt-2 text-sm text-navy-700" />
      </Card>

      {has(n.sourcesReferred) && (
        <Card>
          <h3 className="text-xl font-extrabold">References</h3>
          <p className="mt-1 text-sm text-navy-500">Public sources the AI drew on.</p>
          <Bullets items={n.sourcesReferred} className="mt-3 text-sm text-navy-700" />
        </Card>
      )}
      <p className="text-xs leading-relaxed text-navy-500">Health points describe risk, not a diagnosis — confirm with your doctor. Money points are general strategies, not investment advice. This is a data-based forecast, not a certainty.</p>
    </div>
  );
}

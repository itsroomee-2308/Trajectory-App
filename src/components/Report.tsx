"use client";

import Link from "next/link";
import type { Analysis } from "@/lib/engine/analyze";
import type { Bullet, Narrative } from "@/lib/ai/narrative";
import { AREA_LABEL, type AreaId, type Band } from "@/lib/engine/score";
import { LIBRARY, formatDataValue } from "@/lib/data/library";
import { inr } from "@/lib/engine/util";
import { LifeRadar, TwoFutures } from "./Charts";

const AREAS: AreaId[] = ["career", "finance", "health", "mind", "relationships", "purpose"];

const bandStyle: Record<Band, { chip: string; label: string }> = {
  green: { chip: "bg-mint text-teal-800", label: "On track" },
  amber: { chip: "bg-amber-soft text-amber-700", label: "Watch" },
  red: { chip: "bg-red-soft text-red-700", label: "Needs change" },
};

function Card({ children, className = "", tone = "bg-white border-navy/5" }: { children: React.ReactNode; className?: string; tone?: string }) {
  return <div className={`avoid-break rounded-3xl border p-6 shadow-[0_1px_0_rgba(23,32,45,0.04)] ${tone} ${className}`}>{children}</div>;
}

function SectionTitle({ kicker, title, intro }: { kicker?: string; title: string; intro?: string }) {
  return (
    <div className="mb-5 mt-14">
      {kicker && <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-700">{kicker}</p>}
      <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">{title}</h2>
      {intro && <p className="mt-2 max-w-2xl text-navy-500">{intro}</p>}
    </div>
  );
}

function DataSays({ ids }: { ids: string[] }) {
  const points = ids.map((id) => LIBRARY[id]).filter(Boolean);
  if (!points.length) return null;
  return (
    <div className="mt-3 rounded-2xl bg-sky/60 px-4 py-3 text-sm text-navy-700">
      <span className="font-semibold text-navy">Data says: </span>
      {points.map((d, i) => {
        const v = formatDataValue(d);
        return (
          <span key={d.id}>
            {i > 0 && " · "}
            {d.label}
            {v && `: ${v}`} (
            {d.url ? (
              <a href={d.url} target="_blank" rel="noopener noreferrer" className="underline decoration-teal-600 underline-offset-2 hover:text-navy">
                {d.source}
              </a>
            ) : (
              d.source
            )}
            , {d.asOf})
          </span>
        );
      })}
    </div>
  );
}

function ForecastList({ items }: { items: Bullet[] }) {
  return (
    <div className="grid gap-4">
      {items.map((b, i) => (
        <Card key={i}>
          <h4 className="text-lg font-bold">{b.title}</h4>
          <p className="mt-2 leading-relaxed">{b.forecast}</p>
          <p className="mt-2 text-sm italic text-navy-500">{b.because}</p>
          <DataSays ids={b.dataIds} />
        </Card>
      ))}
    </div>
  );
}

export function Report({ analysis: a, narrative: n, writer, sample = false }: { analysis: Analysis; narrative: Narrative; writer?: { source: string }; sample?: boolean }) {
  const name = a.person.firstName;
  const sourceIds = Array.from(new Set([...a.dataIds, ...n.shortTerm.concat(n.midTerm, n.longTerm).flatMap((b) => b.dataIds)]));
  const published = sourceIds.map((id) => LIBRARY[id]).filter((d) => d && d.kind === "published");
  const assumptions = Object.values(LIBRARY).filter((d) => d.kind === "assumption");

  return (
    <article className="mx-auto w-full max-w-4xl px-5 pb-20 pt-8">
      {sample && (
        <p className="no-print mb-6 rounded-2xl bg-lavender px-4 py-3 text-sm">
          <strong>Sample report.</strong> This is a made-up person, written with Roomee&apos;s built-in template. Your own report is written for you by AI from your answers.
        </p>
      )}

      {/* ── Header ───────────────────────────────────────────── */}
      <header className="rounded-[2rem] bg-navy p-8 text-white sm:p-10">
        <p className="text-sm text-teal">{name ? `${name}'s` : "Your"} Life Trajectory Report · {new Date(a.generatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
        <h1 className="mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">{a.trajectory.primary}</h1>
        {a.trajectory.secondary.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {a.trajectory.secondary.map((s) => (
              <span key={s} className="rounded-full bg-white/10 px-3 py-1 text-sm">
                {s}
              </span>
            ))}
          </div>
        )}
        <p className="mt-6 text-xl font-semibold leading-snug">{n.headline}</p>
        <p className="mt-3 max-w-3xl leading-relaxed text-white/80">{n.outlook}</p>
        <p className="mt-6 text-xs text-white/50">A data-based forecast, not a certainty. Overall life score: {a.overall}/100.</p>
      </header>

      {/* ── Part A ───────────────────────────────────────────── */}
      <SectionTitle kicker="Part A" title="Where you stand today" intro={`Scored 0–100 from your answers. Compared against: ${a.person.cohort}.`} />
      <div className="grid gap-4 md:grid-cols-[1.1fr_1fr]">
        <Card>
          <LifeRadar data={AREAS.map((k) => ({ area: AREA_LABEL[k], score: a.scores[k] }))} />
        </Card>
        <div className="grid grid-cols-2 gap-3">
          {AREAS.map((k) => (
            <div key={k} className="rounded-2xl border border-navy/5 bg-white p-4">
              <p className="text-sm text-navy-500">{AREA_LABEL[k]}</p>
              <p className="mt-1 font-display text-3xl font-extrabold">{a.scores[k]}</p>
              <span className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${bandStyle[a.bands[k]].chip}`}>{bandStyle[a.bands[k]].label}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {AREAS.map((k) => (
          <Card key={k}>
            <h3 className="font-bold">{AREA_LABEL[k]}</h3>
            <p className="mt-2 leading-relaxed text-navy-700">{n.currentState[k]}</p>
          </Card>
        ))}
      </div>

      {/* Money snapshot */}
      <Card className="mt-4">
        <h3 className="font-bold">Your money, in numbers</h3>
        <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            ["Take-home / month", inr(a.money.income)],
            ["Essentials / month", inr(a.money.expenses)],
            ["EMIs after new loans", `${inr(a.money.emi + a.money.upcomingEmi)} (${a.money.emiShareNextText})`],
            ["Left over / month", inr(a.money.monthlySurplusNext)],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-navy-500">{k}</dt>
              <dd className={`mt-1 font-display text-xl font-bold ${k === "Left over / month" && a.money.monthlySurplusNext < 0 ? "text-red-700" : ""}`}>{v}</dd>
            </div>
          ))}
        </dl>
      </Card>

      {/* ── Part B ───────────────────────────────────────────── */}
      <div className="print-break" />
      <SectionTitle kicker="Part B" title="Your trajectory if nothing changes" intro="Straight talk, based on your answers and on what happens to people like you." />
      <h3 className="mb-3 mt-6 text-lg font-bold text-navy-700">Short term · next 1–3 years</h3>
      <ForecastList items={n.shortTerm} />
      <h3 className="mb-3 mt-8 text-lg font-bold text-navy-700">Mid term · 3–7 years</h3>
      <ForecastList items={n.midTerm} />
      <h3 className="mb-3 mt-8 text-lg font-bold text-navy-700">Long term · 7–15 years</h3>
      <ForecastList items={n.longTerm} />

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <Card>
          <h4 className="font-bold">Old age</h4>
          <p className="mt-2 text-navy-700">{n.oldAge}</p>
        </Card>
        <Card tone="border-coral/40 bg-[#fdf3f0]">
          <h4 className="font-bold">Worst case</h4>
          <p className="mt-2 text-navy-700">{n.worstCase}</p>
        </Card>
        <Card>
          <h4 className="font-bold">Best case without change</h4>
          <p className="mt-2 text-navy-700">{n.bestCase}</p>
        </Card>
      </div>

      <h3 className="mb-3 mt-10 text-lg font-bold">Probabilities</h3>
      <div className="avoid-break overflow-x-auto rounded-3xl border border-navy/5 bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-ivory text-navy-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Outcome</th>
              <th className="px-4 py-3 font-semibold">If nothing changes</th>
              <th className="px-4 py-3 font-semibold">On the roadmap</th>
              <th className="px-4 py-3 font-semibold">Main driver</th>
              <th className="px-4 py-3 font-semibold">How</th>
            </tr>
          </thead>
          <tbody>
            {a.odds.map((o) => (
              <tr key={o.id} className="border-t border-navy/5 align-top">
                <td className="px-4 py-3 font-medium">{o.outcome}</td>
                <td className="px-4 py-3 font-bold text-[#a14a37]">{o.noChange}</td>
                <td className="px-4 py-3 font-bold text-teal-700">{o.roadmap}</td>
                <td className="px-4 py-3 text-navy-700">{o.driver}</td>
                <td className="px-4 py-3 text-navy-500">{o.basis}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-navy-500">
        Percentages come from 4,000 simulated futures of your own money. Likelihood bands come from a risk model built on your answers. See &ldquo;How we calculated this&rdquo; below.
      </p>

      {/* ── Part C ───────────────────────────────────────────── */}
      <div className="print-break" />
      <SectionTitle kicker="Part C" title="The way out" />
      <Card tone="border-navy bg-navy text-white">
        <h3 className="font-bold text-teal">Three hard truths</h3>
        <ol className="mt-3 list-decimal space-y-2 pl-5">
          {n.hardTruths.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ol>
      </Card>

      <h3 className="mb-3 mt-10 text-lg font-bold">Your roadmap{a.person.fiveYears ? " to your 5-year goal" : ""}</h3>
      {a.person.fiveYears && <p className="mb-4 rounded-2xl bg-mint px-4 py-3 text-sm italic">&ldquo;{a.person.fiveYears}&rdquo;</p>}
      <ol className="relative grid gap-4 border-l-2 border-teal/50 pl-6">
        {n.roadmap.map((p, i) => (
          <li key={i} className="avoid-break relative">
            <span className="absolute -left-[33px] top-6 grid h-4 w-4 place-items-center rounded-full border-2 border-white bg-teal-600" aria-hidden />
            <Card>
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                Phase {i + 1} · {p.timeframe}
              </p>
              <h4 className="mt-1 text-lg font-bold">{p.name}</h4>
              <p className="mt-1 text-navy-500">{p.focus}</p>
              <ul className="mt-3 list-disc space-y-1 pl-5">
                {p.actions.map((x, j) => (
                  <li key={j}>{x}</li>
                ))}
              </ul>
              <p className="mt-3 text-sm font-semibold text-teal-800">→ {p.outcome}</p>
            </Card>
          </li>
        ))}
      </ol>

      <h3 className="mb-3 mt-10 text-lg font-bold">Two futures: your median net worth</h3>
      <Card>
        <TwoFutures noChange={a.sims.noChange.netWorthMedian} roadmap={a.sims.roadmap.netWorthMedian} />
      </Card>

      <h3 className="mb-3 mt-10 text-lg font-bold">What would move your odds most</h3>
      <div className="grid gap-3">
        {a.levers.map((l) => (
          <Card key={l.id}>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">{AREA_LABEL[l.area]}</p>
            <h4 className="mt-1 font-bold">{l.title}</h4>
            <p className="mt-1 text-navy-700">{l.effect}</p>
          </Card>
        ))}
      </div>

      <p className="mt-12 text-center font-display text-2xl font-extrabold leading-snug">{n.closing}</p>

      {/* ── Method & sources ─────────────────────────────────── */}
      <div className="print-break" />
      <SectionTitle kicker="Transparency" title="How we calculated this" />
      <Card>
        <h3 className="font-bold">The money simulation</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-navy-700">
          {a.assumptions.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <h3 className="mt-5 font-bold">Public data used in this report</h3>
        <ul className="mt-2 space-y-1 text-sm text-navy-700">
          {published.map((d) => {
            const v = formatDataValue(d);
            return (
              <li key={d.id}>
                {d.label}
                {v && <>: <strong>{v}</strong></>} —{" "}
                {d.url ? (
                  <a className="underline decoration-teal-600 underline-offset-2" href={d.url} target="_blank" rel="noopener noreferrer">
                    {d.source}
                  </a>
                ) : (
                  d.source
                )}{" "}
                ({d.asOf})
              </li>
            );
          })}
        </ul>
        <h3 className="mt-5 font-bold">Roomee&apos;s own assumptions</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-navy-700">
          {assumptions.map((d) => (
            <li key={d.id}>
              {d.label}: <strong>{formatDataValue(d)}</strong>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-xs text-navy-500">
          {writer?.source === "gemini" ? "Report text written by Google Gemini from Roomee's analysis and checked automatically: every number in it must come from the analysis." : "Report text built from Roomee's templates."}{" "}
          Health points describe risk, not a diagnosis — confirm with your doctor. Money points are general strategies, not investment advice.
        </p>
      </Card>

      <p className="mt-8 rounded-2xl bg-lavender px-5 py-4 text-sm">
        If any of this feels like too much, <strong>Tele-MANAS (14416)</strong> is free, confidential and open 24/7.
      </p>

      <div className="no-print mt-8 flex flex-wrap gap-3">
        <button onClick={() => window.print()} className="rounded-full bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800">
          Download as PDF
        </button>
        <Link href="/assessment" className="rounded-full border border-navy/15 bg-white px-5 py-3 font-semibold hover:bg-ivory">
          {sample ? "Get your own report" : "Retake the assessment"}
        </Link>
      </div>
    </article>
  );
}

"use client";

import Link from "next/link";
import type { Analysis } from "@/lib/engine/analyze";
import type { Forecast, Narrative } from "@/lib/ai/narrative";
import { AREA_LABEL, type AreaId, type Band } from "@/lib/engine/score";
import { LIBRARY, formatDataValue } from "@/lib/data/library";
import { inr } from "@/lib/engine/util";
import { LifeRadar, TwoFutures } from "./Charts";

type Writer = { source: string; model?: string; reason?: string; detail?: string };
const AREAS: AreaId[] = ["career", "finance", "health", "mind", "relationships", "purpose"];

const bandStyle: Record<Band, { chip: string; label: string }> = {
  green: { chip: "bg-mint text-teal-800", label: "On track" },
  amber: { chip: "bg-amber-soft text-amber-700", label: "Watch" },
  red: { chip: "bg-red-soft text-red-700", label: "Needs change" },
};

const has = (s?: string | string[]) => (Array.isArray(s) ? s.filter(Boolean).length > 0 : !!s && s.trim().length > 0);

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

function Chance({ text, tone = "coral" }: { text: string; tone?: "coral" | "teal" }) {
  if (!has(text)) return null;
  return <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${tone === "coral" ? "bg-[#fbe9e4] text-[#a14a37]" : "bg-mint text-teal-800"}`}>{text}</span>;
}

function Bullets({ items, className = "" }: { items: string[]; className?: string }) {
  if (!has(items)) return null;
  return (
    <ul className={`list-disc space-y-1.5 pl-5 ${className}`}>
      {items.filter(Boolean).map((x, i) => (
        <li key={i}>{x}</li>
      ))}
    </ul>
  );
}

function ForecastList({ items }: { items: Forecast[] }) {
  return (
    <div className="grid gap-4">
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
  );
}

function DeepDive({ title, rows }: { title: string; rows: [string, string | string[]][] }) {
  const shown = rows.filter(([, v]) => has(v));
  if (!shown.length) return null;
  return (
    <Card>
      <h3 className="text-xl font-extrabold">{title}</h3>
      <div className="mt-4 grid gap-5">
        {shown.map(([label, v]) => (
          <div key={label}>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">{label}</p>
            {Array.isArray(v) ? <Bullets items={v} className="mt-2 text-navy-700" /> : <p className="mt-1.5 leading-relaxed text-navy-700">{v}</p>}
          </div>
        ))}
      </div>
    </Card>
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

export function Report({ analysis: a, narrative: n, writer, sample = false }: { analysis: Analysis; narrative: Narrative; writer?: Writer; sample?: boolean }) {
  const name = a.person.firstName;
  const isAi = writer?.source === "gemini" || sample;
  const published = a.dataIds.map((id) => LIBRARY[id]).filter((d) => d && d.kind === "published");
  const assumptions = Object.values(LIBRARY).filter((d) => d.kind === "assumption");
  const t = n.realisticTimeline;

  return (
    <article className="mx-auto w-full max-w-4xl px-5 pb-20 pt-8">
      {sample && (
        <p className="no-print mb-6 rounded-2xl bg-lavender px-4 py-3 text-sm">
          <strong>Sample report for a made-up person.</strong> It shows the depth and style of a Roomee report. Yours is written by AI from your own answers.
        </p>
      )}
      {!isAi && (
        <p className="no-print mb-6 rounded-2xl bg-amber-soft px-4 py-3 text-sm text-amber-700">
          <strong>Basic report. </strong>
          {REASON[writer?.reason ?? "other"] ?? REASON.other}
          {writer?.detail && <span className="mt-1 block font-mono text-xs opacity-80">Technical detail: {writer.detail}</span>}
          {writer?.reason !== "no_key" && (
            <Link href="/assessment?build=1" className="mt-3 inline-block rounded-full bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
              Try the AI report again
            </Link>
          )}
        </p>
      )}

      {/* ── Header ───────────────────────────────────────────── */}
      <header className="rounded-[2rem] bg-navy p-8 text-white sm:p-10">
        <p className="text-sm text-teal">
          {name ? `${name}'s` : "Your"} Life Trajectory Report · {new Date(a.generatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
        </p>
        <h1 className="mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">{n.trajectoryTitle || a.trajectory.primary}</h1>
        {has(n.secondaryInfluences) && (
          <div className="mt-4 flex flex-wrap gap-2">
            {n.secondaryInfluences.filter((s) => s && s !== "—").map((s) => (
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
      <SectionTitle kicker="Part A" title="Where you stand today" intro={`Scored 0–100 from your answers, compared with ${a.person.cohort}.`} />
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

      <div className="mt-4 grid gap-4">
        {AREAS.map((k) => {
          const x = n.areas[k];
          return (
            <Card key={k}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-xl font-extrabold">{AREA_LABEL[k]}</h3>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${bandStyle[a.bands[k]].chip}`}>
                  {a.scores[k]}/100 · {bandStyle[a.bands[k]].label}
                </span>
              </div>
              {has(x.verdict) && <p className="mt-3 text-lg font-semibold leading-snug">{x.verdict}</p>}
              {has(x.analysis) && <p className="mt-2 leading-relaxed text-navy-700">{x.analysis}</p>}
              {has(x.versusPeers) && (
                <p className="mt-3 rounded-2xl bg-sky/60 px-4 py-3 text-sm text-navy-700">
                  <span className="font-semibold text-navy">Versus people like you: </span>
                  {x.versusPeers}
                </p>
              )}
              {(has(x.strengths) || has(x.risks)) && (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {has(x.strengths) && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">Working for you</p>
                      <Bullets items={x.strengths} className="mt-2 text-sm text-navy-700" />
                    </div>
                  )}
                  {has(x.risks) && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#a14a37]">Building up against you</p>
                      <Bullets items={x.risks} className="mt-2 text-sm text-navy-700" />
                    </div>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>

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
          <p className="mt-2 text-navy-700">{n.bestCaseWithoutChange}</p>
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
              <th className="px-4 py-3 font-semibold">Why</th>
            </tr>
          </thead>
          <tbody>
            {n.probabilities.map((o, i) => (
              <tr key={i} className="border-t border-navy/5 align-top">
                <td className="px-4 py-3 font-medium">{o.outcome}</td>
                <td className="px-4 py-3 font-bold text-[#a14a37]">{o.ifNothingChanges}</td>
                <td className="px-4 py-3 font-bold text-teal-700">{o.withTheRoadmap}</td>
                <td className="px-4 py-3 text-navy-700">{o.why}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-navy-500">Money odds come from 4,000 simulations of your finances. Other odds are estimates based on your answers and public data.</p>

      {/* ── Part C ───────────────────────────────────────────── */}
      <div className="print-break" />
      <SectionTitle kicker="Part C" title="The way out" />
      <Card tone="border-navy bg-navy text-white">
        <h3 className="font-bold text-teal">Hard truths</h3>
        <ol className="mt-3 list-decimal space-y-2 pl-5">
          {n.hardTruths.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ol>
      </Card>

      <div className="mt-6 grid gap-4">
        <DeepDive
          title="Your career"
          rows={[
            ["Where your role is heading", n.careerDeepDive.roleOutlook],
            ["What people like you earn", n.careerDeepDive.payBenchmark],
            ["Skills to add, in order", n.careerDeepDive.skillsToAdd],
            ["Roles you could move into", n.careerDeepDive.targetRoles],
          ]}
        />
        <DeepDive
          title="Your money plan"
          rows={[
            ["Debt", n.moneyDeepDive.debtPlan],
            ["Emergency fund", n.moneyDeepDive.savingsPlan],
            ["Investing", n.moneyDeepDive.investingPlan],
            ["A monthly budget for you", n.moneyDeepDive.monthlyBudget],
          ]}
        />
        <DeepDive
          title="Your health"
          rows={[
            ["Your main risks", n.healthDeepDive.keyRisks],
            ["What the evidence says", n.healthDeepDive.conditionNotes],
            ["Daily habits to build", n.healthDeepDive.dailyHabits],
            ["Check-ups and specialists", n.healthDeepDive.checkups],
          ]}
        />
        <DeepDive
          title="Mind, relationships and purpose"
          rows={[
            ["Your mind", n.mindAndRelationships.mind],
            ["Your relationships", n.mindAndRelationships.relationships],
            ["Your purpose", n.mindAndRelationships.purpose],
          ]}
        />
      </div>

      <h3 className="mb-3 mt-10 text-lg font-bold">Your roadmap{a.person.fiveYears ? " to your 5-year goal" : ""}</h3>
      {a.person.fiveYears && <p className="mb-4 rounded-2xl bg-mint px-4 py-3 text-sm italic">&ldquo;{a.person.fiveYears}&rdquo;</p>}
      <ol className="relative grid gap-4 border-l-2 border-teal/50 pl-6">
        {n.roadmap.map((p, i) => (
          <li key={i} className="avoid-break relative">
            <span className="absolute -left-[33px] top-6 grid h-4 w-4 place-items-center rounded-full border-2 border-white bg-teal-600" aria-hidden />
            <Card>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                    Phase {i + 1} · {p.timeframe}
                  </p>
                  <h4 className="mt-1 text-lg font-bold">{p.name}</h4>
                </div>
                <Chance text={p.chanceOfSuccess ? `${p.chanceOfSuccess} chance` : ""} tone="teal" />
              </div>
              {has(p.goal) && <p className="mt-1 text-navy-500">{p.goal}</p>}
              <Bullets items={p.actions} className="mt-3" />
              {has(p.milestones) && (
                <div className="mt-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">Milestones</p>
                  <Bullets items={p.milestones} className="mt-1 text-sm text-navy-700" />
                </div>
              )}
              {has(p.whatCouldDerailIt) && <p className="mt-3 text-sm text-[#a14a37]">What could derail it: {p.whatCouldDerailIt}</p>}
            </Card>
          </li>
        ))}
      </ol>

      {(has(t.oneYear) || has(t.fiveYears)) && (
        <>
          <h3 className="mb-3 mt-10 text-lg font-bold">Realistic timeline and chances</h3>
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
                  <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">{k}</p>
                  <p className="mt-1.5 text-navy-700">{v}</p>
                </Card>
              ))}
          </div>
        </>
      )}

      <h3 className="mb-3 mt-10 text-lg font-bold">Two futures: your median net worth</h3>
      <Card>
        <TwoFutures noChange={a.sims.noChange.netWorthMedian} roadmap={a.sims.roadmap.netWorthMedian} />
      </Card>

      <h3 className="mb-3 mt-10 text-lg font-bold">Money moves that change your odds most</h3>
      <div className="grid gap-3">
        {a.levers.map((l) => (
          <Card key={l.id}>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">{AREA_LABEL[l.area]}</p>
            <h4 className="mt-1 font-bold">{l.title}</h4>
            <p className="mt-1 text-navy-700">{l.effect}</p>
          </Card>
        ))}
      </div>

      {has(n.keyTakeaways) && (
        <Card className="mt-10" tone="border-teal/40 bg-mint">
          <h3 className="font-bold">Key takeaways</h3>
          <Bullets items={n.keyTakeaways} className="mt-3" />
        </Card>
      )}

      <p className="mt-12 text-center font-display text-2xl font-extrabold leading-snug">{n.closing}</p>

      {/* ── Method & sources ─────────────────────────────────── */}
      <div className="print-break" />
      <SectionTitle kicker="Transparency" title="How we built this report" />
      <Card>
        <h3 className="font-bold">The money simulation</h3>
        <Bullets items={a.assumptions} className="mt-2 text-sm text-navy-700" />
        {has(n.sourcesReferred) && (
          <>
            <h3 className="mt-5 font-bold">Public sources the AI drew on</h3>
            <Bullets items={n.sourcesReferred} className="mt-2 text-sm text-navy-700" />
          </>
        )}
        <h3 className="mt-5 font-bold">Verified figures in Roomee&apos;s data library</h3>
        <ul className="mt-2 space-y-1 text-sm text-navy-700">
          {published.map((d) => {
            const v = formatDataValue(d);
            return (
              <li key={d.id}>
                {d.label}
                {v && (
                  <>
                    : <strong>{v}</strong>
                  </>
                )}{" "}
                —{" "}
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
        <Bullets items={assumptions.map((d) => `${d.label}: ${formatDataValue(d)}`)} className="mt-2 text-sm text-navy-700" />
        <p className="mt-5 text-xs text-navy-500">
          {isAi
            ? `Scores, money simulation and money odds are calculated by Roomee. The written analysis, other odds and public-data references are by Google Gemini${writer?.model ? ` (${writer.model})` : ""}; AI can make mistakes, so check anything important.`
            : "This basic report is built from Roomee's calculations and templates."}{" "}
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

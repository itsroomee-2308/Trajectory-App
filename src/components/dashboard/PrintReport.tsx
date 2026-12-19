import type { Analysis } from "@/lib/engine/analyze";
import type { Narrative } from "@/lib/ai/narrative";
import { AREA_LABEL } from "@/lib/engine/score";
import { inr } from "@/lib/engine/util";
import { Wordmark } from "@/components/Brand";
import { AREAS, bandStyle, has, type Writer } from "./shared";

/**
 * The condensed executive PDF (about 8–12 A4 pages). Hidden on screen; shown only when printing.
 * The full analysis lives in the online Life Dashboard.
 */
function H({ k, t }: { k: string; t: string }) {
  return (
    <div className="mb-4">
      <p className="text-[9pt] font-semibold uppercase tracking-[0.14em] text-teal-700">{k}</p>
      <h2 className="text-[18pt] font-extrabold">{t}</h2>
    </div>
  );
}

export function PrintReport({ a, n, isAi, writer }: { a: Analysis; n: Narrative; isAi: boolean; writer?: Writer }) {
  const name = a.person.firstName;
  const date = new Date(a.generatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  const page = "print-break pt-2 text-[10.5pt] leading-relaxed";
  return (
    <div className="print-only text-navy">
      {/* 1 · Cover */}
      <section className="flex min-h-[250mm] flex-col">
        <Wordmark size={22} />
        <div className="mt-[40mm]">
          <p className="text-[11pt] text-teal-700">
            {name ? `${name}'s` : "Your"} Life Trajectory Report · {date}
          </p>
          <h1 className="mt-3 text-[34pt] font-extrabold leading-tight">{n.identityName}</h1>
          <p className="mt-3 text-[13pt] text-navy-700">{n.identityLine}</p>
          <p className="mt-8 text-[11pt]">
            <strong>Trajectory:</strong> {n.trajectoryTitle || a.trajectory.primary}
            {n.secondaryInfluences.filter((x) => x && x !== "—").length ? ` · ${n.secondaryInfluences.filter((x) => x && x !== "—").join(" · ")}` : ""}
          </p>
          <p className="mt-1 text-[11pt]">
            <strong>Overall life score:</strong> {a.overall}/100 · <strong>Strongest:</strong> {AREA_LABEL[a.strongest]} · <strong>Priority:</strong> {AREA_LABEL[a.priority]}
          </p>
          <p className="mt-8 text-[14pt] font-semibold leading-snug">{n.headline}</p>
          <p className="mt-3 text-[11pt] leading-relaxed text-navy-700">{n.outlook}</p>
        </div>
        <p className="mt-auto text-[8.5pt] text-navy-500">
          Executive summary. The full interactive analysis — every area in depth, connections, benchmarks, methodology and references — is in your Life Dashboard at roomee.onrender.com/report, in the browser you used.
        </p>
      </section>

      {/* 2 · Where you stand */}
      <section className={page}>
        <H k="Where you stand" t="Six dimensions of your life" />
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b-2 border-navy/20 text-[9pt] text-navy-500">
              <th className="py-1.5 pr-3">Area</th>
              <th className="pr-3">Score</th>
              <th className="pr-3">Status</th>
              <th>The truth</th>
            </tr>
          </thead>
          <tbody>
            {AREAS.map((k) => (
              <tr key={k} className="avoid-break border-b border-navy/10 align-top">
                <td className="py-2 pr-3 font-semibold">{AREA_LABEL[k]}</td>
                <td className="pr-3 font-bold">{a.scores[k]}</td>
                <td className="pr-3">{bandStyle[a.bands[k]].label}</td>
                <td>{n.areas[k]?.verdict}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h3 className="mt-8 text-[13pt] font-bold">Your three biggest insights</h3>
        <ol className="mt-2 list-decimal space-y-3 pl-5">
          {n.topInsights.slice(0, 3).map((x, i) => (
            <li key={i} className="avoid-break">
              <strong>{x.title}.</strong> {x.detail}
            </li>
          ))}
        </ol>
      </section>

      {/* 2b · Each area in brief */}
      <section className={page}>
        <H k="Area by area" t="What's behind each score — and what to do" />
        {AREAS.map((k) => {
          const x = n.areas[k];
          return (
            <div key={k} className="avoid-break mb-4">
              <h3 className="text-[12pt] font-bold">
                {AREA_LABEL[k]} · {a.scores[k]}/100
              </h3>
              <p className="text-navy-700">{x?.analysis}</p>
              {has(x?.actions) && <p className="mt-1"><strong>What to do:</strong> {x.actions.join(" · ")}</p>}
            </div>
          );
        })}
      </section>

      {/* 3 · Connections & money */}
      <section className={page}>
        {n.connections.length > 0 && (
          <>
            <H k="Connections" t="How your life fits together" />
            <ul className="space-y-3">
              {n.connections.map((c, i) => (
                <li key={i} className="avoid-break">
                  <strong>
                    {AREA_LABEL[c.from as keyof typeof AREA_LABEL] ?? c.from} → {AREA_LABEL[c.to as keyof typeof AREA_LABEL] ?? c.to}: {c.title}.
                  </strong>{" "}
                  {c.explanation} <em>Lever: {c.lever}</em>
                </li>
              ))}
            </ul>
          </>
        )}
        {a.money.known && (
          <div className="avoid-break mt-8">
            <h3 className="text-[13pt] font-bold">Your money, in numbers</h3>
            <table className="mt-2 w-full text-left">
              <tbody>
                {[
                  ["Income per month", inr(a.money.income)],
                  ["Essentials + other spending", `${inr(a.money.essentials)} + ${inr(a.money.discretionary)}`],
                  ["EMIs (with planned loan)", `${inr(a.money.emi + a.money.upcomingEmi)} · ${a.money.emiShareNextText} of income`],
                  ["Left each month", inr(a.money.monthlySurplusNext)],
                  ["Savings buffer", `${a.money.savingsMonths.toFixed(1)} months of essentials`],
                  ["Debt (today + planned)", inr(a.money.debt + a.money.upcomingDebt)],
                ].map(([k, v]) => (
                  <tr key={k} className="border-b border-navy/10">
                    <td className="py-1.5 pr-4 text-navy-700">{k}</td>
                    <td className="font-semibold">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 4 · Forecast */}
      <section className={page}>
        <H k="If nothing changes" t="Your trajectory" />
        {(
          [
            ["Next 1–3 years", n.shortTerm],
            ["3–7 years", n.midTerm],
            ["7–15 years", n.longTerm],
          ] as const
        ).map(([label, items]) =>
          items.length ? (
            <div key={label} className="mb-5">
              <h3 className="text-[12pt] font-bold text-navy-700">{label}</h3>
              <ul className="mt-1.5 space-y-2">
                {items.map((f, i) => (
                  <li key={i} className="avoid-break">
                    <strong>{f.title}</strong>
                    {f.chance ? ` (${f.chance})` : ""}. {f.forecast}
                  </li>
                ))}
              </ul>
            </div>
          ) : null
        )}
        <p className="avoid-break mt-2">
          <strong>Worst realistic case.</strong> {n.worstCase}
        </p>
      </section>

      {/* 5 · Odds & two futures */}
      <section className={page}>
        <H k="The odds" t="What's likely — and what changes it" />
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b-2 border-navy/20 text-[9pt] text-navy-500">
              <th className="py-1.5 pr-3">Outcome</th>
              <th className="pr-3">No change</th>
              <th>Roadmap</th>
            </tr>
          </thead>
          <tbody>
            {n.probabilities.map((o, i) => (
              <tr key={i} className="avoid-break border-b border-navy/10 align-top">
                <td className="py-1.5 pr-3">{o.outcome}</td>
                <td className="pr-3 font-bold text-[#a14a37]">{o.ifNothingChanges}</td>
                <td className="font-bold text-teal-700">{o.withTheRoadmap}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {a.sims && (
          <div className="avoid-break mt-8">
            <h3 className="text-[13pt] font-bold">Median net worth: two futures</h3>
            <table className="mt-2 w-full text-left">
              <thead>
                <tr className="border-b-2 border-navy/20 text-[9pt] text-navy-500">
                  <th className="py-1.5">Year</th>
                  {[1, 3, 5, 10].map((y) => (
                    <th key={y}>{y}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(["noChange", "roadmap"] as const).map((k) => (
                  <tr key={k} className="border-b border-navy/10">
                    <td className="py-1.5 font-semibold">{k === "noChange" ? "No change" : "Roadmap"}</td>
                    {[1, 3, 5, 10].map((y) => (
                      <td key={y}>{inr(a.sims![k].netWorthMedian[y])}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 6 · Roadmap */}
      <section className={page}>
        <H k="Your roadmap" t="Your next chapter" />
        {(a.person.fiveYears || a.person.fiveYearPicks) && <p className="mb-4 italic">Five-year goal: &ldquo;{a.person.fiveYears || a.person.fiveYearPicks}&rdquo;</p>}
        {n.roadmap.map((p, i) => (
          <div key={i} className="avoid-break mb-5">
            <h3 className="text-[12pt] font-bold">
              Phase {i + 1}: {p.name} <span className="font-normal text-navy-500">· {p.timeframe}{p.chanceOfSuccess ? ` · ${p.chanceOfSuccess} chance` : ""}</span>
            </h3>
            {has(p.goal) && <p className="text-navy-700">{p.goal}</p>}
            <ul className="mt-1 list-disc pl-5">
              {p.actions.map((x, j) => (
                <li key={j}>{x}</li>
              ))}
            </ul>
            {has(p.milestones) && <p className="mt-1 text-[9.5pt] text-navy-700">Milestones: {p.milestones.join("; ")}</p>}
          </div>
        ))}
      </section>

      {/* 7 · Truths & takeaways */}
      <section className={page}>
        <H k="Bottom line" t="Hard truths and key takeaways" />
        <ol className="list-decimal space-y-1.5 pl-5">
          {n.hardTruths.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ol>
        <h3 className="mt-6 text-[13pt] font-bold">Key takeaways</h3>
        <ul className="mt-1.5 list-disc space-y-1.5 pl-5">
          {n.keyTakeaways.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
        <p className="mt-8 text-[15pt] font-extrabold leading-snug">{n.closing}</p>
        <div className="avoid-break mt-10 border-t border-navy/15 pt-4 text-[8.5pt] leading-relaxed text-navy-500">
          <p>
            <strong>How this was made.</strong> Scores, money simulation (4,000 runs over 10 years) and money odds are calculated by Roomee from your answers and public data (IMF, RBI, PLFS, ICMR, NFHS, WEF and salary surveys).{" "}
            {isAi ? `The written analysis is by Google Gemini${writer?.model ? ` (${writer.model})` : ""}; AI can make mistakes.` : "This is the basic report, built from Roomee's calculations."} The full methodology, benchmarks and references are in your online Life Dashboard.
          </p>
          <p className="mt-2">Health points describe risk, not a diagnosis. Money points are general strategies, not investment advice. If any of this feels like too much, Tele-MANAS (14416) is free, confidential and open 24/7.</p>
        </div>
      </section>
    </div>
  );
}

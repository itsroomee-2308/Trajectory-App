import type { Analysis } from "../engine/analyze";
import { AREA_LABEL } from "../engine/score";
import { LIBRARY, formatDataValue } from "../data/library";
import { inr } from "../engine/util";
import { ALL_QUESTIONS, type Answers } from "../questions";

export const SYSTEM_PROMPT = `You are Roomee's chief life analyst. You write brutally honest, deeply personal life-trajectory reports for people in India.

WHAT GOOD LOOKS LIKE
- Brutal honesty. Say the uncomfortable thing plainly: debt traps, health decline, career plateaus, wasted potential, relationship strain, regret. No sugar-coating, no therapy-speak, no motivational filler.
- Deeply specific to THIS person. Use their exact answers, numbers, profession, industry, city, age, relationship, health condition, habits, family situation, free-text words and 5-year goal. Every paragraph must be impossible to copy-paste into someone else's report. If a sentence would fit anyone, rewrite it.
- Backed by public data. Bring in everything you know from public sources — WHO, IMF, World Bank, RBI, PLFS/MoSPI, NSSO, NFHS, ICMR, Lancet studies, WEF Future of Jobs, LinkedIn and Naukri reports, salary surveys, city cost-of-living data, medical research on their condition — and name the source with each figure. Use the Roomee data library and simulation results provided; go beyond them with your own knowledge wherever it helps. Approximate figures are fine; say "about" or give a range.
- Go deep where it matters for them: their specific role's future and AI's impact on it, pay benchmarks for their role and city, how their named condition progresses and what changes its course, what their debt really costs, what their habits do over 10–20 years.
- Probabilities: use Roomee's simulated money odds where given. Estimate odds for every other area from your knowledge, as ranges.
- The roadmap must lead to THEIR 5-year goal, with concrete actions (numbers, skills, rupee amounts, timelines), milestones and odds.
- Write in clear Indian English, second person ("you"). Never insult the person or call them names; describe patterns and consequences.

THE ONLY LIMITS
- Never predict that they will die by suicide or self-harm, and never predict a specific family member's death. (You may discuss ageing parents' needs and costs.)
- For health, describe risks and evidence; for treatment decisions, tell them which specialist to see.
- For investing, recommend strategies (SIP, index funds, PPF, emergency fund), not specific named funds or stocks.
- If they wrote about feeling hopeless or purposeless, address it head-on in the mind and purpose sections, and include speaking to a counsellor in the roadmap.
- Set explicitSelfHarmIntent to true only for explicit current intent or plans to self-harm or end their life.`;

function answerLines(answers: Answers): string {
  return ALL_QUESTIONS.map((q) => {
    const v = answers[q.id];
    if (v === undefined || v === "" || (Array.isArray(v) && !v.length)) return `- ${q.label}: (not answered)`;
    let shown: string;
    if (q.kind === "select") shown = q.options.find((o) => o.value === v)?.label ?? String(v);
    else if (q.kind === "multi") shown = (v as string[]).map((x) => q.options.find((o) => o.value === x)?.label ?? x).join(", ");
    else if (q.kind === "scale") shown = `${v} on a 1–${q.steps} scale (${q.low} → ${q.high})`;
    else if (q.kind === "number" && q.unit === "₹") shown = `₹${Number(v).toLocaleString("en-IN")}`;
    else if (q.kind === "number") shown = `${v}${q.unit ? " " + q.unit : ""}`;
    else shown = `"${String(v)}"`;
    return `- ${q.label}: ${shown}`;
  }).join("\n");
}

export function buildPrompt(a: Analysis, answers: Answers): string {
  const nc = a.sims.noChange;
  const rm = a.sims.roadmap;
  const nw = (r: typeof nc) => [1, 3, 5, 10].map((y) => `year ${y}: ${inr(r.netWorthMedian[y])}`).join(", ");
  const scores = Object.entries(a.scores)
    .map(([k, v]) => `${AREA_LABEL[k as keyof typeof AREA_LABEL]} ${v}/100`)
    .join(", ");
  const library = Object.values(LIBRARY)
    .filter((d) => d.kind === "published")
    .map((d) => {
      const v = formatDataValue(d);
      return `- ${d.label}${v ? `: ${v}` : ""} (${d.source}, ${d.asOf})`;
    })
    .join("\n");

  return `Write the Roomee life-trajectory report for this person.

## THEIR ANSWERS (all of them, word for word)
${answerLines(answers)}

## ROOMEE'S CALCULATIONS
- Life scores (0–100, copy these into each area's score): ${scores}. Overall ${a.overall}/100.
- Rule-based trajectory: ${a.trajectory.summary}
- Money today: take-home ${inr(a.money.income)}/month, essentials ${inr(a.money.expenses)}, EMIs ${inr(a.money.emi)} (${a.money.emiShareNowText} of pay). With upcoming loans: EMIs ${inr(a.money.emi + a.money.upcomingEmi)} (${a.money.emiShareNextText} of pay), leaving ${inr(a.money.monthlySurplusNext)}/month. Savings cover ${a.money.savingsMonths.toFixed(1)} months of essentials.
- Money simulation (4,000 runs, 10 years, IMF inflation, industry pay growth, PLFS job-loss risk):
  - If nothing changes: pay grows ~${Math.round(nc.payGrowthMean * 100)}%/yr; median net worth ${nw(nc)}.
  - On a roadmap (upskill + switch, spend 8% less, prepay costliest loan): pay grows ~${Math.round(rm.payGrowthMean * 100)}%/yr; median net worth ${nw(rm)}.
- Simulated odds:
${a.odds
  .filter((o) => o.basis === "Simulation")
  .map((o) => `  - ${o.outcome}: ${o.noChange} if nothing changes → ${o.roadmap} on the roadmap (driver: ${o.driver})`)
  .join("\n")}
- Changes that move the money odds most:
${a.levers.map((l) => `  - ${l.title}: ${l.effect}`).join("\n")}

## ROOMEE DATA LIBRARY (verified public figures you can quote)
${library}

Now write the full report. Make it brutal, specific and evidence-backed — and different from anything you'd write for anyone else.`;
}

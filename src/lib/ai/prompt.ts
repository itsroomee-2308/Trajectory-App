import type { Analysis } from "../engine/analyze";
import { AREA_LABEL } from "../engine/score";
import { LIBRARY, formatDataValue } from "../data/library";
import { inr } from "../engine/util";
import { CHAPTERS, QUESTIONS, SKIP, isVisible, type Answers } from "../questions";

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
- Set explicitSelfHarmIntent to true only for explicit current intent or plans to self-harm or end their life.
- Questions they skipped or answered "not sure" are NOT negatives. Don't assume the worst; say what you couldn't assess where it matters.`;

const TONE: Record<string, string> = {
  direct: "TONE: Direct and brutally honest — exactly as above.",
  supportive: "TONE: They asked for supportive and encouraging. Stay fully honest about every risk and number, but frame it warmly, acknowledge what is hard, and lead each section with what they can do.",
  analytical: "TONE: They asked for analytical and data-driven. Stay honest, keep emotion out, lead with numbers, comparisons and probabilities, and show your reasoning.",
  mix: "TONE: A mix — blunt about the facts, warm about the person, heavy on data.",
};

const missing = (v: unknown) => v === undefined || v === "" || v === SKIP || (Array.isArray(v) && !v.length);

function answerLines(answers: Answers): string {
  return CHAPTERS.map((c) => {
    const lines: string[] = [];
    for (const q of QUESTIONS.filter((x) => x.chapter === c.id && isVisible(x, answers))) {
      if (q.kind === "numbers") {
        for (const f of q.fields) {
          const v = answers[f.id];
          lines.push(`- ${f.label}: ${missing(v) ? "(skipped)" : `₹${Number(v).toLocaleString("en-IN")}`}`);
        }
        continue;
      }
      if (q.kind === "location") {
        lines.push(`- ${q.prompt} ${[answers.A04C, answers.A04S].filter((x) => !missing(x)).join(", ") || "(skipped)"}`);
        continue;
      }
      const v = answers[q.id];
      let shown: string;
      if (missing(v)) shown = "(skipped)";
      else if (q.kind === "single") shown = q.options.find((o) => o.value === v)?.label ?? String(v);
      else if (q.kind === "multi") shown = (v as string[]).map((x) => q.options.find((o) => o.value === x)?.label ?? x).join(", ");
      else if (q.kind === "scale") shown = `${v} on a 1–${q.steps} scale (${q.low} → ${q.high})`;
      else if (q.kind === "number") shown = q.field.unit === "₹" ? `₹${Number(v).toLocaleString("en-IN")}` : `${v} ${q.field.unit}`;
      else shown = `"${String(v)}"`;
      lines.push(`- ${q.prompt} ${shown}`);
    }
    return `### ${c.name}\n${lines.join("\n")}`;
  }).join("\n\n");
}

export function buildPrompt(a: Analysis, answers: Answers): string {
  const scores = Object.entries(a.scores)
    .map(([k, v]) => `${AREA_LABEL[k as keyof typeof AREA_LABEL]} ${v}/100 (based on ${Math.round(a.areas[k as keyof typeof a.areas].confidence * 100)}% of the relevant questions)`)
    .join(", ");
  const library = Object.values(LIBRARY)
    .filter((d) => d.kind === "published")
    .map((d) => {
      const v = formatDataValue(d);
      return `- ${d.label}${v ? `: ${v}` : ""} (${d.source}, ${d.asOf})`;
    })
    .join("\n");
  const m = a.money;
  let sim = "- Money simulation: not run (no monthly income and spending to simulate). Judge their money from their answers and public data; for students and job-seekers focus on runway, dependence and the path to first/next income.";
  if (a.sims) {
    const nc = a.sims.noChange, rm = a.sims.roadmap;
    const nw = (r: typeof nc) => [1, 3, 5, 10].map((y) => `year ${y}: ${inr(r.netWorthMedian[y])}`).join(", ");
    sim = `- Money simulation (4,000 runs, 10 years, IMF inflation, industry pay growth, PLFS job-loss risk${a.person.workMode === "self" ? ", month-to-month income swings" : ""}):
  - If nothing changes: income grows ~${Math.round(nc.payGrowthMean * 100)}%/yr; median net worth ${nw(nc)}.
  - On a roadmap (upskill + one move, spend 8% less, prepay costliest loan): income grows ~${Math.round(rm.payGrowthMean * 100)}%/yr; median net worth ${nw(rm)}.
- Simulated odds:
${a.odds.filter((o) => o.basis === "Simulation").map((o) => `  - ${o.outcome}: ${o.noChange} if nothing changes → ${o.roadmap} on the roadmap (driver: ${o.driver})`).join("\n")}
- Changes that move the money odds most:
${a.levers.map((l) => `  - ${l.title}: ${l.effect}`).join("\n")}`;
  }
  const factors = (Object.keys(a.areas) as (keyof typeof a.areas)[])
    .map((k) => `  - ${AREA_LABEL[k]}: weakest — ${a.areas[k].factors.slice(0, 3).map((f) => `${f.label} (${f.answer})`).join("; ") || "n/a"}; strongest — ${a.areas[k].factors.slice(-2).map((f) => `${f.label} (${f.answer})`).join("; ") || "n/a"}`)
    .join("\n");

  return `Write the Roomee life-trajectory report for this person.
${TONE[a.person.tone] ?? TONE.direct}

## THEIR ANSWERS (by chapter, word for word)
${answerLines(answers)}

## CONTEXT THAT LINKS THE AREAS
${a.context.map((c) => `- ${c}`).join("\n") || "- (none)"}

## ROOMEE'S CALCULATIONS
- Work situation: ${a.person.workStatus || "not said"}.
- Life scores (0–100, copy these into each area's score): ${scores}. Overall ${a.overall}/100.
- Strongest area: ${AREA_LABEL[a.strongest]}. Priority area (the bottleneck): ${AREA_LABEL[a.priority]}.
- What drives each score:
${factors}
- Rule-based trajectory: ${a.trajectory.summary}
- Money today: income ${inr(m.income)}/month, essentials ${inr(m.essentials)}, other spending ${inr(m.discretionary)}, EMIs ${inr(m.emi)} (${m.emiShareNowText} of income), savings ${inr(m.savings)}, investments about ${inr(m.investments)}, debt ${inr(m.debt)}${m.loanRate ? ` at about ${m.loanRate}%` : ""}. With the planned new loan: EMIs ${inr(m.emi + m.upcomingEmi)} (${m.emiShareNextText}), leaving ${inr(m.monthlySurplusNext)}/month. Savings cover about ${m.savingsMonths.toFixed(1)} months of essentials.
${sim}
- Other risk odds (Roomee's model): ${a.odds.filter((o) => o.basis === "Risk model").map((o) => `${o.outcome}: ${o.noChange} → ${o.roadmap}`).join("; ")}.

## ROOMEE DATA LIBRARY (verified public figures you can quote)
${library}

Now write the full report. Make it specific and evidence-backed — different from anything you'd write for anyone else. The identity name, three insights and connections are what they'll see first: make them sharp.`;
}

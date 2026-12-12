import type { Analysis } from "../engine/analyze";
import { AREA_LABEL } from "../engine/score";
import { dp, formatDataValue } from "../data/library";
import { inr, pctRange } from "../engine/util";

export const SYSTEM_PROMPT = `You are the writer for Roomee, an app that gives people a brutally honest, data-backed forecast of where their life is heading, and a roadmap to change it.

You receive a structured analysis produced by Roomee's engine. The engine has already done every calculation. Your job is to turn it into the report's words.

VOICE
- Brutally honest, direct and specific. Say the hard thing plainly. No sugar-coating, no therapy-speak, no filler.
- Second person ("you"). Indian English. Short sentences. Concrete, not generic.
- Never insult the person or call them names (no "lazy", "loser", "pathetic"). Describe patterns and consequences, not character.
- Every section moves toward action. The roadmap must be specific to their answers and their 5-year goal.

HARD RULES
1. Use ONLY facts from the analysis. Never invent habits, events, people, amounts, diagnoses or history the person didn't give.
2. Use ONLY numbers that appear in the analysis, written exactly as given (for example "₹13.0 lakh", "52%", "20–30%"). Do not calculate new numbers. Do not invent percentages. Durations like "6 months" or "2 years" are fine.
3. Each forecast bullet's "because" must cite the person's own answers. Its dataIds must come from the provided list and must actually support the point; use [] if none fit.
4. Never forecast or mention suicide, self-harm, or the death of a specific family member. You may talk about ageing parents' needs and costs.
5. Health: describe risk, never diagnose; health actions say to confirm with a doctor or the right specialist.
6. Money: name strategies (emergency fund, debt avalanche, SIP into a broad index fund), never specific funds, stocks, crypto or products.
7. If the person wrote something about feeling hopeless or purposeless, address it directly and respectfully in the purpose and mind sections, and include talking to a counsellor as a concrete roadmap action.
8. Output must match the JSON schema exactly.`;

export function buildPrompt(a: Analysis): string {
  const nc = a.sims.noChange;
  const rm = a.sims.roadmap;
  const nwRow = (r: typeof nc) => [0, 3, 5, 7, 10].map((y) => `year ${y}: ${inr(r.netWorthMedian[y])}`).join("; ");
  const payload = {
    person: a.person,
    factsFromAnswers: a.facts,
    lifeScores_0to100: Object.fromEntries(Object.entries(a.scores).map(([k, v]) => [AREA_LABEL[k as keyof typeof AREA_LABEL], `${v} (${a.bands[k as keyof typeof a.bands]})`])),
    overallScore: a.overall,
    trajectory: a.trajectory,
    flags: a.flags,
    money: {
      takeHomePerMonth: inr(a.money.income),
      essentialSpendingPerMonth: inr(a.money.expenses),
      savings: inr(a.money.savings),
      loansToday: inr(a.money.debt),
      emiToday: inr(a.money.emi),
      emiShareOfIncomeToday: a.money.emiShareNowText,
      upcomingLoans: inr(a.money.upcomingDebt),
      upcomingLoanEmi: inr(a.money.upcomingEmi),
      totalEmiAfterUpcomingLoans: inr(a.money.emi + a.money.upcomingEmi),
      emiShareOfIncomeAfterUpcomingLoans: a.money.emiShareNextText,
      monthlyLeftOverAfterUpcomingLoans: inr(a.money.monthlySurplusNext),
      monthsOfExpensesSaved: a.money.savingsMonths.toFixed(1),
    },
    simulation: {
      noChange: {
        medianNetWorth: nwRow(nc),
        debtTrapRisk3y: pctRange(nc.pDebtTrap3y),
        payGrowthPerYear: `${Math.round(nc.payGrowthMean * 100)}%`,
        medianTakeHomeIn5Years: inr(nc.incomeMedian5y),
      },
      roadmap: {
        medianNetWorth: nwRow(rm),
        debtTrapRisk3y: pctRange(rm.pDebtTrap3y),
        payGrowthPerYear: `${Math.round(rm.payGrowthMean * 100)}%`,
        medianTakeHomeIn5Years: inr(rm.incomeMedian5y),
      },
    },
    odds: a.odds.map((o) => ({ outcome: o.outcome, ifNothingChanges: o.noChange, onTheRoadmap: o.roadmap, mainDriver: o.driver, basis: o.basis })),
    leversThatMoveTheOddsMost: a.levers.map((l) => ({ change: l.title, effect: l.effect })),
    publicDataPoints: a.dataIds.map((id) => {
      const d = dp(id);
      const v = formatDataValue(d);
      return { id, fact: v ? `${d.label}: ${v}` : d.label, source: d.source, asOf: d.asOf };
    }),
  };
  return `Write the Roomee report for this person.\n\nANALYSIS (JSON):\n${JSON.stringify(payload, null, 1)}`;
}

/** Everything the narrative is allowed to quote numerically. */
export function allowedNumberText(a: Analysis, prompt: string): string {
  return prompt + " " + JSON.stringify(a.person) + " " + a.facts.join(" ");
}

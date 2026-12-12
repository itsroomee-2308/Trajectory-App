import type { Analysis } from "../engine/analyze";
import { AREA_LABEL, type AreaId } from "../engine/score";
import { inr } from "../engine/util";
import type { AreaAnalysis, Forecast, Narrative } from "./narrative";

/**
 * The basic report, used only when Gemini can't be reached (no key, daily free limit used up, timeout).
 * It is built from Roomee's own calculations, so it's accurate but far less personal than the AI report.
 */
export function fallbackNarrative(a: Analysis): Narrative {
  const f = new Set(a.flags);
  const m = a.money;
  const nc = a.sims.noChange;
  const rm = a.sims.roadmap;
  const p = a.person;
  const weakest = (Object.keys(a.scores) as AreaId[]).sort((x, y) => a.scores[x] - a.scores[y]);
  const factFor: Record<AreaId, string> = { career: a.facts[2], finance: a.facts[3], health: a.facts[7], mind: a.facts[6], relationships: a.facts[5], purpose: a.facts[8] };
  const area = (k: AreaId): AreaAnalysis => ({
    score: a.scores[k],
    verdict: `${AREA_LABEL[k]}: ${a.scores[k]}/100 — ${a.bands[k] === "red" ? "needs change now" : a.bands[k] === "amber" ? "needs watching" : "on track"}.`,
    analysis: factFor[k],
    versusPeers: `Compared with ${p.cohort}.`,
    strengths: a.bands[k] === "green" ? [`${AREA_LABEL[k]} is one of your stronger areas.`] : [],
    risks: a.bands[k] === "red" ? [`${AREA_LABEL[k]} is pulling your overall trajectory down.`] : [],
  });
  const odd = (id: string) => a.odds.find((o) => o.id === id);
  const fc = (title: string, forecast: string, because: string, dataSays: string, chance: string): Forecast => ({ title, forecast, because, dataSays, chance });

  const short: Forecast[] = [
    f.has("debt_trap_risk")
      ? fc(
          "The debt squeeze starts now",
          `Your EMIs will take ${m.emiShareNextText} of your take-home pay${m.upcomingDebt > 0 ? " once the new loan starts" : ""}, ${m.monthlySurplusNext < 0 ? `leaving you ${inr(-m.monthlySurplusNext)} short every month` : `leaving ${inr(m.monthlySurplusNext)} a month`} after essentials.`,
          `Because you take home ${inr(m.income)}, spend ${inr(m.expenses)} on essentials and owe ${inr(m.debt + m.upcomingDebt)} today and in the next year.`,
          "RBI: India's household debt has reached 45.5% of GDP, driven by personal loans.",
          odd("debt_trap")?.noChange ?? ""
        )
      : fc("Your money is holding, for now", `You keep ${inr(m.monthlySurplusNext)} a month after essentials and EMIs.`, `Because your EMIs are ${m.emiShareNextText} of your take-home pay.`, "IMF: inflation in India is forecast at about 5% this year.", odd("debt_trap")?.noChange ?? ""),
    fc(
      a.scores.career < 45 ? "Your pay barely beats inflation" : "Your career keeps compounding",
      `With your current career signals, pay grows about ${Math.round(nc.payGrowthMean * 100)}% a year.`,
      "Because of what you told us about job satisfaction, growth and learning.",
      "Aon: average salary increase in India for 2026 is projected at 9.1%.",
      odd("income_double")?.noChange ?? ""
    ),
  ];

  return {
    explicitSelfHarmIntent: false,
    trajectoryTitle: a.trajectory.primary,
    secondaryInfluences: a.trajectory.secondary.length ? a.trajectory.secondary : ["—"],
    headline: `${p.firstName ? p.firstName + ", your" : "Your"} trajectory: ${a.trajectory.primary}.`,
    outlook: `Your weakest areas are ${AREA_LABEL[weakest[0]].toLowerCase()} and ${AREA_LABEL[weakest[1]].toLowerCase()}. ${a.trajectory.summary}`,
    areas: { career: area("career"), finance: area("finance"), health: area("health"), mind: area("mind"), relationships: area("relationships"), purpose: area("purpose") },
    shortTerm: short,
    midTerm: [fc("The money gap widens", `Median net worth in 5 years: ${inr(nc.netWorthMedian[5])} if nothing changes, against ${inr(rm.netWorthMedian[5])} on the roadmap.`, "Because of your savings, loans and pay growth today.", "Roomee simulation, 4,000 runs.", "")],
    longTerm: [fc("Ten years from now", `Median net worth after 10 years: ${inr(nc.netWorthMedian[10])} if nothing changes, ${inr(rm.netWorthMedian[10])} on the roadmap.`, "Because small monthly differences compound for a decade.", "Roomee simulation, 4,000 runs.", "")],
    oldAge: "Your retirement depends on what you save in the next ten years.",
    worstCase: "A job loss or medical event while carrying today's commitments leads to missed payments and costlier borrowing.",
    bestCaseWithoutChange: "You get by, but in five years you are where you are now, only older.",
    probabilities: a.odds.map((o) => ({ outcome: o.outcome, ifNothingChanges: o.noChange, withTheRoadmap: o.roadmap ?? "", why: o.driver })),
    hardTruths: [`Your ${AREA_LABEL[weakest[0]].toLowerCase()} is the most urgent problem right now.`, "Nothing in your answers shows a plan that changes the numbers on its own.", "The cost of waiting compounds every year."],
    careerDeepDive: { roleOutlook: "", skillsToAdd: [], targetRoles: [], payBenchmark: "" },
    moneyDeepDive: { debtPlan: "List every loan with its interest rate and prepay the costliest first.", savingsPlan: `Build a buffer of ${inr(m.expenses * 6)} (6 months of essentials).`, investingPlan: "Once high-interest debt is gone, start a monthly SIP into a broad index fund.", monthlyBudget: "" },
    healthDeepDive: { keyRisks: "", conditionNotes: "", dailyHabits: ["Move for 30 minutes a day", "Sleep 7–8 hours"], checkups: ["A full annual health check-up"] },
    mindAndRelationships: { mind: "", relationships: "", purpose: "" },
    roadmap: a.levers.map((l, i) => ({ name: l.title, timeframe: i === 0 ? "Months 0–12" : "Months 0–24", goal: l.effect, actions: [l.title], milestones: [], chanceOfSuccess: "", whatCouldDerailIt: "" })),
    realisticTimeline: { oneYear: "", twoToThreeYears: "", fiveYears: "", sevenToTenYears: "" },
    keyTakeaways: a.levers.map((l) => l.title),
    closing: "You're not doomed. But the clock is running.",
    sourcesReferred: [],
  };
}

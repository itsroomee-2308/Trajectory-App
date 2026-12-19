import type { Analysis } from "../engine/analyze";
import { AREA_LABEL, AREA_ORDER, type AreaId } from "../engine/score";
import { inr } from "../engine/util";
import type { AreaAnalysis, Forecast, Narrative } from "./narrative";

/**
 * The basic report, used only when Gemini can't be reached (no key, daily free limit used up, timeout).
 * It is built from Roomee's own calculations, so it's accurate but far less personal than the AI report.
 */
export function fallbackNarrative(a: Analysis): Narrative {
  const f = new Set(a.flags);
  const m = a.money;
  const p = a.person;
  const nc = a.sims?.noChange;
  const rm = a.sims?.roadmap;
  const weakest = [...AREA_ORDER].sort((x, y) => a.scores[x] - a.scores[y]);
  const area = (k: AreaId): AreaAnalysis => {
    const fs = a.areas[k].factors;
    return {
      score: a.scores[k],
      verdict: `${AREA_LABEL[k]}: ${a.scores[k]}/100 — ${a.bands[k] === "red" ? "needs change now" : a.bands[k] === "amber" ? "needs watching" : "on track"}.`,
      analysis: fs.length ? `This score comes from ${fs.length} of your answers. What pulls it down most: ${fs.slice(0, 3).map((x) => `${x.label.toLowerCase()} (${x.answer})`).join(", ")}.` : "You skipped most questions in this area, so there's little to go on.",
      versusPeers: `Compared with ${p.cohort}.`,
      strengths: fs.filter((x) => x.score >= 70).slice(-3).map((x) => `${x.label}: ${x.answer}`),
      risks: fs.filter((x) => x.score < 45).slice(0, 3).map((x) => `${x.label}: ${x.answer}`),
      actions: a.levers.filter((l) => l.area === k).map((l) => l.title),
    };
  };
  const odd = (id: string) => a.odds.find((o) => o.id === id);
  const fc = (title: string, forecast: string, because: string, dataSays: string, chance: string): Forecast => ({ title, forecast, because, dataSays, chance });

  const short: Forecast[] = [];
  if (m.known)
    short.push(
      f.has("debt_trap_risk")
        ? fc("The debt squeeze starts now", `Your EMIs will take ${m.emiShareNextText} of your income${m.upcomingDebt > 0 ? " once the new loan starts" : ""}, ${m.monthlySurplusNext < 0 ? `leaving you ${inr(-m.monthlySurplusNext)} short every month` : `leaving ${inr(m.monthlySurplusNext)} a month`}.`, `Because you bring in ${inr(m.income)} and spend ${inr(m.expenses)} a month.`, "RBI: India's household debt has reached 45.5% of GDP, driven by personal loans.", odd("debt_trap")?.noChange ?? "")
        : fc("Your money is holding, for now", `You keep ${inr(m.monthlySurplusNext)} a month after spending and EMIs.`, `Because your EMIs are ${m.emiShareNextText} of your income.`, "IMF: inflation in India is forecast at about 5% this year.", odd("debt_trap")?.noChange ?? "")
    );
  if (nc) short.push(fc(a.scores.career < 45 ? "Your income barely beats inflation" : "Your career keeps compounding", `With your current career signals, income grows about ${Math.round(nc.payGrowthMean * 100)}% a year.`, "Because of what you told us about your work.", "Aon: average salary increase in India for 2026 is projected at 9.1%.", odd("income_double")?.noChange ?? ""));
  short.push(fc(`${AREA_LABEL[weakest[0]]} is your bottleneck`, `At ${a.scores[weakest[0]]}/100, ${AREA_LABEL[weakest[0]].toLowerCase()} is holding the rest of your life back.`, "Because of your answers in this area.", "Roomee scoring.", ""));

  return {
    explicitSelfHarmIntent: false,
    identityName: a.trajectory.primary === "Upward Growth" ? "The Steady Climber" : a.trajectory.primary === "At Risk" ? "The Stretched Thin" : a.trajectory.primary === "Transformation" ? "The Builder in Motion" : a.trajectory.primary === "Stagnation" ? "The Holding Pattern" : "The Work in Progress",
    identityLine: a.trajectory.summary,
    topInsights: weakest.slice(0, 3).map((k) => ({ title: `${AREA_LABEL[k]} is at ${a.scores[k]}/100`, detail: a.areas[k].factors[0] ? `The biggest drag: ${a.areas[k].factors[0].label.toLowerCase()} (${a.areas[k].factors[0].answer}).` : "Not enough answers to say more.", area: k })),
    connections: [],
    trajectoryTitle: a.trajectory.primary,
    secondaryInfluences: a.trajectory.secondary.length ? a.trajectory.secondary : ["—"],
    headline: `${p.firstName ? p.firstName + ", your" : "Your"} trajectory: ${a.trajectory.primary}.`,
    outlook: `Your weakest areas are ${AREA_LABEL[weakest[0]].toLowerCase()} and ${AREA_LABEL[weakest[1]].toLowerCase()}. ${a.trajectory.summary}`,
    areas: { career: area("career"), finance: area("finance"), health: area("health"), mind: area("mind"), relationships: area("relationships"), purpose: area("purpose") },
    shortTerm: short,
    midTerm: nc && rm ? [fc("The money gap widens", `Median net worth in 5 years: ${inr(nc.netWorthMedian[5])} if nothing changes, against ${inr(rm.netWorthMedian[5])} on the roadmap.`, "Because of your savings, loans and income today.", "Roomee simulation, 4,000 runs.", "")] : [],
    longTerm: nc && rm ? [fc("Ten years from now", `Median net worth after 10 years: ${inr(nc.netWorthMedian[10])} if nothing changes, ${inr(rm.netWorthMedian[10])} on the roadmap.`, "Because small monthly differences compound for a decade.", "Roomee simulation, 4,000 runs.", "")] : [],
    oldAge: "Your retirement depends on what you save in the next ten years.",
    worstCase: "A job loss or medical event while carrying today's commitments leads to missed payments and costlier borrowing.",
    bestCaseWithoutChange: "You get by, but in five years you are where you are now, only older.",
    probabilities: a.odds.map((o) => ({ outcome: o.outcome, ifNothingChanges: o.noChange, withTheRoadmap: o.roadmap ?? "", why: o.driver })),
    hardTruths: [`Your ${AREA_LABEL[weakest[0]].toLowerCase()} is the most urgent problem right now.`, "Nothing in your answers shows a plan that changes the numbers on its own.", "The cost of waiting compounds every year."],
    careerDeepDive: { roleOutlook: "", skillsToAdd: [], targetRoles: [], payBenchmark: "" },
    moneyDeepDive: { debtPlan: m.debt > 0 ? "List every loan with its interest rate and prepay the costliest first." : "", savingsPlan: m.essentials > 0 ? `Build a buffer of ${inr(m.essentials * 6)} (6 months of essentials).` : "Build a buffer of 6 months of essentials.", investingPlan: "Once high-interest debt is gone, start a monthly SIP into a broad index fund.", monthlyBudget: "" },
    healthDeepDive: { keyRisks: "", conditionNotes: "", dailyHabits: ["Move for 30 minutes a day", "Sleep 7–8 hours"], checkups: ["A full annual health check-up"] },
    mindAndRelationships: { mind: "", relationships: "", purpose: "" },
    roadmap: a.levers.map((l, i) => ({ name: l.title, timeframe: i === 0 ? "Months 0–12" : "Months 0–24", goal: l.effect, actions: [l.title], milestones: [], chanceOfSuccess: "", whatCouldDerailIt: "" })),
    realisticTimeline: { oneYear: "", twoToThreeYears: "", fiveYears: "", sevenToTenYears: "" },
    keyTakeaways: a.levers.map((l) => l.title),
    closing: "You're not doomed. But the clock is running.",
    sourcesReferred: [],
  };
}

import type { Analysis } from "../engine/analyze";
import { AREA_LABEL, type AreaId } from "../engine/score";
import { inr, pctRange } from "../engine/util";
import type { Bullet, Narrative } from "./narrative";

/**
 * Template-built report text, used when Gemini is unavailable or its draft fails validation twice.
 * Less personal than the AI version, but every word is grounded in the analysis.
 */
export function fallbackNarrative(a: Analysis): Narrative {
  const f = new Set(a.flags);
  const m = a.money;
  const nc = a.sims.noChange;
  const rm = a.sims.roadmap;
  const p = a.person;
  const weakest = (Object.keys(a.scores) as AreaId[]).sort((x, y) => a.scores[x] - a.scores[y]);

  const short: Bullet[] = [];
  if (f.has("debt_trap_risk")) {
    short.push({
      title: "The debt squeeze starts now",
      forecast: `Your EMIs will take ${m.emiShareNextText} of your take-home pay${m.upcomingDebt > 0 ? " once the new loan starts" : ""}, ${m.monthlySurplusNext < 0 ? `leaving you ${inr(-m.monthlySurplusNext)} short every month after essentials` : `leaving just ${inr(m.monthlySurplusNext)} a month after essentials`}. In our simulation, the chance you need emergency borrowing of more than ${inr(nc.debtTrapThreshold)} within 3 years is ${pctRange(nc.pDebtTrap3y)}.`,
      because: `Because you take home ${inr(m.income)}, spend ${inr(m.expenses)} on essentials and owe ${inr(m.debt + m.upcomingDebt)} today and in the next year.`,
      dataIds: ["rbi_household_debt"].filter((x) => a.dataIds.includes(x)),
    });
  } else {
    short.push({
      title: "Your money is holding, for now",
      forecast: `You keep ${inr(m.monthlySurplusNext)} a month after essentials and EMIs. The chance of needing emergency borrowing of more than ${inr(nc.debtTrapThreshold)} in 3 years is ${pctRange(nc.pDebtTrap3y)}.`,
      because: `Because your EMIs are ${m.emiShareNextText} of your take-home pay.`,
      dataIds: ["imf_cpi_2026"],
    });
  }
  short.push({
    title: a.scores.career < 45 ? "Your pay barely beats inflation" : "Your career keeps compounding",
    forecast:
      a.scores.career < 45
        ? `With your current signals, pay grows about ${Math.round(nc.payGrowthMean * 100)}% a year, close to inflation. Standing still is the likely outcome.`
        : `Pay growth of about ${Math.round(nc.payGrowthMean * 100)}% a year keeps you ahead of inflation if you keep learning.`,
    because: `Because of what you told us about job satisfaction, growth and learning.`,
    dataIds: [a.payBaseId, "imf_cpi_2026"].filter((x) => a.dataIds.includes(x)),
  });
  if (f.has("health_decline")) {
    short.push({
      title: "Your body keeps the score",
      forecast: `Your health is already ${a.bands.health}, and your current habits push it lower. Expect more pain, less energy and more medical spending.`,
      because: `Because you rated your health ${p.condition ? `and live with ${p.condition}` : ""} and described your exercise and habits.`.replace("  ", " "),
      dataIds: [f.has("smoking_with_condition") && a.dataIds.includes("smoking_as") ? "smoking_as" : "icmr_hypertension"],
    });
  }
  if (f.has("low_wellbeing") || a.scores.mind < 45) {
    short.push({
      title: "Low energy makes every change harder",
      forecast: "At this level of wellbeing, starting anything new feels heavy, so problems compound quietly.",
      because: "Because you rated your mental wellbeing low and said you rarely do anything for your mind.",
      dataIds: [],
    });
  }

  const mid: Bullet[] = [
    {
      title: a.scores.career < 45 ? "Overtaken at work" : "Choose your next step deliberately",
      forecast:
        a.scores.career < 45
          ? "Data, AI and fintech roles are growing fastest. Without new skills, you compete in a shrinking middle and are more exposed when cuts come."
          : "The fastest-growing roles are in data, AI and fintech. Your next move decides which side of that shift you're on.",
      because: "Because of your current learning hours and how you described your growth.",
      dataIds: ["wef_fastest_growing", "wef_ai_transform"],
    },
    {
      title: "The money gap widens",
      forecast: `Median net worth in 5 years: ${inr(nc.netWorthMedian[5])} if nothing changes, against ${inr(rm.netWorthMedian[5])} on the roadmap.`,
      because: `Because of your savings, loans and pay growth today.`,
      dataIds: ["hh_savings_gdp"].filter((x) => a.dataIds.includes(x)),
    },
  ];
  const long: Bullet[] = [
    {
      title: "Ten years from now",
      forecast: `If nothing changes, median net worth after 10 years is ${inr(nc.netWorthMedian[10])}. On the roadmap it is ${inr(rm.netWorthMedian[10])}.`,
      because: "Because small monthly differences compound for a decade.",
      dataIds: [],
    },
    {
      title: "Health becomes the constraint",
      forecast: "Whatever you neglect in your body now shows up as cost and limits in your forties.",
      because: `Because your health score today is ${a.scores.health} out of 100.`,
      dataIds: ["icmr_diabetes"],
    },
  ];

  return {
    headline: `${p.firstName ? p.firstName + ", your" : "Your"} trajectory: ${a.trajectory.primary}${a.trajectory.secondary.length ? `, with ${a.trajectory.secondary[0].toLowerCase()}` : ""}.`,
    outlook: `Your weakest areas are ${AREA_LABEL[weakest[0]].toLowerCase()} and ${AREA_LABEL[weakest[1]].toLowerCase()}. If nothing changes, the next 3–5 years follow the numbers below. The roadmap shows how much of that you can change.`,
    currentState: {
      career: `Career score ${a.scores.career} out of 100 (${a.bands.career}). ${a.facts[2]}`,
      finance: `Money score ${a.scores.finance} out of 100 (${a.bands.finance}). ${a.facts[3]}`,
      health: `Health score ${a.scores.health} out of 100 (${a.bands.health}). ${a.facts[7]}`,
      mind: `Mind score ${a.scores.mind} out of 100 (${a.bands.mind}). ${a.facts[6]}`,
      relationships: `Relationships score ${a.scores.relationships} out of 100 (${a.bands.relationships}). ${a.facts[5]}`,
      purpose: `Purpose score ${a.scores.purpose} out of 100 (${a.bands.purpose}). ${a.facts[8]}`,
    },
    shortTerm: short.slice(0, 5),
    midTerm: mid,
    longTerm: long,
    oldAge: "Retirement on today's path depends on what you save in the next ten years. Without a buffer, you depend on family or keep working longer than you'd choose.",
    worstCase: "A job loss or medical event while carrying today's commitments leads to missed payments, costlier borrowing and health put off to save money.",
    bestCase: "You get by: bills paid, job kept, relationships intact, but in five years you are where you are now, only older.",
    hardTruths: [
      `Your ${AREA_LABEL[weakest[0]].toLowerCase()} is the most urgent problem in your life right now.`,
      "Nothing in your answers shows a plan that changes the numbers on its own.",
      "The cost of waiting compounds every year.",
    ],
    roadmap: [
      { name: "Reset", timeframe: "Months 0–6", focus: "Stabilise your body, mind and daily routine.", actions: ["See a doctor for a full check-up and any condition you have", "Move for 20 minutes a day", "Talk to a counsellor if you feel stuck or low"], outcome: "More energy and a routine you can build on." },
      { name: "Money plan", timeframe: "Months 0–12", focus: "Stop the leaks and build a buffer.", actions: ["List every loan with its interest rate", "Prepay the costliest loan first", "Build one month of expenses as a buffer"], outcome: "Your debt is falling and you have a cushion." },
      { name: "Skills and switch", timeframe: "Months 6–24", focus: "Become worth more in the market.", actions: ["Pick one in-demand skill next to your current role", "Practise on real projects", "Switch only when you can command a real jump"], outcome: "A clearly better role or pay." },
      { name: "Build wealth", timeframe: "Years 2–5", focus: "Make money work for you.", actions: ["Build a 6-month emergency fund", "Start a monthly SIP into a broad index fund", "Review your plan every 90 days"], outcome: "Savings that grow without you thinking about them." },
    ],
    closing: "You're not doomed. But the clock is running, and the next 12 months decide which of these two futures you get.",
  };
}

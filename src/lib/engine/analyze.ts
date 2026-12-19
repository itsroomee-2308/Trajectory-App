/**
 * Builds the full, deterministic analysis for one person: scores (with the factors behind them),
 * trajectory, money simulation, odds, levers, a context model and the data points that back them.
 * Gemini turns this into words; it never changes Roomee's numbers.
 */
import { CHAPTERS, isEmployed, isJobSeeking, isRetired, isSelfEmployed, isStudent, type Answers } from "../questions";
import { INDUSTRY_PAY_ID, dp, type DataPoint } from "../data/library";
import { AREA_LABEL, AREA_ORDER, band, conditionName, hasCondition, labelOf, list, moneyFacts, num, scoreAreas, str, type AreaId, type AreaResult, type Band, type Money, type Scores } from "./score";
import { simulate, type SimResult } from "./simulate";
import { clamp, hashString, inr, mean, pct, pctRange, round } from "./util";

export type Likelihood = "Low" | "Moderate" | "High" | "Very high";
export type OddsRow = { id: string; outcome: string; noChange: string; roadmap?: string; driver: string; basis: "Simulation" | "Risk model"; dataIds: string[] };
export type Lever = { id: string; title: string; effect: string; area: AreaId };

export type Analysis = {
  version: 3;
  generatedAt: string;
  person: {
    firstName: string;
    age: number;
    gender: string;
    city: string;
    state: string;
    education: string;
    workStatus: string;
    workMode: "employed" | "self" | "student" | "seeking" | "retired";
    industry: string;
    jobTitle: string;
    level: string;
    cohort: string;
    relationship: string;
    children: string;
    condition: string;
    conditionUnderCare: string;
    smoking: string;
    fiveYears: string;
    fiveYearPicks: string;
    goal12m: string;
    improveFirst: string[];
    values: string;
    tone: "direct" | "supportive" | "analytical" | "mix";
    anythingElse: string;
  };
  facts: { chapter: string; lines: string[] }[];
  context: string[]; // cross-area circumstances (dependants, hours, health limits…)
  money: Money & { emiShareNowText: string; emiShareNextText: string };
  scores: Scores;
  areas: Record<AreaId, AreaResult>;
  bands: Record<AreaId, Band>;
  overall: number;
  strongest: AreaId;
  priority: AreaId;
  trajectory: { primary: string; secondary: string[]; summary: string };
  flags: string[];
  simAvailable: boolean;
  sims: { noChange: SimResult; roadmap: SimResult } | null;
  odds: OddsRow[];
  levers: Lever[];
  payBaseId: string;
  dataIds: string[];
  assumptions: string[];
  badges: { name: string; line: string }[];
};

const likelihood = (risk: number): Likelihood => (risk >= 70 ? "Very high" : risk >= 50 ? "High" : risk >= 30 ? "Moderate" : "Low");

export function analyze(a: Answers): Analysis {
  const age = clamp(num(a, "A02") ?? 30, 18, 100);
  const workMode: Analysis["person"]["workMode"] = isEmployed(a) ? "employed" : isSelfEmployed(a) ? "self" : isStudent(a) ? "student" : isRetired(a) ? "retired" : isJobSeeking(a) ? "seeking" : "employed";
  const payBaseId = INDUSTRY_PAY_ID[str(a, "C02")] ?? "pay_avg_2026";
  const payBase = dp(payBaseId).value;

  const money = moneyFacts(a, dp("asm_new_loan_rate").value, dp("asm_new_loan_years").value);
  const areas = scoreAreas(a, money);
  const scores = Object.fromEntries(AREA_ORDER.map((k) => [k, areas[k].score])) as Scores;
  const bands = Object.fromEntries(AREA_ORDER.map((k) => [k, band(scores[k])])) as Record<AreaId, Band>;
  const overall = round(mean(Object.values(scores)));
  // In retirement, "career" is about meaningful activity — it shouldn't be named the bottleneck or the strength.
  const sorted = AREA_ORDER.filter((k) => !(workMode === "retired" && k === "career")).sort((x, y) => scores[x] - scores[y]);
  const priority = sorted[0];
  const strongest = sorted[sorted.length - 1];

  const condition = hasCondition(a) ? conditionName(a) : "";
  const smoking = str(a, "H11");
  const smokesDaily = smoking === "daily";

  // ── Money simulation (only when there's income and spending to simulate) ──
  const simAvailable = money.known && money.income > 0 && (workMode === "employed" || workMode === "self" || workMode === "retired");
  const seed = hashString(JSON.stringify(a));
  const predictability = num(a, "C18") ?? num(a, "M03") ?? 3;
  const simIn = {
    money,
    payBase,
    careerScore: scores.career,
    healthScore: scores.health,
    hasCondition: !!condition,
    smokesDaily,
    mode: (workMode === "self" ? "self" : workMode === "retired" ? "retired" : "salaried") as "self" | "retired" | "salaried",
    volatility: workMode === "self" ? clamp((5 - predictability) * 0.08, 0.02, 0.4) : 0,
    newLoanAssetGrowth: str(a, "M20P") === "home" ? dp("asm_home_growth").value / 100 : str(a, "M20P") === "vehicle" ? -dp("asm_vehicle_depreciation").value / 100 : null,
    seed,
  };
  const noChange = simAvailable ? simulate(simIn, "noChange") : null;
  const roadmap = simAvailable ? simulate(simIn, "roadmap") : null;
  const leverCareer = simAvailable && workMode !== "retired" ? simulate(simIn, "leverCareer", 2000) : null;
  const leverMoney = simAvailable ? simulate(simIn, "leverMoney", 2000) : null;
  const leverNoNewLoan = simAvailable && money.upcomingDebt > 0 ? simulate(simIn, "leverNoNewLoan", 2000) : null;

  // ── Flags & trajectory ──────────────────────────────────────────────────
  const flags: string[] = [];
  const emiRisk = dp("asm_emi_risk").value / 100;
  if (money.known && money.income > 0 && (money.emiShareNext >= emiRisk || money.monthlySurplusNext < 0 || (noChange?.pDebtTrap3y ?? 0) >= 0.2)) flags.push("debt_trap_risk");
  if (["often", "missed"].includes(str(a, "M19"))) flags.push("repayment_stress");
  if (money.savingsMonths < 1) flags.push("no_buffer");
  if (str(a, "M22") === "no") flags.push("no_health_insurance");
  if (scores.health < 40 || (condition && smokesDaily)) flags.push("health_decline");
  if (condition && str(a, "H18") === "no") flags.push("untreated_condition");
  if ((num(a, "W01") ?? 5) <= 3) flags.push("low_wellbeing");
  if (scores.career < 40) flags.push("career_plateau");
  if (scores.purpose < 35) flags.push("purpose_drift");
  if (str(a, "C13") === "60+" || (scores.mind < 40 && ["often", "always"].includes(str(a, "C14")))) flags.push("burnout_risk");
  if (scores.relationships < 45) flags.push("relationship_strain");
  if (["often", "always"].includes(str(a, "R16"))) flags.push("loneliness");
  if (workMode === "seeking") flags.push("out_of_work");

  const reds = AREA_ORDER.filter((k) => bands[k] === "red");
  let primary: string;
  if (reds.length >= 4 && (bands.finance === "red" || bands.health === "red")) primary = "At Risk";
  else if (overall >= 72 && scores.career >= 65) primary = "Upward Growth";
  else if (overall >= 62) primary = "Steady & Comfortable";
  else if (scores.career >= 55 && (str(a, "P06") === "consistent" || ["active", "planning"].includes(str(a, "C15")))) primary = "Transformation";
  else if (scores.career < 45 && scores.purpose < 50) primary = "Stagnation";
  else primary = "Instability";
  const secondary: string[] = [];
  if (flags.includes("debt_trap_risk")) secondary.push("Debt trap risk");
  if (flags.includes("health_decline")) secondary.push("Health decline");
  if (flags.includes("burnout_risk")) secondary.push("Burnout risk");
  if (flags.includes("purpose_drift") && primary !== "Stagnation") secondary.push("Loss of purpose");
  if (flags.includes("relationship_strain")) secondary.push("Relationship strain");
  const summary = `${primary}${secondary.length ? `, with ${secondary.slice(0, 2).join(" and ").toLowerCase()}` : ""}. Priority area: ${AREA_LABEL[priority].toLowerCase()} (${scores[priority]}). Strongest: ${AREA_LABEL[strongest].toLowerCase()} (${scores[strongest]}).`;

  // ── Odds ─────────────────────────────────────────────────────────────────
  const odds: OddsRow[] = [];
  if (noChange && roadmap) {
    odds.push({ id: "debt_trap", outcome: `Needs more than ${inr(noChange.debtTrapThreshold)} of emergency borrowing within 3 years`, noChange: pctRange(noChange.pDebtTrap3y), roadmap: pctRange(roadmap.pDebtTrap3y), driver: money.emi + money.upcomingEmi > 0 ? `EMIs at ${pct(money.emiShareNext)} of take-home pay` : `Monthly surplus of ${inr(money.monthlySurplusNext)}`, basis: "Simulation", dataIds: ["imf_cpi_2026", payBaseId, "plfs_urban_ur"] });
    odds.push({ id: "emergency_fund", outcome: "Has 6 months of expenses saved in 3 years", noChange: pctRange(noChange.pEmergencyFund3y), roadmap: pctRange(roadmap.pEmergencyFund3y), driver: money.savingsMonths < 1 ? "No savings buffer today" : `${money.savingsMonths.toFixed(1)} months of buffer today`, basis: "Simulation", dataIds: ["imf_cpi_2026"] });
    if (workMode !== "retired") odds.push({ id: "income_double", outcome: "Income doubles within 5 years", noChange: pctRange(noChange.pIncomeDouble5y), roadmap: pctRange(roadmap.pIncomeDouble5y), driver: `Income growth around ${pct(noChange.payGrowthMean)} a year vs ${payBase}% industry average`, basis: "Simulation", dataIds: [payBaseId, "pay_avg_2026"] });
    if (noChange.pDebtFree5y !== null && roadmap.pDebtFree5y !== null) odds.push({ id: "debt_free", outcome: "Completely debt-free within 5 years", noChange: pctRange(noChange.pDebtFree5y), roadmap: pctRange(roadmap.pDebtFree5y), driver: `${inr(money.debt + money.upcomingDebt)} of loans, today and upcoming`, basis: "Simulation", dataIds: [] });
  }
  const healthRisk = clamp(100 - scores.health + (age >= 40 ? 10 : 0) + (smokesDaily ? 10 : 0) + (flags.includes("untreated_condition") ? 10 : 0), 0, 100);
  const exerciseNone = str(a, "H06") === "0";
  odds.push({ id: "health_decline", outcome: "Noticeable decline in physical health within 5 years", noChange: likelihood(healthRisk), roadmap: likelihood(clamp(healthRisk - 30 - (smokesDaily ? 10 : 0) - (exerciseNone ? 10 : 0), 0, 100)), driver: [smokesDaily && "daily tobacco", exerciseNone && "no exercise", condition && condition, str(a, "H01") === "poor" && "poor current health"].filter(Boolean).join(", ") || "current habits", basis: "Risk model", dataIds: ["icmr_diabetes", "icmr_hypertension"] });
  if (workMode !== "retired") odds.push({ id: "career_plateau", outcome: workMode === "seeking" ? "Still out of work a year from now" : workMode === "student" ? "Struggles to land a good first job" : "Career stays flat for 3 years", noChange: likelihood(100 - scores.career), roadmap: likelihood(clamp(70 - scores.career, 0, 100)), driver: areas.career.factors.slice(0, 2).map((f) => f.label.toLowerCase()).join(", ") || "current trajectory", basis: "Risk model", dataIds: ["wef_fastest_growing", "wef_ai_transform"] });
  odds.push({ id: "burnout", outcome: "Burnout or a long low-energy spell within 2 years", noChange: likelihood(clamp(100 - scores.mind + (flags.includes("burnout_risk") ? 10 : 0), 0, 100)), roadmap: likelihood(clamp(75 - scores.mind, 0, 100)), driver: `Wellbeing ${num(a, "W01") ?? "?"}/10`, basis: "Risk model", dataIds: [] });
  odds.push({ id: "relationship", outcome: "Serious strain in your closest relationships within 3 years", noChange: likelihood(clamp(100 - scores.relationships + (flags.includes("debt_trap_risk") ? 10 : 0), 0, 100)), roadmap: likelihood(clamp(80 - scores.relationships, 0, 100)), driver: areas.relationships.factors[0]?.label ?? "current support", basis: "Risk model", dataIds: [] });

  // ── Levers ───────────────────────────────────────────────────────────────
  const levers: Lever[] = [];
  const changes = (from: SimResult, to: SimResult): string => {
    const parts: string[] = [];
    const big = (x: number, y: number) => Math.abs(x - y) >= 0.05;
    if (big(from.pDebtTrap3y, to.pDebtTrap3y)) parts.push(`debt-trap risk goes from ${pctRange(from.pDebtTrap3y)} to ${pctRange(to.pDebtTrap3y)}`);
    if (big(from.pIncomeDouble5y, to.pIncomeDouble5y)) parts.push(`the chance of doubling your income in 5 years goes from ${pctRange(from.pIncomeDouble5y)} to ${pctRange(to.pIncomeDouble5y)}`);
    if (big(from.pEmergencyFund3y, to.pEmergencyFund3y)) parts.push(`the chance of a 6-month emergency fund in 3 years goes from ${pctRange(from.pEmergencyFund3y)} to ${pctRange(to.pEmergencyFund3y)}`);
    if (from.pDebtFree5y !== null && to.pDebtFree5y !== null && big(from.pDebtFree5y, to.pDebtFree5y)) parts.push(`the chance of being debt-free in 5 years goes from ${pctRange(from.pDebtFree5y)} to ${pctRange(to.pDebtFree5y)}`);
    const nw0 = from.netWorthMedian[10], nw1 = to.netWorthMedian[10];
    if (Math.abs(nw1 - nw0) > Math.max(50000, Math.abs(nw0) * 0.1)) parts.push(`median net worth in 10 years goes from ${inr(nw0)} to ${inr(nw1)}`);
    if (!parts.length) return "A smaller effect on your numbers than the other changes.";
    const s = parts.slice(0, 2).join("; ");
    return s.charAt(0).toUpperCase() + s.slice(1) + ".";
  };
  if (noChange && leverCareer) levers.push({ id: "career", area: "career", title: workMode === "self" ? "Grow the business so it earns more without more of your hours" : "Upskill and make one well-prepared career move", effect: changes(noChange, leverCareer) });
  if (noChange && leverMoney) levers.push({ id: "money", area: "finance", title: "Cut spending 8% and prepay the costliest loan first", effect: changes(noChange, leverMoney) });
  if (noChange && leverNoNewLoan) levers.push({ id: "no_new_loan", area: "finance", title: `Don't take the ${inr(money.upcomingDebt)} new loan as planned — delay, shrink or share it`, effect: changes(noChange, leverNoNewLoan) });
  for (let i = levers.length - 1; i >= 0; i--) if (levers[i].effect.startsWith("A smaller effect") && levers.length > 1) levers.splice(i, 1);
  if (smokesDaily) levers.push({ id: "smoking", area: "health", title: "Quit tobacco with medical support", effect: "The single biggest change to your health forecast." });
  if (flags.includes("untreated_condition")) levers.push({ id: "treat", area: "health", title: `Get your ${condition} looked after by a specialist`, effect: "Treatment is what changes the long-term course of most chronic conditions." });
  if (flags.includes("no_health_insurance")) levers.push({ id: "insurance", area: "finance", title: "Get health insurance", effect: "One hospital stay without cover can wipe out years of savings." });

  // ── Facts by chapter (everything Gemini may quote) ───────────────────────
  const facts = CHAPTERS.map((c) => ({ chapter: c.name, lines: [] as string[] }));
  // filled by the prompt builder from raw answers; kept here for the basic report
  const firstName = str(a, "A01").trim().slice(0, 40);
  const state = str(a, "A04S");
  const city = str(a, "A04C").trim();
  const context: string[] = [];
  if (["partly", "fully"].includes(str(a, "A07"))) context.push(`Supports ${labelOf(a, "A08") || "some"} people financially (${labelOf(a, "A07").toLowerCase()})${num(a, "M07") ? `, about ${inr(num(a, "M07")!)} a month` : ""}.`);
  if (str(a, "A09") && str(a, "A09") !== "no") context.push(`Caring for: ${labelOf(a, "A09").toLowerCase()}.`);
  if (str(a, "R03") === "yes") context.push(`Has children; family responsibilities hold back own goals: ${labelOf(a, "R10").toLowerCase() || "not said"}.`);
  if (str(a, "C13")) context.push(`Works ${labelOf(a, "C13")} hours a week; work exhaustion: ${labelOf(a, "C14").toLowerCase()}.`);
  if (condition) context.push(`Lives with ${condition}; impact on daily life ${labelOf(a, "H17") || "not said"}; under a doctor's care: ${labelOf(a, "H18").toLowerCase() || "not said"}.`);
  const changesLife = list(a, "A10").filter((x) => x !== "none");
  if (changesLife.length) context.push(`Big changes in the last 12 months: ${labelOf(a, "A10").toLowerCase()}.`);
  if (str(a, "F07")) context.push(`Can put ${labelOf(a, "F07").toLowerCase()} a week into changing things; willingness to change ${labelOf(a, "F08") || "?"}.`);
  if (list(a, "F09").length) context.push(`Won't compromise on: ${labelOf(a, "F09").toLowerCase()}.`);

  const dataIds = Array.from(new Set([...odds.flatMap((o) => o.dataIds), "imf_cpi_2026", "imf_gdp_2026", "pay_avg_2026", payBaseId, "plfs_urban_ur", "rbi_household_debt", "rbi_nonhousing_share", "hh_savings_gdp", "icmr_diabetes", "icmr_prediabetes", "icmr_hypertension", "nfhs_insurance", "wef_fastest_growing", "wef_declining", "wef_ai_transform", ...(smokesDaily && /spondyl/i.test(condition) ? ["smoking_as"] : [])]));

  const assumptions = noChange && roadmap
    ? [
        "4,000 simulated futures per scenario, month by month for 10 years.",
        workMode === "retired" ? `Retirement income rises about ${pct(noChange.payGrowthMean)} a year.` : `Income grows about ${pct(noChange.payGrowthMean)} a year with no change (industry average ${payBase}%, adjusted for your career answers) and about ${pct(roadmap.payGrowthMean)} on the roadmap, plus a ${dp("asm_switch_jump").value}% jump from a well-prepared move in 60% of roadmap futures.`,
        `Prices rise with IMF inflation forecasts (${dp("imf_cpi_2026").value}% then ${dp("imf_cpi_2027").value}%).`,
        workMode === "retired" ? "No job-loss risk is modelled in retirement." : `Chance of ${workMode === "self" ? "a lean spell (income halves)" : "losing your job"} each year: about ${pct(noChange.jobLossAnnual)}, based on the urban unemployment rate of ${dp("plfs_urban_ur").value}% adjusted for your answers, lasting ${dp("asm_job_gap").value} months.`,
        workMode === "self" ? "Your monthly income also swings up and down, based on how predictable you said it is." : "",
        money.upcomingDebt > 0 && ["home", "vehicle"].includes(str(a, "M20P")) ? `The ${str(a, "M20P")} you plan to buy counts toward net worth: homes rising ${dp("asm_home_growth").value}% a year, vehicles losing ${dp("asm_vehicle_depreciation").value}% a year.` : "",
        `Existing loans at ${money.loanRate ? `about ${money.loanRate}% (your answer)` : `about ${dp("asm_loan_rate").value}%`}; new loans at ${dp("asm_new_loan_rate").value}% (home loans over 20 years, vehicle and personal loans over 5); shortfalls covered by borrowing at ${dp("asm_borrow_rate").value}%.`,
        `Unplanned medical costs of ${inr(dp("asm_medical_cost").value)} happen at random, more often with a long-term condition or poor health.`,
      ].filter(Boolean)
    : ["Roomee's money simulation needs a monthly income and essential spending. Without them, your money outlook is based on your answers and public data only."];

  const genderLabel = labelOf(a, "A03");
  return {
    version: 3,
    generatedAt: new Date().toISOString(),
    person: {
      firstName,
      age,
      gender: genderLabel,
      city,
      state,
      education: labelOf(a, "A05"),
      workStatus: labelOf(a, "C01"),
      workMode,
      industry: labelOf(a, "C02"),
      jobTitle: str(a, "C02T").trim(),
      level: labelOf(a, "C04"),
      cohort: `${!genderLabel || genderLabel === "Prefer not to say" ? "People" : genderLabel === "Non-binary" ? "Non-binary people" : genderLabel + "s"} aged ${age < 25 ? "18–24" : age < 35 ? "25–34" : age < 45 ? "35–44" : age < 60 ? "45–59" : "60+"} in ${state || "India"}${str(a, "C02") ? `, ${labelOf(a, "C02").toLowerCase()}` : ""}`,
      relationship: labelOf(a, "R01"),
      children: labelOf(a, "R03"),
      condition,
      conditionUnderCare: labelOf(a, "H18"),
      smoking: labelOf(a, "H11"),
      fiveYears: str(a, "F03T").slice(0, 600),
      fiveYearPicks: labelOf(a, "F03"),
      goal12m: labelOf(a, "F02"),
      improveFirst: list(a, "F01").map((x) => AREA_LABEL[x as AreaId] ?? x),
      values: labelOf(a, "P12"),
      tone: (["direct", "supportive", "analytical", "mix"].includes(str(a, "F12")) ? str(a, "F12") : "direct") as Analysis["person"]["tone"],
      anythingElse: str(a, "F13").slice(0, 800),
    },
    facts,
    context,
    money: { ...money, emiShareNowText: pct(money.emiShareNow), emiShareNextText: pct(money.emiShareNext) },
    scores,
    areas,
    bands,
    overall,
    strongest,
    priority,
    trajectory: { primary, secondary, summary },
    flags,
    simAvailable,
    sims: noChange && roadmap ? { noChange, roadmap } : null,
    odds,
    levers,
    payBaseId,
    dataIds,
    assumptions,
    badges: CHAPTERS.map((c) => c.badge),
  };
}

export function dataPointsFor(ids: string[]): DataPoint[] {
  return ids.map((id) => dp(id));
}

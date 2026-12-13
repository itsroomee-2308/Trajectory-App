/**
 * Builds the full, deterministic analysis for one person: scores, trajectory,
 * simulations, risk bands, levers and the data points that back them.
 * The LLM only turns this into words; it never changes a number.
 */
import { ALL_QUESTIONS, AREAS, type Answers } from "../questions";
import { INDUSTRY_PAY_ID, dp, type DataPoint } from "../data/library";
import { AREA_LABEL, answerNum, answerStr, band, hasCondition, moneyFacts, scoreAreas, type AreaId, type Band, type Money, type Scores } from "./score";
import { simulate, type SimResult } from "./simulate";
import { clamp, hashString, inr, mean, pct, pctRange, round } from "./util";

export type Likelihood = "Low" | "Moderate" | "High" | "Very high";

export type OddsRow = {
  id: string;
  outcome: string;
  noChange: string; // shown text (range or band)
  roadmap?: string;
  driver: string;
  basis: "Simulation" | "Risk model";
  dataIds: string[];
};

export type Lever = { id: string; title: string; effect: string; area: AreaId };

export type Analysis = {
  version: 1;
  generatedAt: string;
  person: {
    firstName: string;
    age: number;
    gender: string;
    city: string;
    education: string;
    profession: string;
    status: string;
    industry: string;
    cohort: string;
    relationship: string;
    relationshipYears: number | null;
    condition: string;
    conditionTreated: string;
    smoking: string;
    fiveYears: string;
    improveFirst: string;
    stuck: string[];
    anythingElse: string;
  };
  facts: string[]; // plain-language statements taken straight from the answers
  money: Money & { emiShareNowText: string; emiShareNextText: string };
  scores: Scores;
  bands: Record<AreaId, Band>;
  overall: number;
  trajectory: { primary: string; secondary: string[]; summary: string };
  flags: string[];
  sims: { noChange: SimResult; roadmap: SimResult };
  odds: OddsRow[];
  levers: Lever[];
  payBaseId: string;
  dataIds: string[]; // data points relevant to this person (for the LLM and the sources list)
  assumptions: string[];
};

const label = (id: string, v: unknown) => {
  const q = ALL_QUESTIONS.find((x) => x.id === id);
  if (q && (q.kind === "select" || q.kind === "multi")) return q.options.find((o) => o.value === v)?.label ?? String(v ?? "");
  return String(v ?? "");
};

const likelihood = (risk: number): Likelihood => (risk >= 70 ? "Very high" : risk >= 50 ? "High" : risk >= 30 ? "Moderate" : "Low");

export function analyze(a: Answers): Analysis {
  const age = clamp(answerNum(a, "age", 30), 18, 90);
  const industry = answerStr(a, "industry");
  const payBaseId = INDUSTRY_PAY_ID[industry] ?? "pay_avg_2026";
  const payBase = dp(payBaseId).value;

  const money = moneyFacts(a, dp("asm_new_loan_rate").value, dp("asm_new_loan_years").value);
  const scores = scoreAreas(a, money);
  const bands = Object.fromEntries(Object.entries(scores).map(([k, v]) => [k, band(v)])) as Record<AreaId, Band>;
  const overall = round(mean(Object.values(scores)));
  const condition = hasCondition(a) ? answerStr(a, "condition").trim() : "";
  const smoking = answerStr(a, "smoking");
  const smokesDaily = smoking === "daily";

  const seed = hashString(JSON.stringify(a));
  const simIn = { money, payBase, careerScore: scores.career, healthScore: scores.health, hasCondition: !!condition, smokesDaily, seed };
  const noChange = simulate(simIn, "noChange");
  const roadmap = simulate(simIn, "roadmap");
  const leverCareer = simulate(simIn, "leverCareer", 2000);
  const leverMoney = simulate(simIn, "leverMoney", 2000);
  const leverNoNewLoan = money.upcomingDebt > 0 ? simulate(simIn, "leverNoNewLoan", 2000) : null;

  // ── Flags & trajectory ──────────────────────────────────────────────────
  const flags: string[] = [];
  const emiRisk = dp("asm_emi_risk").value / 100;
  if (money.emiShareNext >= emiRisk || noChange.pDebtTrap3y >= 0.2 || money.monthlySurplusNext < 0) flags.push("debt_trap_risk");
  if (money.savingsMonths < 1) flags.push("no_buffer");
  if (scores.health < 40 || (condition && smokesDaily)) flags.push("health_decline");
  if (smokesDaily && condition) flags.push("smoking_with_condition");
  if (condition && answerStr(a, "conditionTreated") === "no") flags.push("untreated_condition");
  if (answerNum(a, "wellbeing", 5) <= 3) flags.push("low_wellbeing");
  if (scores.career < 40) flags.push("career_plateau");
  if (scores.purpose < 35) flags.push("purpose_drift");
  if (opt(a, "workHours") === "60+" || (scores.mind < 40 && answerNum(a, "workStress", 3) >= 4)) flags.push("burnout_risk");
  if (scores.relationships < 45) flags.push("relationship_strain");

  const reds = (Object.keys(bands) as AreaId[]).filter((k) => bands[k] === "red");
  let primary: string;
  if (reds.length >= 4 && (bands.finance === "red" || bands.health === "red")) primary = "At Risk";
  else if (overall >= 72 && scores.career >= 65) primary = "Upward Growth";
  else if (overall >= 62) primary = "Steady & Comfortable";
  else if (scores.career >= 55 && opt(a, "learningHours") !== "0" && answerStr(a, "planSwitch") === "yes") primary = "Transformation";
  else if (scores.career < 45 && scores.purpose < 50) primary = "Stagnation";
  else primary = "Instability";

  const secondary: string[] = [];
  if (flags.includes("debt_trap_risk")) secondary.push("Debt trap risk");
  if (flags.includes("health_decline")) secondary.push("Health decline");
  if (flags.includes("burnout_risk")) secondary.push("Burnout risk");
  if (flags.includes("purpose_drift") && primary !== "Stagnation") secondary.push("Loss of purpose");
  if (flags.includes("relationship_strain")) secondary.push("Relationship strain");

  const weakest = (Object.keys(scores) as AreaId[]).sort((x, y) => scores[x] - scores[y]).slice(0, 2);
  const strongest = (Object.keys(scores) as AreaId[]).sort((x, y) => scores[y] - scores[x])[0];
  const summary = `${primary}${secondary.length ? `, with ${secondary.slice(0, 2).join(" and ").toLowerCase()}` : ""}. Weakest areas: ${weakest
    .map((k) => AREA_LABEL[k].toLowerCase())
    .join(" and ")}. Strongest: ${AREA_LABEL[strongest].toLowerCase()}.`;

  // ── Odds table ──────────────────────────────────────────────────────────
  const odds: OddsRow[] = [];
  const hasLoans = money.debt > 0 || money.upcomingDebt > 0;
  odds.push({
    id: "debt_trap",
    outcome: `Needs more than ${inr(noChange.debtTrapThreshold)} of emergency borrowing within 3 years`,
    noChange: pctRange(noChange.pDebtTrap3y),
    roadmap: pctRange(roadmap.pDebtTrap3y),
    driver: hasLoans ? `EMIs at ${pct(money.emiShareNext)} of take-home pay` : `Monthly surplus of ${inr(money.monthlySurplusNext)}`,
    basis: "Simulation",
    dataIds: ["imf_cpi_2026", payBaseId, "plfs_urban_ur", "asm_job_gap", "asm_medical_cost"],
  });
  odds.push({
    id: "emergency_fund",
    outcome: "Has 6 months of expenses saved in 3 years",
    noChange: pctRange(noChange.pEmergencyFund3y),
    roadmap: pctRange(roadmap.pEmergencyFund3y),
    driver: money.savingsMonths < 1 ? "No savings buffer today" : `${money.savingsMonths.toFixed(1)} months of buffer today`,
    basis: "Simulation",
    dataIds: ["imf_cpi_2026", "asm_savings_return"],
  });
  odds.push({
    id: "income_double",
    outcome: "Take-home pay doubles within 5 years",
    noChange: pctRange(noChange.pIncomeDouble5y),
    roadmap: pctRange(roadmap.pIncomeDouble5y),
    driver: `Pay growth around ${pct(noChange.payGrowthMean)} a year vs ${dp(payBaseId).value}% industry average`,
    basis: "Simulation",
    dataIds: [payBaseId, "pay_avg_2026", "asm_switch_jump"],
  });
  if (noChange.pDebtFree5y !== null && roadmap.pDebtFree5y !== null) {
    odds.push({
      id: "debt_free",
      outcome: "Completely debt-free within 5 years",
      noChange: pctRange(noChange.pDebtFree5y),
      roadmap: pctRange(roadmap.pDebtFree5y),
      driver: `${inr(money.debt + money.upcomingDebt)} of loans, today and upcoming`,
      basis: "Simulation",
      dataIds: ["asm_loan_rate", "asm_new_loan_rate"],
    });
  }
  const healthRisk = clamp(100 - scores.health + (age >= 40 ? 10 : 0) + (smokesDaily ? 10 : 0) + (flags.includes("untreated_condition") ? 10 : 0), 0, 100);
  odds.push({
    id: "health_decline",
    outcome: "Noticeable decline in physical health within 5 years",
    noChange: likelihood(healthRisk),
    roadmap: likelihood(clamp(healthRisk - 30 - (smokesDaily ? 10 : 0) - (opt(a, "exercise") === "0" ? 10 : 0), 0, 100)),
    driver: [smokesDaily && "daily smoking", opt(a, "exercise") === "0" && "no exercise", condition && `${condition}`, opt(a, "physicalHealth") === "poor" && "poor current health"]
      .filter(Boolean)
      .join(", ") || "current habits",
    basis: "Risk model",
    dataIds: ["icmr_diabetes", "icmr_hypertension", ...(smokesDaily && /spondyl/i.test(condition) ? ["smoking_as"] : [])],
  });
  const careerRisk = clamp(100 - scores.career, 0, 100);
  odds.push({
    id: "career_plateau",
    outcome: "Career stays flat (no promotion or real raise) for 3 years",
    noChange: likelihood(careerRisk),
    roadmap: likelihood(clamp(careerRisk - 30, 0, 100)),
    driver: [opt(a, "learningHours") === "0" && "no new skills", answerNum(a, "growing", 3) <= 2 && "not growing", answerNum(a, "jobSatisfaction", 3) <= 2 && "low job satisfaction"]
      .filter(Boolean)
      .join(", ") || "current trajectory",
    basis: "Risk model",
    dataIds: ["wef_fastest_growing", "wef_ai_transform", payBaseId],
  });
  odds.push({
    id: "burnout",
    outcome: "Burnout or a long low-motivation spell within 2 years",
    noChange: likelihood(clamp(100 - scores.mind + (flags.includes("burnout_risk") ? 10 : 0), 0, 100)),
    roadmap: likelihood(clamp(100 - scores.mind - 25, 0, 100)),
    driver: `Wellbeing ${answerNum(a, "wellbeing", 5)}/10`,
    basis: "Risk model",
    dataIds: [],
  });
  odds.push({
    id: "relationship",
    outcome: "Serious strain in your closest relationship within 3 years",
    noChange: likelihood(clamp(100 - scores.relationships + (flags.includes("debt_trap_risk") ? 10 : 0), 0, 100)),
    roadmap: likelihood(clamp(100 - scores.relationships - 20, 0, 100)),
    driver: answerNum(a, "qualityTime", 3) <= 2 ? "Not enough quality time" : "Current support and satisfaction",
    basis: "Risk model",
    dataIds: [],
  });

  // ── Levers: what moves the odds most ────────────────────────────────────
  const levers: Lever[] = [];
  const changes = (from: SimResult, to: SimResult): string => {
    const parts: string[] = [];
    const big = (x: number, y: number) => Math.abs(x - y) >= 0.05;
    if (big(from.pDebtTrap3y, to.pDebtTrap3y)) parts.push(`debt-trap risk goes from ${pctRange(from.pDebtTrap3y)} to ${pctRange(to.pDebtTrap3y)}`);
    if (big(from.pIncomeDouble5y, to.pIncomeDouble5y)) parts.push(`the chance of doubling your pay in 5 years goes from ${pctRange(from.pIncomeDouble5y)} to ${pctRange(to.pIncomeDouble5y)}`);
    if (big(from.pEmergencyFund3y, to.pEmergencyFund3y)) parts.push(`the chance of a 6-month emergency fund in 3 years goes from ${pctRange(from.pEmergencyFund3y)} to ${pctRange(to.pEmergencyFund3y)}`);
    if (from.pDebtFree5y !== null && to.pDebtFree5y !== null && big(from.pDebtFree5y, to.pDebtFree5y)) parts.push(`the chance of being debt-free in 5 years goes from ${pctRange(from.pDebtFree5y)} to ${pctRange(to.pDebtFree5y)}`);
    const nw0 = from.netWorthMedian[10], nw1 = to.netWorthMedian[10];
    if (Math.abs(nw1 - nw0) > Math.max(50000, Math.abs(nw0) * 0.1)) parts.push(`median net worth in 10 years goes from ${inr(nw0)} to ${inr(nw1)}`);
    if (!parts.length) return "A smaller effect on your numbers than the other changes.";
    const s = parts.slice(0, 2).join("; ");
    return s.charAt(0).toUpperCase() + s.slice(1) + ".";
  };
  levers.push({ id: "career", area: "career", title: "Upskill and make one well-prepared job switch", effect: changes(noChange, leverCareer) });
  levers.push({ id: "money", area: "finance", title: "Cut spending 8% and prepay the costliest loan first", effect: changes(noChange, leverMoney) });
  if (leverNoNewLoan) {
    levers.push({
      id: "no_new_loan",
      area: "finance",
      title: `Don't take on the ${inr(money.upcomingDebt)} new loan as planned — renegotiate or share it`,
      effect: changes(noChange, leverNoNewLoan),
    });
  }
  if (smokesDaily) {
    levers.push({ id: "smoking", area: "health", title: "Quit smoking with medical support", effect: "The single biggest change to your health forecast." });
  }
  if (flags.includes("untreated_condition")) {
    levers.push({ id: "treat", area: "health", title: `Get your ${condition.charAt(0).toLowerCase() + condition.slice(1)} treated by a specialist`, effect: "Treatment is what changes the long-term course of most chronic conditions." });
  }

  // ── Facts the report may quote ──────────────────────────────────────────
  const firstName = answerStr(a, "firstName").trim().slice(0, 40);
  const facts: string[] = [
    `Age ${age}, ${label("gender", a.gender)}, lives in ${answerStr(a, "city") || "India"}.`,
    `${label("education", a.education)}; works as ${answerStr(a, "profession") || "—"} (${label("status", a.status)}, ${label("industry", a.industry)}), ${answerNum(a, "experience")} years of experience.`,
    `Job satisfaction ${answerNum(a, "jobSatisfaction", 3)}/5; professional growth ${answerNum(a, "growing", 3)}/5; learning last month: ${label("learningHours", a.learningHours)}; plans to switch: ${label("planSwitch", a.planSwitch)}; works ${label("workHours", a.workHours)} hours a week; work stress ${answerNum(a, "workStress", 3)}/5.`,
    `Takes home ${inr(money.income)} a month; essential spending ${inr(money.expenses)}; savings ${inr(money.savings)}; loans ${inr(money.debt)} with EMIs of ${inr(money.emi)} a month; expects ${inr(money.upcomingDebt)} of new loans in 12 months.`,
    `Feels financially secure: ${answerNum(a, "financialSecurity", 3)}/5; planning for the future: ${label("financialPlanning", a.financialPlanning)}. Supports family: ${label("dependents", a.dependents)}.`,
    `Relationship: ${label("relationship", a.relationship)}${answerNum(a, "relationshipYears", 0) > 0 ? ` for ${answerNum(a, "relationshipYears")} years` : ""}; feels supported ${answerNum(a, "supported", 3)}/5; quality time ${answerNum(a, "qualityTime", 3)}/5; satisfaction ${answerNum(a, "relSatisfaction", 3)}/5; people to call in a crisis: ${label("crisisContacts", a.crisisContacts)}.`,
    `Mental wellbeing ${answerNum(a, "wellbeing", 5)}/10; motivated ${answerNum(a, "motivated", 3)}/5; feels anxious or overwhelmed: ${label("anxious", a.anxious)}; mind practice: ${label("wellnessPractice", a.wellnessPractice)}; sleep: ${label("sleep", a.sleep)}.`,
    `Exercise: ${label("exercise", a.exercise)} a week; healthy diet ${answerNum(a, "diet", 3)}/5; smoking: ${smoking ? label("smoking", smoking) : "not answered"}; alcohol: ${a.alcohol ? label("alcohol", a.alcohol) : "not answered"}; physical health: ${label("physicalHealth", a.physicalHealth)}${condition ? `; condition: ${condition} (treated by a doctor: ${label("conditionTreated", a.conditionTreated)})` : "; no long-term condition"}.`,
    `Sense of purpose ${answerNum(a, "purposeSense", 3)}/5; reflection or spiritual practice: ${label("reflective", a.reflective)}; living up to potential ${answerNum(a, "potential", 3)}/5; working toward a long-term goal: ${label("goalsActive", a.goalsActive)}.`,
  ];

  const stuck = Array.isArray(a.stuck) ? (a.stuck as string[]).map((v) => AREAS.find((o) => o.value === v)?.label ?? v) : [];

  const dataIds = Array.from(
    new Set([
      ...odds.flatMap((o) => o.dataIds),
      "imf_cpi_2026",
      "imf_gdp_2026",
      "pay_avg_2026",
      payBaseId,
      "plfs_urban_ur",
      "rbi_household_debt",
      "rbi_nonhousing_share",
      "hh_savings_gdp",
      "icmr_diabetes",
      "icmr_prediabetes",
      "icmr_hypertension",
      "nfhs_insurance",
      "wef_fastest_growing",
      "wef_declining",
      "wef_ai_transform",
      ...(smokesDaily && /spondyl/i.test(condition) ? ["smoking_as"] : []),
    ])
  );

  const assumptions = [
    `4,000 simulated futures per scenario, month by month for 10 years.`,
    `Pay grows about ${pct(noChange.payGrowthMean)} a year with no change (industry average ${dp(payBaseId).value}%, adjusted for your career answers) and about ${pct(roadmap.payGrowthMean)} on the roadmap, plus a ${dp("asm_switch_jump").value}% switch jump in 60% of roadmap futures.`,
    `Prices rise with IMF inflation forecasts (${dp("imf_cpi_2026").value}% then ${dp("imf_cpi_2027").value}%).`,
    `Chance of losing your job each year: about ${pct(noChange.jobLossAnnual)} (based on the urban unemployment rate of ${dp("plfs_urban_ur").value}%, adjusted for your career answers), with ${dp("asm_job_gap").value} months without pay.`,
    `Existing loans at about ${dp("asm_loan_rate").value}% interest; new loans at ${dp("asm_new_loan_rate").value}% over ${dp("asm_new_loan_years").value} years; shortfalls covered by borrowing at ${dp("asm_borrow_rate").value}%.`,
    `Unplanned medical costs of ${inr(dp("asm_medical_cost").value)} happen at random, more often with a chronic condition or poor health.`,
  ];

  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    person: {
      firstName,
      age,
      gender: label("gender", a.gender),
      city: answerStr(a, "city"),
      education: label("education", a.education),
      profession: answerStr(a, "profession"),
      status: label("status", a.status),
      industry: label("industry", a.industry),
      cohort: `${label("gender", a.gender).toLowerCase() === "prefer not to say" ? "Adults" : label("gender", a.gender) + "s"} aged ${age < 25 ? "18–24" : age < 35 ? "25–34" : age < 45 ? "35–44" : age < 60 ? "45–59" : "60+"}, urban India, ${label("education", a.education).toLowerCase()}, ${label("industry", a.industry).toLowerCase()}`,
      relationship: label("relationship", a.relationship),
      relationshipYears: answerNum(a, "relationshipYears", 0) || null,
      condition,
      conditionTreated: label("conditionTreated", a.conditionTreated),
      smoking: smoking ? label("smoking", smoking) : "",
      fiveYears: answerStr(a, "fiveYears").slice(0, 600),
      improveFirst: AREAS.find((o) => o.value === a.improveFirst)?.label ?? "",
      stuck,
      anythingElse: answerStr(a, "anythingElse").slice(0, 800),
    },
    facts,
    money: { ...money, emiShareNowText: pct(money.emiShareNow), emiShareNextText: pct(money.emiShareNext) },
    scores,
    bands,
    overall,
    trajectory: { primary, secondary, summary },
    flags,
    sims: { noChange, roadmap },
    odds,
    levers,
    payBaseId,
    dataIds,
    assumptions,
  };

  function opt(ans: Answers, id: string) {
    return String(ans[id] ?? "");
  }
}

export function dataPointsFor(ids: string[]): DataPoint[] {
  return ids.map((id) => dp(id));
}

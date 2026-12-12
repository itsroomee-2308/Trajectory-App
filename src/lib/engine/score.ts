import { ALL_QUESTIONS, type Answers } from "../questions";
import { clamp, mean, round } from "./util";

export type AreaId = "career" | "finance" | "health" | "mind" | "relationships" | "purpose";
export const AREA_LABEL: Record<AreaId, string> = {
  career: "Career",
  finance: "Money",
  health: "Health",
  mind: "Mind",
  relationships: "Relationships",
  purpose: "Purpose",
};
export type Band = "green" | "amber" | "red";
export const band = (s: number): Band => (s >= 70 ? "green" : s >= 45 ? "amber" : "red");

const num = (a: Answers, id: string, fallback = 0): number => {
  const v = a[id];
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : fallback;
};
const str = (a: Answers, id: string): string => (typeof a[id] === "string" ? (a[id] as string) : "");

/** 1–5 agreement scale → 0–100 (reverse flips it). Missing → neutral 50. */
const scale5 = (a: Answers, id: string, reverse = false): number => {
  const v = num(a, id, NaN);
  if (!Number.isFinite(v)) return 50;
  const s = ((clamp(v, 1, 5) - 1) / 4) * 100;
  return reverse ? 100 - s : s;
};

/** Select answer → its option score. Missing/unscored → neutral 50. */
const opt = (a: Answers, id: string): number => {
  const q = ALL_QUESTIONS.find((x) => x.id === id);
  if (!q || (q.kind !== "select" && q.kind !== "multi")) return 50;
  const o = q.options.find((x) => x.value === a[id]);
  return o?.score ?? 50;
};

export type Money = {
  income: number;
  expenses: number;
  savings: number;
  debt: number;
  emi: number;
  upcomingDebt: number;
  upcomingEmi: number;
  emiShareNow: number; // EMIs / income today
  emiShareNext: number; // after upcoming loans
  monthlySurplusNow: number;
  monthlySurplusNext: number;
  savingsMonths: number;
};

export function moneyFacts(a: Answers, newLoanRate: number, newLoanYears: number): Money {
  const income = Math.max(0, num(a, "income"));
  const expenses = Math.max(0, num(a, "expenses"));
  const savings = Math.max(0, num(a, "savings"));
  const debt = Math.max(0, num(a, "debt"));
  const emi = Math.max(0, num(a, "emi"));
  const upcomingDebt = Math.max(0, num(a, "upcomingDebt"));
  const r = newLoanRate / 100 / 12;
  const n = newLoanYears * 12;
  const upcomingEmi = upcomingDebt > 0 ? (upcomingDebt * r * (1 + r) ** n) / ((1 + r) ** n - 1) : 0;
  const share = (x: number) => (income > 0 ? x / income : x > 0 ? 9.99 : 0);
  return {
    income,
    expenses,
    savings,
    debt,
    emi,
    upcomingDebt,
    upcomingEmi,
    emiShareNow: share(emi),
    emiShareNext: share(emi + upcomingEmi),
    monthlySurplusNow: income - expenses - emi,
    monthlySurplusNext: income - expenses - emi - upcomingEmi,
    savingsMonths: expenses > 0 ? savings / expenses : savings > 0 ? 12 : 0,
  };
}

export type Scores = Record<AreaId, number>;

export function scoreAreas(a: Answers, m: Money): Scores {
  // Career
  let career = mean([scale5(a, "jobSatisfaction"), scale5(a, "growing"), opt(a, "learningHours"), scale5(a, "workStress", true), opt(a, "workHours")]);
  if (str(a, "status") === "unemployed") career = Math.min(career, 30);

  // Money
  const emiScore = clamp(100 - (m.emiShareNext / 0.6) * 100, 0, 100);
  const bufferScore = clamp((m.savingsMonths / 6) * 80 + (m.savingsMonths > 6 ? 20 : 0), 0, 100);
  const surplusScore = m.income > 0 ? clamp(50 + (m.monthlySurplusNext / m.income) * 200, 0, 100) : 0;
  const finance = mean([emiScore, bufferScore, surplusScore, scale5(a, "financialSecurity"), opt(a, "financialPlanning")]);

  // Health
  let health = mean([opt(a, "physicalHealth"), opt(a, "exercise"), scale5(a, "diet"), opt(a, "smoking"), opt(a, "alcohol"), opt(a, "sleep")]);
  if (hasCondition(a)) health -= str(a, "conditionTreated") === "yes" ? 5 : 15;

  // Mind
  const wb = num(a, "wellbeing", NaN);
  const wellbeing = Number.isFinite(wb) ? ((clamp(wb, 1, 10) - 1) / 9) * 100 : 50;
  const mind = mean([wellbeing, wellbeing, scale5(a, "motivated"), opt(a, "anxious"), opt(a, "wellnessPractice"), opt(a, "sleep")]);

  // Relationships
  const relationships = mean([scale5(a, "supported"), scale5(a, "qualityTime"), scale5(a, "relSatisfaction"), opt(a, "crisisContacts")]);

  // Purpose
  const purpose = mean([scale5(a, "purposeSense"), opt(a, "reflective"), scale5(a, "potential"), opt(a, "goalsActive")]);

  const fix = (v: number) => round(clamp(v, 0, 100));
  return {
    career: fix(career),
    finance: fix(finance),
    health: fix(health),
    mind: fix(mind),
    relationships: fix(relationships),
    purpose: fix(purpose),
  };
}

export function hasCondition(a: Answers): boolean {
  const c = str(a, "condition").trim().toLowerCase();
  return c.length > 1 && !["none", "no", "nil", "na", "n/a", "nothing", "-"].includes(c);
}

export const answerNum = num;
export const answerStr = str;

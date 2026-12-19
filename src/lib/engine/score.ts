import { QUESTION_BY_ID, SKIP, isEmployed, isJobSeeking, isRetired, isSelfEmployed, isStudent, type Answers, type AreaId } from "../questions";
import { clamp, inr, round } from "./util";

export type { AreaId };
export const AREA_LABEL: Record<AreaId, string> = { career: "Career", finance: "Money", health: "Health", mind: "Mind", relationships: "Relationships", purpose: "Purpose" };
export const AREA_ORDER: AreaId[] = ["career", "finance", "health", "mind", "relationships", "purpose"];
export type Band = "green" | "amber" | "red";
export const band = (s: number): Band => (s >= 70 ? "green" : s >= 45 ? "amber" : "red");

// ── Reading answers ─────────────────────────────────────────────────────────
const present = (x: unknown) => x !== undefined && x !== "" && x !== SKIP && !(Array.isArray(x) && x.length === 0);

export const num = (a: Answers, id: string): number | null => {
  const x = a[id];
  if (!present(x)) return null;
  const n = typeof x === "number" ? x : Number(x);
  return Number.isFinite(n) ? n : null;
};
export const str = (a: Answers, id: string): string => (typeof a[id] === "string" && a[id] !== SKIP ? (a[id] as string) : "");
export const list = (a: Answers, id: string): string[] => (Array.isArray(a[id]) ? (a[id] as string[]) : []);

/** Score of one answer (0–100), or null when unanswered, skipped, "not sure" or unscored. */
export function scoreOf(a: Answers, id: string): number | null {
  const q = QUESTION_BY_ID[id];
  const x = a[id];
  if (!q || !present(x)) return null;
  if (q.kind === "scale") {
    const n = num(a, id);
    if (n === null) return null;
    const s = ((clamp(n, 1, q.steps) - 1) / (q.steps - 1)) * 100;
    return q.reverse ? 100 - s : s;
  }
  if (q.kind === "single") return q.options.find((o) => o.value === x)?.score ?? null;
  return null;
}

export function labelOf(a: Answers, id: string): string {
  const q = QUESTION_BY_ID[id];
  const x = a[id];
  if (!q || !present(x)) return "";
  if (q.kind === "single") return q.options.find((o) => o.value === x)?.label ?? String(x);
  if (q.kind === "multi") return (x as string[]).map((v) => q.options.find((o) => o.value === v)?.label ?? v).join(", ");
  if (q.kind === "scale") return `${x}/${q.steps}`;
  return String(x);
}

// ── Money facts ─────────────────────────────────────────────────────────────
export type Money = {
  known: boolean; // income and essentials both given
  income: number;
  essentials: number;
  discretionary: number;
  expenses: number; // essentials + discretionary
  savings: number;
  investments: number; // midpoint of the chosen range
  debt: number;
  emi: number;
  loanRate: number | null; // % on the costliest loan, if given
  upcomingDebt: number;
  upcomingEmi: number;
  emiShareNow: number;
  emiShareNext: number;
  monthlySurplusNow: number;
  monthlySurplusNext: number;
  savingsMonths: number;
};

const INVEST_MID: Record<string, number> = { "0": 0, "<50k": 25000, "50k-2L": 125000, "2-5L": 350000, "5-10L": 750000, "10-25L": 1750000, "25-50L": 3750000, "50L+": 6000000 };
const RATE_MID: Record<string, number> = { "<8": 7.5, "8-12": 10, "12-18": 15, "18-24": 21, "24+": 30 };

export function moneyFacts(a: Answers, newLoanRate: number, newLoanYears: number): Money {
  const income = Math.max(0, num(a, "M01") ?? 0);
  const essentials = Math.max(0, num(a, "M05") ?? 0);
  const discretionary = Math.max(0, num(a, "M06") ?? 0);
  const expenses = essentials + discretionary;
  const savings = Math.max(0, num(a, "M09") ?? 0);
  const investments = INVEST_MID[str(a, "M10")] ?? 0;
  const hasDebt = str(a, "M14") === "yes";
  const debt = hasDebt ? Math.max(0, num(a, "M16") ?? 0) : 0;
  const emi = hasDebt ? Math.max(0, num(a, "M17") ?? 0) : 0;
  const loanRate = hasDebt ? (RATE_MID[str(a, "M18")] ?? null) : null;
  const upcomingDebt = str(a, "M20") === "yes" ? Math.max(0, num(a, "M20A") ?? 0) : 0;
  const r = newLoanRate / 100 / 12;
  // Typical tenure by purpose: home loans run ~20 years, vehicle ~5; otherwise Roomee's default.
  const years = { home: 20, vehicle: 5, personal: 5, family: 5, education: newLoanYears, business: newLoanYears }[str(a, "M20P")] ?? newLoanYears;
  const n = years * 12;
  const upcomingEmi = upcomingDebt > 0 ? (upcomingDebt * r * (1 + r) ** n) / ((1 + r) ** n - 1) : 0;
  const share = (x: number) => (income > 0 ? x / income : x > 0 ? 9.99 : 0);
  // Runway: from amounts if given, otherwise from the M21 answer.
  let savingsMonths = essentials > 0 ? savings / essentials : savings > 0 ? 12 : 0;
  if (num(a, "M09") === null || num(a, "M05") === null) {
    savingsMonths = { "<1": 0.5, "1-3": 2, "3-6": 4.5, "6-12": 9, "12+": 15 }[str(a, "M21")] ?? savingsMonths;
  }
  return {
    known: num(a, "M01") !== null && num(a, "M05") !== null,
    income,
    essentials,
    discretionary,
    expenses,
    savings,
    investments,
    debt,
    emi,
    loanRate,
    upcomingDebt,
    upcomingEmi,
    emiShareNow: share(emi),
    emiShareNext: share(emi + upcomingEmi),
    monthlySurplusNow: income - expenses - emi,
    monthlySurplusNext: income - expenses - emi - upcomingEmi,
    savingsMonths,
  };
}

// ── Area scores with contributing factors ──────────────────────────────────
export type Factor = { label: string; score: number; answer: string };
export type AreaResult = { score: number; confidence: number; factors: Factor[] };
export type Scores = Record<AreaId, number>;

type Item = { id?: string; label: string; score: number | null; weight?: number; answer?: string };

function combine(items: Item[], expected: number): AreaResult {
  const got = items.filter((i) => i.score !== null) as (Item & { score: number })[];
  const w = got.reduce((s, i) => s + (i.weight ?? 1), 0);
  const score = w ? got.reduce((s, i) => s + i.score * (i.weight ?? 1), 0) / w : 50;
  return {
    score: round(clamp(score, 0, 100)),
    confidence: Math.min(1, got.length / Math.max(1, expected)),
    factors: got.map((i) => ({ label: i.label, score: round(i.score), answer: i.answer ?? "" })).sort((x, y) => x.score - y.score),
  };
}

const item = (a: Answers, id: string, label: string, weight = 1): Item => ({ id, label, score: scoreOf(a, id), weight, answer: labelOf(a, id) });

export function scoreAreas(a: Answers, m: Money): Record<AreaId, AreaResult> {
  // Career — depends on the work situation
  const career: Item[] = [item(a, "C12", "Skills that will stay relevant")];
  if (isEmployed(a)) career.push(item(a, "C08", "How work is going", 2), item(a, "C07", "Job security"), item(a, "C10", "Recent promotion"), item(a, "C11", "Pay growth"), item(a, "C13", "Working hours"), item(a, "C14", "Work exhaustion"));
  else if (isSelfEmployed(a)) career.push(item(a, "C19", "Profitability", 2), item(a, "C20", "Income without you"), item(a, "C21", "Confidence in your work"), item(a, "C11", "Income growth"), item(a, "C13", "Working hours"), item(a, "C14", "Work exhaustion"));
  else if (isStudent(a)) career.push(item(a, "C24", "Happy with your field"), item(a, "C25", "Job confidence", 2), item(a, "C26", "Real-world experience"));
  else if (isJobSeeking(a)) career.push(item(a, "C28", "Time out of work", 2), item(a, "C29", "Job search"), item(a, "C32", "Confidence about returning"));
  else if (isRetired(a)) career.push(item(a, "C36", "Meaningful activity", 2));
  career.push({ label: "Learning new skills", score: scoreOf(a, "P06"), answer: labelOf(a, "P06") });

  // Money — ratios from real numbers first, feelings second
  const finance: Item[] = [];
  if (m.known) {
    finance.push({ label: "Money left after essentials and EMIs", score: m.income > 0 ? clamp(50 + (m.monthlySurplusNext / m.income) * 200, 0, 100) : 0, weight: 2, answer: `${inr(m.monthlySurplusNext)} a month` });
  }
  finance.push({ label: "Emergency buffer", score: clamp((m.savingsMonths / 6) * 85 + (m.savingsMonths > 6 ? 15 : 0), 0, 100), weight: 1.5, answer: `${m.savingsMonths.toFixed(1)} months` });
  if (str(a, "M14") === "yes" && m.income > 0) finance.push({ label: "EMIs vs income", score: clamp(100 - (m.emiShareNext / 0.6) * 100, 0, 100), weight: 1.5, answer: `${Math.round(m.emiShareNext * 100)}%` });
  if (str(a, "M14") === "no") finance.push({ label: "No debt", score: 100, answer: "No loans" });
  finance.push(item(a, "M19", "Keeping up with repayments", 1.5), item(a, "M10", "Investments"), item(a, "M22", "Health insurance"), item(a, "M24", "Long-term saving"), item(a, "M25", "How secure you feel"), item(a, "M03", "Predictable income"), item(a, "C18", "Predictable income"));
  if (isJobSeeking(a)) finance.push(item(a, "C31", "Independence from others' money"));
  if (isRetired(a)) finance.push(item(a, "C34", "Regular retirement income", 1.5), item(a, "C35", "Enough for retirement", 1.5), item(a, "C33", "Planned retirement"));

  // Health
  const health: Item[] = [item(a, "H01", "Self-rated health", 1.5), item(a, "H02", "Daily energy"), item(a, "H03", "Pain and fatigue"), item(a, "H06", "Exercise", 1.5), item(a, "H07", "Diet"), item(a, "H08", "Sleep"), item(a, "H09", "Waking rested"), item(a, "H11", "Tobacco", 1.5), item(a, "H12", "Alcohol"), item(a, "H05", "Check-ups")];
  if (str(a, "H14") === "yes") health.push(item(a, "H17", "Impact of your condition"), item(a, "H18", "Condition under care", 1.5));

  // Mind (W01 counts double — it's the most direct measure)
  const wb = num(a, "W01");
  const mind: Item[] = [
    { label: "Overall wellbeing", score: wb === null ? null : ((clamp(wb, 1, 10) - 1) / 9) * 100, weight: 2, answer: wb === null ? "" : `${wb}/10` },
    item(a, "W02", "Feeling overwhelmed"),
    item(a, "W04", "Feeling low"),
    item(a, "W05", "Motivation"),
    item(a, "W07", "Bouncing back"),
    item(a, "W11", "Feeling behind"),
    item(a, "W13", "Recharging"),
    item(a, "W14", "Impact on daily life"),
  ];

  // Relationships
  const rel: Item[] = [item(a, "R11", "Family support"), item(a, "R12", "Time with people you love", 1.5), item(a, "R13", "People to rely on", 1.5), item(a, "R14", "Friends to confide in"), item(a, "R16", "Loneliness", 1.5), item(a, "R17", "Unresolved issues")];
  if (["dating", "relationship", "married"].includes(str(a, "R01"))) rel.push(item(a, "R05", "Partner support"), item(a, "R07", "Alignment with partner"), item(a, "R08", "Relationship happiness", 1.5));

  // Purpose
  const purpose: Item[] = [item(a, "P01", "Sense of direction", 1.5), item(a, "P06", "Learning and growing"), item(a, "P08", "Following through"), item(a, "P10", "Living up to potential"), item(a, "P14", "Control over your path")];

  const expected = { career: career.length, finance: finance.length, health: health.length, mind: mind.length, relationships: rel.length, purpose: purpose.length };
  return {
    career: combine(career, expected.career),
    finance: combine(finance, expected.finance),
    health: combine(health, expected.health),
    mind: combine(mind, expected.mind),
    relationships: combine(rel, expected.relationships),
    purpose: combine(purpose, expected.purpose),
  };
}

export function hasCondition(a: Answers): boolean {
  return str(a, "H14") === "yes";
}

export function conditionName(a: Answers): string {
  const n = str(a, "H15N").trim();
  if (n && !["none", "no", "na", "n/a", "-"].includes(n.toLowerCase())) return n;
  return labelOf(a, "H15").toLowerCase();
}

/**
 * Monte Carlo simulation of monthly cash flow, loans, pay and shocks.
 * Two scenarios: "no change" and "roadmap". All inputs come from the user's answers,
 * the public-data library, or labelled Roomee assumptions.
 */
import { dp } from "../data/library";
import type { Money } from "./score";
import { clamp, gaussian, mulberry32, quantile } from "./util";

export type SimInput = {
  money: Money;
  payBase: number; // yearly % (industry average)
  careerScore: number;
  healthScore: number;
  hasCondition: boolean;
  smokesDaily: boolean;
  /** How the person earns: a salary, their own work/business, or retirement income. */
  mode: "salaried" | "self" | "retired";
  /** Self-employed: monthly income swings as a fraction (0 = steady, 0.4 = very unpredictable). */
  volatility: number;
  /** What the planned new loan buys, if it's a home or vehicle: counted in net worth (homes appreciate, vehicles depreciate). */
  newLoanAssetGrowth: number | null; // yearly rate, e.g. 0.05 or -0.15

  seed: number;
};

export type Scenario = "noChange" | "roadmap" | "leverCareer" | "leverMoney" | "leverNoNewLoan";

export type SimResult = {
  scenario: Scenario;
  runs: number;
  pDebtTrap3y: number; // needs > 3 months of income in new borrowing within 36 months
  debtTrapThreshold: number;
  pIncomeDouble5y: number;
  pEmergencyFund3y: number; // cash ≥ 6 months of expenses at month 36
  pDebtFree5y: number | null; // null when no loans at all
  netWorthMedian: number[]; // by year 0..10
  netWorthP10: number[];
  netWorthP90: number[];
  incomeMedian5y: number;
  payGrowthMean: number; // yearly, as a fraction
  jobLossAnnual: number;
};

const YEARS = 10;

type Loan = { bal: number; rate: number; emi: number };

function amortizedEmi(p: number, annualRate: number, months: number) {
  const r = annualRate / 12;
  return (p * r * (1 + r) ** months) / ((1 + r) ** months - 1);
}

export function simulate(input: SimInput, scenario: Scenario, runs = 4000): SimResult {
  const { money } = input;
  const rand = mulberry32(input.seed ^ scenarioSalt(scenario));

  const cpi1 = dp("imf_cpi_2026").value / 100;
  const cpi2 = dp("imf_cpi_2027").value / 100;
  const ur = dp("plfs_urban_ur").value / 100;
  const loanRate = (input.money.loanRate ?? dp("asm_loan_rate").value) / 100;
  const investReturn = dp("asm_invest_return").value / 100 / 12;
  const newRate = dp("asm_new_loan_rate").value / 100;
  const newMonths = dp("asm_new_loan_years").value * 12;
  const gap = dp("asm_job_gap").value;
  const medCost = dp("asm_medical_cost").value;
  const jump = dp("asm_switch_jump").value / 100;
  const saveRet = dp("asm_savings_return").value / 100 / 12;
  const borrowRate = dp("asm_borrow_rate").value / 100 / 12;

  const careerBoost = scenario === "roadmap" || scenario === "leverCareer";
  const moneyPlan = scenario === "roadmap" || scenario === "leverMoney";
  const skipNewLoan = scenario === "leverNoNewLoan";

  const careerScore = careerBoost ? clamp(input.careerScore + 30, 0, 90) : input.careerScore;
  // Pay growth: the industry average, scaled by how strong the person's career signals are.
  const payGrowthMean =
    input.mode === "retired" ? cpi2 * 0.5 : clamp((input.payBase / 100) * (0.45 + 0.011 * careerScore), 0.02, 0.16);
  // Annual chance of losing the job: urban unemployment rate, scaled by career risk.
  // Salaried: chance of losing the job. Self-employed: chance of a lean spell. Retired: none.
  let jobLossAnnual = input.mode === "retired" ? 0 : clamp(ur * (1.6 - careerScore / 100) * (input.mode === "self" ? 1.5 : 1), 0.01, 0.25);
  let medMonthly = 0.005 + (input.hasCondition ? 0.005 : 0) + (input.healthScore < 40 ? 0.005 : 0);
  if (scenario === "roadmap") {
    jobLossAnnual *= 0.8;
    if (input.smokesDaily) medMonthly -= 0.0025;
  }
  const expenseFactor = moneyPlan ? 0.92 : 1;
  const threshold = Math.max(3 * money.income, 50000);

  const trap: boolean[] = [];
  const dbl: boolean[] = [];
  const efund: boolean[] = [];
  const debtFree: boolean[] = [];
  const nwByYear: number[][] = Array.from({ length: YEARS + 1 }, () => []);
  const inc5: number[] = [];
  const anyLoans = money.debt > 0 || (money.upcomingDebt > 0 && !skipNewLoan);

  for (let i = 0; i < runs; i++) {
    let income = money.income;
    let expenses = money.expenses * expenseFactor;
    let cash = money.savings;
    let borrowed = 0; // emergency borrowing outstanding
    let maxBorrowed36 = 0;
    const loans: Loan[] = [];
    if (money.debt > 0) {
      let emi = money.emi;
      if (emi <= 0) emi = amortizedEmi(money.debt, loanRate, 36);
      loans.push({ bal: money.debt, rate: loanRate, emi });
    }
    if (money.upcomingDebt > 0 && !skipNewLoan) {
      loans.push({ bal: money.upcomingDebt, rate: newRate, emi: money.upcomingEmi || amortizedEmi(money.upcomingDebt, newRate, newMonths) });
    }
    const switchMonth = careerBoost && input.mode !== "retired" && rand() < 0.6 ? 12 + Math.floor(rand() * 13) : -1;
    let invested = money.investments;
    let asset = money.upcomingDebt > 0 && !skipNewLoan && input.newLoanAssetGrowth !== null ? money.upcomingDebt : 0;
    const assetGrowth = (1 + (input.newLoanAssetGrowth ?? 0)) ** (1 / 12);
    let unemployedLeft = 0;
    let clearedBy60 = !anyLoans;

    nwByYear[0].push(cash + invested + asset - borrowed - loans.reduce((s, l) => s + l.bal, 0));

    for (let m = 1; m <= YEARS * 12; m++) {
      const yearIdx = Math.ceil(m / 12) - 1;
      if (m > 1 && (m - 1) % 12 === 0) {
        income *= 1 + gaussian(rand, payGrowthMean, 0.03);
        const infl = yearIdx === 1 ? cpi2 : yearIdx === 0 ? cpi1 : cpi2;
        expenses *= 1 + gaussian(rand, infl, 0.01);
      }
      if (m === switchMonth) income *= 1 + jump;
      if (unemployedLeft === 0 && rand() < 1 - (1 - jobLossAnnual) ** (1 / 12)) unemployedLeft = gap;
      let earned = unemployedLeft > 0 ? 0 : income;
      // Self-employed income swings month to month (a lean spell halves it instead of stopping it).
      if (input.mode === "self") earned = (unemployedLeft > 0 ? income * 0.5 : income) * Math.max(0, 1 + gaussian(rand, 0, input.volatility));
      invested *= 1 + investReturn;
      asset *= assetGrowth;
      if (unemployedLeft > 0) unemployedLeft--;

      let out = expenses;
      for (const l of loans) {
        if (l.bal <= 0) continue;
        const interest = (l.bal * l.rate) / 12;
        const pay = Math.min(l.emi, l.bal + interest);
        l.bal = l.bal + interest - pay;
        out += pay;
      }
      if (rand() < medMonthly) out += medCost * (1 + cpi2) ** yearIdx;

      cash += earned - out;
      // interest on savings / emergency borrowing
      if (cash > 0) cash *= 1 + saveRet;
      if (borrowed > 0) borrowed *= 1 + borrowRate;
      // cover shortfalls with emergency borrowing; repay it first when cash allows
      if (cash < 0) {
        borrowed += -cash;
        cash = 0;
      } else if (borrowed > 0) {
        const r = Math.min(borrowed, cash);
        borrowed -= r;
        cash -= r;
      }
      // roadmap: prepay the costliest loan once a 1-month buffer exists (debt avalanche)
      if (moneyPlan && cash > expenses * 1.5) {
        const target = loans.filter((l) => l.bal > 0).sort((x, y) => y.rate - x.rate)[0];
        if (target) {
          const p = Math.min(target.bal, cash - expenses);
          target.bal -= p;
          cash -= p;
        }
      }
      if (m <= 36) maxBorrowed36 = Math.max(maxBorrowed36, borrowed);
      if (m === 36) efund.push(cash >= 6 * expenses);
      if (m === 60) {
        inc5.push(income);
        dbl.push(income >= 2 * money.income && money.income > 0);
      }
      if (m <= 60 && !clearedBy60 && loans.every((l) => l.bal <= 1) && borrowed <= 1) clearedBy60 = true;
      if (m % 12 === 0) nwByYear[m / 12].push(cash + invested + asset - borrowed - loans.reduce((s, l) => s + Math.max(0, l.bal), 0));
    }
    trap.push(maxBorrowed36 > threshold);
    debtFree.push(clearedBy60);
  }

  const frac = (xs: boolean[]) => xs.filter(Boolean).length / xs.length;
  const sorted = nwByYear.map((xs) => [...xs].sort((a, b) => a - b));
  const inc5s = [...inc5].sort((a, b) => a - b);
  return {
    scenario,
    runs,
    pDebtTrap3y: frac(trap),
    debtTrapThreshold: threshold,
    pIncomeDouble5y: frac(dbl),
    pEmergencyFund3y: frac(efund),
    pDebtFree5y: anyLoans ? frac(debtFree) : null,
    netWorthMedian: sorted.map((s) => quantile(s, 0.5)),
    netWorthP10: sorted.map((s) => quantile(s, 0.1)),
    netWorthP90: sorted.map((s) => quantile(s, 0.9)),
    incomeMedian5y: quantile(inc5s, 0.5),
    payGrowthMean,
    jobLossAnnual,
  };
}

function scenarioSalt(s: Scenario): number {
  return { noChange: 11, roadmap: 23, leverCareer: 37, leverMoney: 41, leverNoNewLoan: 53 }[s];
}

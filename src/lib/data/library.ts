/**
 * Roomee public-data library.
 *
 * Every figure the engine or the report uses lives here, with its source, link and date.
 * To update a figure: change `value`, `asOf` and (if needed) `url`, then redeploy.
 * Figures marked kind: "assumption" are Roomee's own modelling choices, not published data,
 * and are shown to users as such.
 */

export type DataPoint = {
  id: string;
  label: string;
  value: number;
  unit: "%" | "₹" | "months" | "years" | "people" | "million";
  source: string;
  url?: string;
  asOf: string; // the period the figure describes
  kind: "published" | "assumption";
  note?: string;
};

const P = (d: Omit<DataPoint, "kind">): DataPoint => ({ ...d, kind: "published" });
const A = (d: Omit<DataPoint, "kind" | "source">): DataPoint => ({ ...d, kind: "assumption", source: "Roomee model assumption" });

const IMF_URL = "https://www.policyedge.in/p/indias-growth-forecast-holds-at-7-as-energy-shock-divides-global-outlook";
const AON_URL = "https://www.aon.com/apac/in-the-press/asia-newsroom/2026/aon-survey-projects-slight-uptick-in-salaries-in-india-2026";
const RBI_URL =
  "https://www.businesstoday.in/amp/latest/economy/story/indias-household-debt-rises-to-45-5-of-gdp-non-housing-retail-loans-account-for-58-4-show-data-544604-2026-07-22";
const ICMR_URL = "https://researcher.manipal.edu/en/publications/metabolic-non-communicable-disease-health-report-of-india-the-icm/";
const WEF_URL = "https://www.weforum.org/reports/the-future-of-jobs-report-2025/in-full/2-jobs-outlook/";

export const LIBRARY: Record<string, DataPoint> = Object.fromEntries(
  [
    // ── Economy ────────────────────────────────────────────────────────────
    P({ id: "imf_cpi_2026", label: "India consumer inflation forecast, FY2026-27", value: 5.0, unit: "%", source: "IMF World Economic Outlook (Oct 2026)", url: IMF_URL, asOf: "Oct 2026" }),
    P({ id: "imf_cpi_2027", label: "India consumer inflation forecast, FY2027-28", value: 4.4, unit: "%", source: "IMF World Economic Outlook (Oct 2026)", url: IMF_URL, asOf: "Oct 2026" }),
    P({ id: "imf_gdp_2026", label: "India GDP growth forecast, FY2026-27", value: 7.0, unit: "%", source: "IMF World Economic Outlook (Oct 2026)", url: IMF_URL, asOf: "Oct 2026" }),

    // ── Pay ────────────────────────────────────────────────────────────────
    P({ id: "pay_avg_2026", label: "Average salary increase in India, 2026 (projected)", value: 9.1, unit: "%", source: "Aon Annual Salary Increase & Turnover Survey 2025-26", url: AON_URL, asOf: "Feb 2026" }),
    P({ id: "pay_avg_2025", label: "Average salary increase in India, 2025 (actual)", value: 8.9, unit: "%", source: "Aon Annual Salary Increase & Turnover Survey 2025-26", url: AON_URL, asOf: "Feb 2026" }),
    P({
      id: "pay_it_services",
      label: "Average salary increase, technology consulting & services, 2026",
      value: 6.6,
      unit: "%",
      source: "Aon salary survey 2025-26 (via News24)",
      url: "https://news24online.com/business/india-inc-salary-hike-2026-9-1-pay-rise-expected-know-which-sector-stands-to-gain-the-most/758092/",
      asOf: "Feb 2026",
    }),
    P({ id: "pay_tech_product", label: "Average salary increase, high-tech (AI product & consulting), 2026", value: 9.3, unit: "%", source: "Mercer Total Remuneration Survey 2026", url: "https://www.theweek.in/news/biz-tech/2025/12/17/india-corporate-salaries-to-rise-by-9percent-in-2026-reveals-survey.html", asOf: "Dec 2025" }),
    P({ id: "pay_bfsi", label: "Average salary increase, NBFCs, 2026", value: 10.1, unit: "%", source: "Aon salary survey 2025-26", url: AON_URL, asOf: "Feb 2026" }),
    P({ id: "pay_manufacturing", label: "Average salary increase, automotive & vehicle manufacturing, 2026", value: 9.9, unit: "%", source: "Aon salary survey 2025-26", url: "https://www.dailyexcelsior.com/?p=2164465", asOf: "Feb 2026" }),
    P({ id: "pay_pharma_health", label: "Average salary increase, pharmaceuticals, 2026", value: 10.1, unit: "%", source: "Deloitte India Talent Outlook 2026", url: "https://www.peoplematters.in/news/compensation-benefits/pharma-and-semiconductors-lead-indias-2026-pay-hikes-while-it-services-slips-to-69percent-49129", asOf: "Apr 2026" }),
    P({ id: "pay_retail_consumer", label: "Average salary increase, retail, 2026", value: 9.5, unit: "%", source: "Aon salary survey 2025-26", url: "https://www.devdiscourse.com/article/business/3815834-average-pay-hike-across-sectors-projected-at-91-pc-in-2026-survey", asOf: "Feb 2026" }),
    P({ id: "pay_real_estate", label: "Average salary increase, real estate & infrastructure, 2026", value: 10.2, unit: "%", source: "Aon salary survey 2025-26", url: AON_URL, asOf: "Feb 2026" }),

    // ── Jobs ───────────────────────────────────────────────────────────────
    P({ id: "plfs_urban_ur", label: "Urban unemployment rate, ages 15+", value: 6.7, unit: "%", source: "PLFS Quarterly Bulletin, MoSPI", url: "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/aug/doc2026810950001.pdf", asOf: "Apr–Jun 2026" }),
    P({ id: "wef_ai_transform", label: "Employers expecting AI and information processing to transform their business by 2030", value: 86, unit: "%", source: "WEF Future of Jobs Report 2025", url: "https://www.weforum.org/stories/2025/01/future-of-jobs-report-2025-the-fastest-growing-and-declining-jobs/?mc_cid=0b2338e06f", asOf: "Jan 2025" }),
    P({ id: "wef_jobs_created", label: "Jobs expected to be created worldwide by 2030", value: 170, unit: "million", source: "WEF Future of Jobs Report 2025", url: "https://www.devdiscourse.com/article/business/3218521-future-shock-fastest-growing-and-declining-jobs", asOf: "Jan 2025" }),
    P({ id: "wef_jobs_displaced", label: "Jobs expected to be displaced worldwide by 2030", value: 92, unit: "million", source: "WEF Future of Jobs Report 2025", url: "https://www.devdiscourse.com/article/business/3218521-future-shock-fastest-growing-and-declining-jobs", asOf: "Jan 2025" }),
    P({
      id: "wef_fastest_growing",
      label: "Fastest-growing roles to 2030 are led by big data specialists, fintech engineers, AI/ML specialists and software developers",
      value: 2030,
      unit: "years",
      source: "WEF Future of Jobs Report 2025",
      url: WEF_URL,
      asOf: "Jan 2025",
      note: "Qualitative finding; value is the horizon year.",
    }),
    P({
      id: "wef_declining",
      label: "Fastest-declining roles include postal clerks, bank tellers, data entry clerks and cashiers",
      value: 2030,
      unit: "years",
      source: "WEF Future of Jobs Report 2025",
      url: "https://pwonlyias.com/?p=151013",
      asOf: "Jan 2025",
      note: "Qualitative finding; value is the horizon year.",
    }),

    // ── Money ──────────────────────────────────────────────────────────────
    P({ id: "rbi_household_debt", label: "India household debt as a share of GDP", value: 45.5, unit: "%", source: "RBI Financial Stability Report (Jun 2026)", url: RBI_URL, asOf: "Sep 2025" }),
    P({ id: "rbi_nonhousing_share", label: "Share of household borrowing that is non-housing retail loans", value: 58.4, unit: "%", source: "RBI Financial Stability Report (Jun 2026)", url: RBI_URL, asOf: "Mar 2026" }),
    P({ id: "hh_savings_gdp", label: "India household savings rate, share of GDP", value: 6, unit: "%", source: "RBI / MoSPI data (via Business Today)", url: RBI_URL, asOf: "2024-25" }),

    // ── Health ─────────────────────────────────────────────────────────────
    P({ id: "icmr_diabetes", label: "Adults in India with diabetes", value: 11.4, unit: "%", source: "ICMR-INDIAB study, The Lancet Diabetes & Endocrinology", url: ICMR_URL, asOf: "2008–2020 survey" }),
    P({ id: "icmr_prediabetes", label: "Adults in India with prediabetes", value: 15.3, unit: "%", source: "ICMR-INDIAB study, The Lancet Diabetes & Endocrinology", url: ICMR_URL, asOf: "2008–2020 survey" }),
    P({ id: "icmr_hypertension", label: "Adults in India with high blood pressure", value: 35.5, unit: "%", source: "ICMR-INDIAB study, The Lancet Diabetes & Endocrinology", url: ICMR_URL, asOf: "2008–2020 survey" }),
    P({ id: "nfhs_insurance", label: "Households with health insurance or financial protection", value: 60.2, unit: "%", source: "NFHS-6 (2023-24), MoHFW", url: "https://www.drishtiias.com/daily-updates/daily-news-analysis/national-family-health-survey-6-2023-24/print_manually", asOf: "2023-24" }),
    P({
      id: "smoking_as",
      label: "In ankylosing spondylitis, current smoking is strongly linked to higher disease activity, and long-term smoking to more spinal damage",
      value: 2015,
      unit: "years",
      source: "Rheumatology International (2015), peer-reviewed study",
      url: "https://pubmed.ncbi.nlm.nih.gov/26474866/",
      asOf: "2015",
      note: "Qualitative finding; value is the publication year.",
    }),

    // ── Roomee model assumptions (shown to users as assumptions) ───────────
    A({ id: "asm_emi_risk", label: "EMIs above this share of take-home pay are treated as high risk", value: 40, unit: "%", asOf: "v1" }),
    A({ id: "asm_loan_rate", label: "Interest rate assumed on existing loans when not provided", value: 12, unit: "%", asOf: "v1" }),
    A({ id: "asm_new_loan_rate", label: "Interest rate assumed on upcoming loans", value: 9, unit: "%", asOf: "v1" }),
    A({ id: "asm_new_loan_years", label: "Tenure assumed on upcoming loans", value: 7, unit: "years", asOf: "v1" }),
    A({ id: "asm_job_gap", label: "Months without pay after a job loss", value: 4, unit: "months", asOf: "v1" }),
    A({ id: "asm_medical_cost", label: "Cost of an unplanned medical event", value: 60000, unit: "₹", asOf: "v1" }),
    A({ id: "asm_switch_jump", label: "Pay jump from a well-prepared job switch (roadmap scenario)", value: 30, unit: "%", asOf: "v1" }),
    A({ id: "asm_savings_return", label: "Yearly return assumed on savings", value: 6, unit: "%", asOf: "v1" }),
    A({ id: "asm_home_growth", label: "Yearly rise assumed in home values", value: 5, unit: "%", asOf: "v1" }),
    A({ id: "asm_vehicle_depreciation", label: "Yearly fall assumed in vehicle values", value: 15, unit: "%", asOf: "v1" }),
    A({ id: "asm_invest_return", label: "Yearly return assumed on existing investments", value: 9, unit: "%", asOf: "v1" }),
    A({ id: "asm_borrow_rate", label: "Interest rate assumed on emergency borrowing (cards, personal loans)", value: 16, unit: "%", asOf: "v1" }),
  ].map((d) => [d.id, d])
);

export const INDUSTRY_PAY_ID: Record<string, string> = {
  it: "pay_it_services",
  finance: "pay_bfsi",
  healthcare: "pay_pharma_health",
  manufacturing: "pay_manufacturing",
  construction: "pay_real_estate",
  retail: "pay_retail_consumer",
};

export function dp(id: string): DataPoint {
  const d = LIBRARY[id];
  if (!d) throw new Error(`Unknown data point: ${id}`);
  return d;
}

export function formatDataValue(d: DataPoint): string {
  if (d.note?.startsWith("Qualitative")) return "";
  if (d.unit === "%") return `${d.value}%`;
  if (d.unit === "₹") return `₹${d.value.toLocaleString("en-IN")}`;
  if (d.unit === "million") return `${d.value} million`;
  return `${d.value} ${d.unit}`;
}

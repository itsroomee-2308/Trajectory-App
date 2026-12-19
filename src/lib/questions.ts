/**
 * The Roomee Life Journey — question bank (v3, adaptive).
 *
 * One source of truth: every question has an ID, chapter, kind, wording, options,
 * whether it's core/conditional/optional, when it's shown, and which life area it informs.
 * The report may only talk about what is asked here.
 *
 * Answer values:
 *   - single → option value (string)        multi → string[]
 *   - scale  → number                        number → number
 *   - text   → string                        numbers (a group) → each field stored under its own ID
 *   - "__skip" = skipped on purpose (never scored as a bad answer)
 */

export type Answers = Record<string, string | number | string[] | undefined>;
export type AreaId = "career" | "finance" | "health" | "mind" | "relationships" | "purpose";
export type ChapterId = "world" | "work" | "money" | "people" | "mind" | "body" | "drive" | "future";

export type Option = { value: string; label: string; score?: number; note?: string };

type Base = {
  id: string;
  chapter: ChapterId;
  prompt: string;
  help?: string;
  importance: "core" | "conditional" | "optional";
  area?: AreaId;
  showIf?: (a: Answers) => boolean;
};

export type NumberField = { id: string; label: string; help?: string; unit: "₹" | "years"; min: number; max: number; optional?: boolean; placeholder?: string };

export type Question =
  | (Base & { kind: "single"; options: Option[] })
  | (Base & { kind: "multi"; options: Option[]; max?: number; exclusive?: string[] })
  | (Base & { kind: "scale"; steps: 5 | 10; low: string; high: string; reverse?: boolean })
  | (Base & { kind: "number"; field: NumberField })
  | (Base & { kind: "numbers"; fields: NumberField[] })
  | (Base & { kind: "text"; placeholder?: string; maxLength: number; long?: boolean })
  | (Base & { kind: "location" });

export type Chapter = {
  id: ChapterId;
  number: string;
  name: string;
  explores: string;
  intro: string;
  badge: { name: string; line: string };
  doneLine: string;
};

export const CHAPTERS: Chapter[] = [
  { id: "world", number: "01", name: "Your World", explores: "Personal circumstances", intro: "Let's start with the shape of your life — where you are, who you live with and who counts on you.", badge: { name: "Explorer", line: "Completed Your World" }, doneLine: "Your world is coming into view." },
  { id: "work", number: "02", name: "Your Work", explores: "Career and professional life", intro: "How you spend most of your waking hours — and where it's taking you.", badge: { name: "Ambitious", line: "Completed Your Work" }, doneLine: "Your career picture is taking shape." },
  { id: "money", number: "03", name: "Your Money", explores: "Financial health", intro: "Rough numbers are fine. These power a simulation of your money over the next ten years.", badge: { name: "Money Minded", line: "Completed Your Money" }, doneLine: "We're beginning to understand your financial foundation." },
  { id: "people", number: "04", name: "Your People", explores: "Relationships and social life", intro: "The people around you shape everything else. No names, no details — just how it feels.", badge: { name: "Connected", line: "Completed Your People" }, doneLine: "We can see who's in your corner." },
  { id: "mind", number: "05", name: "Your Mind", explores: "Emotional wellbeing", intro: "How you've really been feeling lately. There are no right answers here.", badge: { name: "Self-aware", line: "Completed Your Mind" }, doneLine: "There's more to your wellbeing than your daily habits." },
  { id: "body", number: "06", name: "Your Body", explores: "Physical health and habits", intro: "Your energy, your habits and anything your body is dealing with.", badge: { name: "Balanced", line: "Completed Your Body" }, doneLine: "Your health picture is filling in." },
  { id: "drive", number: "07", name: "Your Drive", explores: "Purpose and personal growth", intro: "What moves you — and what keeps getting in the way.", badge: { name: "Driven", line: "Completed Your Drive" }, doneLine: "We're seeing what drives you." },
  { id: "future", number: "08", name: "Your Future", explores: "Goals and aspirations", intro: "Last chapter. Where you want to go — and what you're willing to change to get there.", badge: { name: "Visionary", line: "Completed Your Future" }, doneLine: "Your future priorities are coming together." },
];

// ── Option helpers ──────────────────────────────────────────────────────────
const o = (value: string, label: string, score?: number): Option => ({ value, label, score });
const FREQ_BAD = [o("never", "Never", 100), o("rarely", "Rarely", 80), o("sometimes", "Sometimes", 50), o("often", "Often", 20), o("always", "Almost always", 0)];
const FREQ_GOOD = [o("never", "Never", 0), o("rarely", "Rarely", 20), o("sometimes", "Sometimes", 50), o("often", "Often", 80), o("always", "Almost always", 100)];
const YES_NO = [o("yes", "Yes"), o("no", "No")];
const agree = (low = "Strongly disagree", high = "Strongly agree") => ({ steps: 5 as const, low, high });

// ── Branch helpers ──────────────────────────────────────────────────────────
const v = (a: Answers, id: string) => a[id];
const is = (id: string, ...vals: string[]) => (a: Answers) => vals.includes(String(v(a, id) ?? ""));
export const isEmployed = is("C01", "fulltime", "parttime");
export const isSelfEmployed = is("C01", "self", "business");
export const isStudent = is("C01", "student");
export const isJobSeeking = is("C01", "looking", "notworking");
export const isRetired = is("C01", "retired");
const isWorking = (a: Answers) => isEmployed(a) || isSelfEmployed(a);
const hasPartner = is("R01", "dating", "relationship", "married");
const hasDebt = is("M14", "yes");
const strained = (a: Answers) => ["W02", "W04"].some((k) => ["often", "always"].includes(String(v(a, k) ?? "")));

export const INDUSTRIES: Option[] = [
  o("it", "IT / software"),
  o("finance", "Finance / banking"),
  o("healthcare", "Healthcare / pharma"),
  o("manufacturing", "Manufacturing / engineering"),
  o("construction", "Construction / real estate"),
  o("education", "Education"),
  o("government", "Government / PSU"),
  o("retail", "Retail / e-commerce / consumer"),
  o("media", "Media / creative"),
  o("services", "Professional services"),
  o("other", "Other"),
];

export const AREAS: Option[] = [o("career", "Career"), o("finance", "Money"), o("health", "Health"), o("mind", "Mind"), o("relationships", "Relationships"), o("purpose", "Purpose")];

export const STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir",
  "Ladakh", "Lakshadweep", "Puducherry", "Outside India",
];

// ── The questions ───────────────────────────────────────────────────────────
export const QUESTIONS: Question[] = [
  // 01 · Your World
  { id: "A01", chapter: "world", kind: "text", importance: "optional", prompt: "First things first — what should we call you?", help: "Just a first name. It's only used in your report.", placeholder: "Your first name", maxLength: 40 },
  { id: "A02", chapter: "world", kind: "number", importance: "core", prompt: "How old are you?", field: { id: "A02", label: "Age", unit: "years", min: 18, max: 100, placeholder: "e.g. 29" } },
  { id: "A03", chapter: "world", kind: "single", importance: "optional", prompt: "Which gender do you identify with?", options: [o("male", "Male"), o("female", "Female"), o("nonbinary", "Non-binary"), o("na", "Prefer not to say")] },
  { id: "A04", chapter: "world", kind: "location", importance: "core", prompt: "Where do you live these days?", help: "Prices, pay and opportunities differ a lot from city to city." },
  { id: "A05", chapter: "world", kind: "single", importance: "core", prompt: "What's the highest qualification you've completed?", options: [o("school", "School"), o("diploma", "Diploma"), o("bachelors", "Bachelor's"), o("masters", "Master's / MBA"), o("doctorate", "Doctorate"), o("other", "Other")] },
  { id: "A06", chapter: "world", kind: "single", importance: "core", prompt: "Who do you live with?", options: [o("alone", "On my own"), o("parents", "With my parents"), o("partner", "With my partner"), o("spouse_kids", "With my spouse and children"), o("family", "With extended family"), o("shared", "With flatmates"), o("other", "Something else")] },
  { id: "A07", chapter: "world", kind: "single", importance: "core", prompt: "Does anyone depend on you financially?", options: [o("no", "No"), o("partly", "Partly"), o("fully", "Yes — they depend mainly on me")] },
  { id: "A08", chapter: "world", kind: "single", importance: "conditional", prompt: "How many people depend on your income?", showIf: is("A07", "partly", "fully"), options: [o("1", "1"), o("2", "2"), o("3", "3"), o("4", "4"), o("5", "5 or more")] },
  { id: "A09", chapter: "world", kind: "single", importance: "core", prompt: "Are you looking after anyone day to day?", options: [o("no", "No"), o("children", "Children"), o("parents", "Elderly parents"), o("needs", "A family member with additional needs"), o("multiple", "More than one of these")] },
  { id: "A10", chapter: "world", kind: "multi", importance: "core", prompt: "Has anything big changed in your life in the last 12 months?", help: "Pick all that apply.", exclusive: ["none"], options: [o("marriage", "Marriage"), o("separation", "Separation / divorce"), o("child", "A new child"), o("job", "Job loss or change"), o("move", "Moved city or home"), o("money", "Major money change"), o("health", "A health event"), o("loss", "Loss of a loved one"), o("none", "None of these")] },

  // 02 · Your Work
  { id: "C01", chapter: "work", kind: "single", importance: "core", area: "career", prompt: "What does your work life look like right now?", options: [o("fulltime", "Employed full-time"), o("parttime", "Employed part-time"), o("self", "Self-employed / freelancer"), o("business", "I run a business"), o("student", "Student"), o("looking", "Looking for work"), o("notworking", "Not working right now"), o("retired", "Retired")] },
  { id: "C02", chapter: "work", kind: "single", importance: "core", area: "career", prompt: "Which industry are you in — or heading into?", showIf: (a) => !isRetired(a), options: INDUSTRIES },
  { id: "C02T", chapter: "work", kind: "text", importance: "optional", area: "career", prompt: "What's your job title, or what do you actually do?", help: "Optional, but it makes your career forecast far more specific.", showIf: (a) => isWorking(a) || isJobSeeking(a), placeholder: "e.g. Senior Business Analyst, freelance designer", maxLength: 80 },
  { id: "C03", chapter: "work", kind: "single", importance: "core", area: "career", prompt: "How long have you been working professionally?", showIf: (a) => !isStudent(a), options: [o("0", "No experience yet"), o("<1", "Less than a year"), o("1-3", "1–3 years"), o("4-6", "4–6 years"), o("7-10", "7–10 years"), o("11-15", "11–15 years"), o("15+", "More than 15 years")] },
  { id: "C04", chapter: "work", kind: "single", importance: "core", area: "career", prompt: "Which best describes your level?", showIf: isWorking, options: [o("entry", "Entry-level"), o("junior", "Junior"), o("mid", "Mid-level"), o("senior", "Senior"), o("manager", "Manager"), o("senior_mgmt", "Senior management"), o("director", "Director / executive"), o("independent", "Independent professional")] },
  // Employed
  { id: "C08", chapter: "work", kind: "single", importance: "conditional", area: "career", prompt: "How are things going at work, honestly?", help: "There's no right or wrong answer.", showIf: isEmployed, options: [o("thriving", "I'm thriving", 95), o("okay", "It's okay, but I want more", 60), o("stuck", "I feel stuck", 20), o("change", "I'm ready for a change", 30), o("figuring", "I'm figuring things out", 45)] },
  { id: "C07", chapter: "work", kind: "scale", importance: "conditional", area: "career", prompt: "How secure does your job feel?", showIf: isEmployed, ...agree("Very insecure", "Very secure") },
  { id: "C10", chapter: "work", kind: "single", importance: "conditional", area: "career", prompt: "Have you had a promotion or a real step up in responsibility in the last two years?", showIf: isEmployed, options: [o("yes", "Yes", 100), o("no", "No", 25)] },
  { id: "C11", chapter: "work", kind: "single", importance: "conditional", area: "career", prompt: "How has your pay changed over the last two years?", showIf: isWorking, options: [o("up_big", "Gone up a lot", 100), o("up", "Gone up a bit", 65), o("same", "Stayed about the same", 25), o("down", "Gone down", 0), o("unsure", "Not sure")] },
  { id: "C12", chapter: "work", kind: "scale", importance: "conditional", area: "career", prompt: "How useful will your current skills be five years from now?", showIf: (a) => !isRetired(a), ...agree("Barely useful", "Very useful") },
  { id: "C13", chapter: "work", kind: "single", importance: "conditional", area: "career", prompt: "How many hours do you work in a typical week?", showIf: isWorking, options: [o("<30", "Under 30", 85), o("30-40", "30–40", 100), o("41-50", "41–50", 80), o("51-60", "51–60", 45), o("60+", "More than 60", 15)] },
  { id: "C14", chapter: "work", kind: "single", importance: "conditional", area: "career", prompt: "How often does work leave you exhausted?", showIf: isWorking, options: FREQ_BAD },
  { id: "C15", chapter: "work", kind: "single", importance: "conditional", area: "career", prompt: "Are you thinking of changing jobs or careers in the next year?", showIf: isEmployed, options: [o("active", "Actively looking"), o("planning", "Planning to look"), o("considering", "Considering it"), o("no", "No"), o("unsure", "Not sure")] },
  // Self-employed / business
  { id: "C16", chapter: "work", kind: "single", importance: "conditional", area: "career", prompt: "How long have you been working for yourself?", showIf: isSelfEmployed, options: [o("<1", "Less than a year"), o("1-2", "1–2 years"), o("3-5", "3–5 years"), o("6-10", "6–10 years"), o("10+", "More than 10 years")] },
  { id: "C18", chapter: "work", kind: "scale", importance: "conditional", area: "finance", prompt: "How predictable is your income month to month?", showIf: isSelfEmployed, ...agree("Very unpredictable", "Very predictable") },
  { id: "C19", chapter: "work", kind: "single", importance: "conditional", area: "career", prompt: "Is your work or business making a profit?", showIf: isSelfEmployed, options: [o("consistent", "Yes, consistently", 100), o("occasional", "Yes, sometimes", 60), o("breakeven", "Breaking even", 35), o("no", "No", 5)] },
  { id: "C20", chapter: "work", kind: "single", importance: "conditional", area: "career", prompt: "If you stopped for a month, what would happen to your income?", showIf: isSelfEmployed, options: [o("stops", "It would stop completely", 10), o("mostly", "Most of it would stop", 35), o("partly", "Some would keep coming in", 70), o("system", "It runs mostly without me", 100)] },
  { id: "C21", chapter: "work", kind: "scale", importance: "conditional", area: "career", prompt: "How confident are you about where your work is heading?", showIf: isSelfEmployed, ...agree("Not confident", "Very confident") },
  // Student
  { id: "C23", chapter: "work", kind: "single", importance: "conditional", area: "career", prompt: "What are you studying right now?", showIf: isStudent, options: [o("diploma", "Diploma"), o("ug", "Undergraduate"), o("pg", "Postgraduate"), o("professional", "Professional qualification (CA, CS…)"), o("doctorate", "Doctorate"), o("other", "Something else")] },
  { id: "C24", chapter: "work", kind: "scale", importance: "conditional", area: "career", prompt: "How happy are you with the field you've chosen?", showIf: isStudent, ...agree("Very unhappy", "Very happy") },
  { id: "C25", chapter: "work", kind: "scale", importance: "conditional", area: "career", prompt: "How confident are you about getting a good job after you finish?", showIf: isStudent, ...agree("Not confident", "Very confident") },
  { id: "C26", chapter: "work", kind: "single", importance: "conditional", area: "career", prompt: "Are you doing internships, projects or part-time work?", showIf: isStudent, options: [o("yes", "Yes", 100), o("planning", "Planning to", 50), o("no", "No", 10)] },
  { id: "C27", chapter: "work", kind: "multi", importance: "conditional", area: "career", prompt: "What worries you most about your career?", showIf: isStudent, exclusive: ["none"], options: [o("job", "Finding a job"), o("choice", "Choosing a career"), o("salary", "Salary"), o("skills", "Skill gaps"), o("education", "Further studies"), o("money", "Money constraints"), o("clarity", "Lack of clarity"), o("none", "Nothing really")] },
  // Looking for work / not working
  { id: "C28", chapter: "work", kind: "single", importance: "conditional", area: "career", prompt: "How long has it been since you were last working?", showIf: isJobSeeking, options: [o("<1m", "Less than a month", 85), o("1-3m", "1–3 months", 65), o("3-6m", "3–6 months", 45), o("6-12m", "6–12 months", 25), o("1-2y", "1–2 years", 10), o("2y+", "More than 2 years", 0), o("never", "I've never been employed", 30)] },
  { id: "C29", chapter: "work", kind: "single", importance: "conditional", area: "career", prompt: "Are you looking for work right now?", showIf: isJobSeeking, options: [o("active", "Yes, actively", 80), o("occasional", "Yes, now and then", 45), o("break", "No, taking a break", 50), o("unable", "No, I'm unable to work right now", 20)] },
  { id: "C30", chapter: "work", kind: "multi", importance: "conditional", area: "career", prompt: "What's getting in the way of finding work?", showIf: is("C29", "active", "occasional"), max: 3, options: [o("opportunities", "Not enough opportunities"), o("skills", "Skills gap"), o("experience", "Experience gap"), o("salary", "Salary expectations"), o("location", "Location"), o("responsibilities", "Personal responsibilities"), o("health", "Health"), o("direction", "Not sure what I want"), o("other", "Something else")] },
  { id: "C31", chapter: "work", kind: "single", importance: "conditional", area: "finance", prompt: "How much are you relying on someone else financially right now?", showIf: isJobSeeking, options: [o("no", "Not at all", 100), o("partly", "Partly", 50), o("fully", "Completely", 10)] },
  { id: "C32", chapter: "work", kind: "scale", importance: "conditional", area: "career", prompt: "How confident are you about getting back into work?", showIf: isJobSeeking, ...agree("Not confident", "Very confident") },
  // Retired
  { id: "C33", chapter: "work", kind: "single", importance: "conditional", area: "finance", prompt: "Was your retirement planned?", showIf: isRetired, options: [o("yes", "Yes", 100), o("partly", "Partly", 55), o("no", "No", 15)] },
  { id: "C34", chapter: "work", kind: "single", importance: "conditional", area: "finance", prompt: "Where does your regular income come from?", showIf: isRetired, options: [o("pension", "Pension", 80), o("investments", "Investments", 80), o("rent", "Rental income", 80), o("business", "A business", 75), o("multiple", "Several sources", 100), o("none", "No regular income", 0)] },
  { id: "C35", chapter: "work", kind: "scale", importance: "conditional", area: "finance", prompt: "Is your money enough for the retirement you want?", showIf: isRetired, ...agree("Not enough", "More than enough") },
  { id: "C36", chapter: "work", kind: "single", importance: "conditional", area: "purpose", prompt: "Are you doing meaningful work or activities?", showIf: isRetired, options: [o("regular", "Yes, regularly", 100), o("sometimes", "Sometimes", 55), o("no", "No", 10)] },
  // Everyone
  { id: "C39", chapter: "work", kind: "multi", importance: "core", area: "career", prompt: "What matters most to you in your working life?", help: "Pick up to three.", max: 3, options: [o("income", "Higher income"), o("stability", "Stability"), o("growth", "Growth"), o("independence", "Independence"), o("recognition", "Recognition"), o("balance", "Work-life balance"), o("meaning", "Meaningful work"), o("leadership", "Leadership"), o("entrepreneurship", "Building my own thing")] },

  // 03 · Your Money
  {
    id: "MSNAP",
    chapter: "money",
    kind: "numbers",
    importance: "core",
    area: "finance",
    prompt: "Your monthly money snapshot",
    help: "Roughly is fine. Leave any blank if you're not sure.",
    fields: [
      { id: "M01", label: "Money coming in each month, after tax (all sources)", unit: "₹", min: 0, max: 100000000, placeholder: "e.g. 60000" },
      { id: "M05", label: "Essentials each month — rent, groceries, bills, transport, school fees (not EMIs)", unit: "₹", min: 0, max: 100000000, placeholder: "e.g. 28000" },
      { id: "M06", label: "Everything else each month — eating out, shopping, entertainment", unit: "₹", min: 0, max: 100000000, placeholder: "e.g. 8000", optional: true },
      { id: "M09", label: "Savings you could use today (bank, FDs, cash)", unit: "₹", min: 0, max: 1000000000, placeholder: "0 if none" },
    ],
  },
  { id: "M03", chapter: "money", kind: "scale", importance: "core", area: "finance", prompt: "How predictable is the money coming in each month?", showIf: (a) => !isSelfEmployed(a) && !isEmployed(a), ...agree("Very unpredictable", "Very predictable") },
  { id: "M07", chapter: "money", kind: "number", importance: "optional", area: "finance", prompt: "Roughly how much of that goes to supporting family each month?", showIf: is("A07", "partly", "fully"), field: { id: "M07", label: "Family support per month", unit: "₹", min: 0, max: 100000000, placeholder: "e.g. 10000", optional: true } },
  { id: "M10", chapter: "money", kind: "single", importance: "core", area: "finance", prompt: "How much do you have invested — mutual funds, stocks, PPF, EPF and so on?", options: [o("0", "Nothing yet", 0), o("<50k", "Under ₹50,000", 25), o("50k-2L", "₹50,000 – ₹2 lakh", 45), o("2-5L", "₹2 – 5 lakh", 60), o("5-10L", "₹5 – 10 lakh", 75), o("10-25L", "₹10 – 25 lakh", 85), o("25-50L", "₹25 – 50 lakh", 95), o("50L+", "₹50 lakh or more", 100), o("unsure", "Not sure")] },
  { id: "M11", chapter: "money", kind: "multi", importance: "optional", area: "finance", prompt: "Do you own any of these?", exclusive: ["none"], options: [o("home", "Home"), o("commercial", "Commercial property"), o("land", "Land"), o("gold", "Gold"), o("business", "A business"), o("vehicle", "Vehicle"), o("none", "None of these")] },
  { id: "M14", chapter: "money", kind: "single", importance: "core", area: "finance", prompt: "Are there any loans or debts you're paying off right now?", help: "Including credit card dues, BNPL and money borrowed from family.", options: YES_NO },
  { id: "M15", chapter: "money", kind: "multi", importance: "conditional", area: "finance", prompt: "What kinds of debt?", showIf: hasDebt, options: [o("home", "Home loan"), o("personal", "Personal loan"), o("vehicle", "Vehicle loan"), o("education", "Education loan"), o("card", "Credit card dues"), o("business", "Business loan"), o("family", "From family or friends"), o("bnpl", "Buy now, pay later"), o("other", "Other")] },
  {
    id: "MDEBT",
    chapter: "money",
    kind: "numbers",
    importance: "conditional",
    area: "finance",
    prompt: "How big are your debts?",
    showIf: hasDebt,
    fields: [
      { id: "M16", label: "Total you still owe", unit: "₹", min: 0, max: 1000000000, placeholder: "e.g. 300000" },
      { id: "M17", label: "Total EMIs or repayments each month", unit: "₹", min: 0, max: 100000000, placeholder: "e.g. 10000" },
    ],
  },
  { id: "M18", chapter: "money", kind: "single", importance: "optional", area: "finance", prompt: "What's the interest rate on your most expensive loan?", showIf: hasDebt, options: [o("<8", "Under 8%"), o("8-12", "8–12%"), o("12-18", "12–18%"), o("18-24", "18–24%"), o("24+", "Above 24% (cards, apps)"), o("unsure", "Not sure")] },
  { id: "M19", chapter: "money", kind: "single", importance: "conditional", area: "finance", prompt: "Are repayments a struggle?", showIf: hasDebt, options: [o("never", "Never", 100), o("sometimes", "Sometimes", 55), o("often", "Often", 20), o("missed", "I've already missed payments", 0)] },
  { id: "M19B", chapter: "money", kind: "single", importance: "conditional", area: "finance", prompt: "How far behind are you?", showIf: is("M19", "missed"), options: [o("<1", "Less than a month", 40), o("1-3", "1–3 months", 20), o("3+", "More than 3 months", 0)] },
  { id: "M20", chapter: "money", kind: "single", importance: "core", area: "finance", prompt: "Do you expect to take a new loan in the next 12 months?", options: [o("yes", "Yes"), o("no", "No"), o("unsure", "Not sure")] },
  { id: "M20P", chapter: "money", kind: "single", importance: "conditional", area: "finance", prompt: "What would it be for?", showIf: is("M20", "yes"), options: [o("home", "A home"), o("vehicle", "A vehicle"), o("education", "Education"), o("business", "Business"), o("family", "Family needs"), o("personal", "Personal"), o("other", "Other")] },
  { id: "M20A", chapter: "money", kind: "number", importance: "conditional", area: "finance", prompt: "Roughly how much would you borrow?", showIf: is("M20", "yes"), field: { id: "M20A", label: "Expected new loan", unit: "₹", min: 0, max: 1000000000, placeholder: "e.g. 800000", optional: true } },
  { id: "M21", chapter: "money", kind: "single", importance: "conditional", area: "finance", prompt: "If your income stopped today, how long could your savings cover essentials?", showIf: (a) => a.M09 === undefined || a.M09 === "__skip" || a.M05 === undefined || a.M05 === "__skip", options: [o("<1", "Less than a month", 5), o("1-3", "1–3 months", 35), o("3-6", "3–6 months", 65), o("6-12", "6–12 months", 85), o("12+", "More than a year", 100), o("unsure", "Not sure")] },
  { id: "M22", chapter: "money", kind: "single", importance: "core", area: "finance", prompt: "Do you have health insurance?", options: [o("employer", "Yes, through work", 70), o("personal", "Yes, my own", 85), o("both", "Both", 100), o("no", "No", 0)] },
  { id: "M24", chapter: "money", kind: "single", importance: "core", area: "finance", prompt: "Are you putting money aside for the long term — retirement, a home, your kids?", options: [o("active", "Yes, every month", 100), o("irregular", "Yes, now and then", 55), o("planning", "Planning to start", 20), o("no", "No", 0)] },
  { id: "M25", chapter: "money", kind: "scale", importance: "core", area: "finance", prompt: "How secure do you feel about money right now?", ...agree("Very insecure", "Very secure") },

  // 04 · Your People
  { id: "R01", chapter: "people", kind: "single", importance: "core", area: "relationships", prompt: "What's your relationship status?", options: [o("single", "Single"), o("dating", "Dating"), o("relationship", "In a relationship"), o("married", "Married"), o("separated", "Separated / divorced"), o("widowed", "Widowed"), o("na", "Prefer not to say")] },
  { id: "R05", chapter: "people", kind: "scale", importance: "conditional", area: "relationships", prompt: "How supported do you feel by your partner?", showIf: hasPartner, ...agree("Not supported", "Very supported") },
  { id: "R07", chapter: "people", kind: "scale", importance: "conditional", area: "relationships", prompt: "How aligned are you two on the big decisions ahead — money, home, kids, career?", showIf: hasPartner, ...agree("Not aligned", "Fully aligned") },
  { id: "R08", chapter: "people", kind: "scale", importance: "conditional", area: "relationships", prompt: "Overall, how happy are you in your relationship?", showIf: hasPartner, ...agree("Very unhappy", "Very happy") },
  { id: "R03", chapter: "people", kind: "single", importance: "core", area: "relationships", prompt: "Do you have children?", options: [o("yes", "Yes"), o("no", "No"), o("na", "Prefer not to say")] },
  { id: "R10", chapter: "people", kind: "single", importance: "conditional", area: "relationships", prompt: "How much do family responsibilities hold back your own goals?", showIf: (a) => is("R03", "yes")(a) || !is("A09", "no")(a), options: [o("none", "Not at all"), o("slightly", "Slightly"), o("moderately", "Moderately"), o("significantly", "A lot")] },
  { id: "R11", chapter: "people", kind: "scale", importance: "core", area: "relationships", prompt: "How supported do you feel by your family?", ...agree("Not supported", "Very supported") },
  { id: "R12", chapter: "people", kind: "single", importance: "core", area: "relationships", prompt: "How often do you spend real, unhurried time with people you care about?", options: [o("daily", "Every day", 100), o("several", "Several times a week", 85), o("weekly", "About once a week", 60), o("occasionally", "Now and then", 30), o("rarely", "Rarely", 5)] },
  { id: "R13", chapter: "people", kind: "single", importance: "core", area: "relationships", prompt: "How many people could you call at 2 a.m. if things went wrong?", options: [o("0", "Nobody", 0), o("1", "One", 45), o("2-3", "Two or three", 80), o("4+", "Four or more", 100)] },
  { id: "R14", chapter: "people", kind: "single", importance: "core", area: "relationships", prompt: "Do you have friends you can talk to openly about personal struggles?", options: [o("several", "Yes, several", 100), o("few", "One or two", 70), o("not_really", "Not really", 25), o("no", "No", 0)] },
  { id: "R16", chapter: "people", kind: "single", importance: "core", area: "relationships", prompt: "How often do you feel lonely or disconnected?", options: FREQ_BAD },
  { id: "R17", chapter: "people", kind: "single", importance: "optional", area: "relationships", prompt: "Is there an unresolved relationship or family issue weighing on you?", options: [o("no", "No", 100), o("minor", "A minor one", 70), o("moderate", "A moderate one", 40), o("significant", "A significant one", 10), o("na", "Prefer not to say")] },

  // 05 · Your Mind
  { id: "W01", chapter: "mind", kind: "scale", importance: "core", area: "mind", prompt: "Over the last two weeks, how has your mental wellbeing been?", steps: 10, low: "1 — Very poor", high: "10 — Excellent" },
  { id: "W02", chapter: "mind", kind: "single", importance: "core", area: "mind", prompt: "How often does life feel overwhelming lately?", options: FREQ_BAD },
  { id: "W04", chapter: "mind", kind: "single", importance: "core", area: "mind", prompt: "How often have you felt low, discouraged or drained?", options: FREQ_BAD },
  { id: "W05", chapter: "mind", kind: "single", importance: "core", area: "mind", prompt: "And how often have you felt motivated and hopeful?", options: FREQ_GOOD },
  { id: "W14", chapter: "mind", kind: "scale", importance: "conditional", area: "mind", prompt: "How much is that getting in the way of everyday life?", showIf: strained, ...agree("Not at all", "Very much"), reverse: true },
  { id: "W15", chapter: "mind", kind: "single", importance: "conditional", area: "mind", prompt: "How long has it been like this?", showIf: strained, options: [o("<2w", "Less than two weeks", 80), o("2w-3m", "2 weeks – 3 months", 55), o("3-6m", "3–6 months", 35), o("6-12m", "6–12 months", 20), o("1y+", "More than a year", 10)] },
  { id: "W16", chapter: "mind", kind: "single", importance: "conditional", area: "mind", prompt: "Have you talked to a professional about it?", showIf: strained, options: [o("current", "Yes, I am now"), o("past", "Yes, in the past"), o("no", "No"), o("na", "Prefer not to say")] },
  { id: "W07", chapter: "mind", kind: "scale", importance: "core", area: "mind", prompt: "When something knocks you down, how quickly do you bounce back?", ...agree("Very slowly", "Very quickly") },
  { id: "W11", chapter: "mind", kind: "single", importance: "core", area: "mind", prompt: "How often do you feel you're falling behind in life?", options: FREQ_BAD },
  { id: "W13", chapter: "mind", kind: "single", importance: "core", area: "mind", prompt: "How often do you do something that genuinely recharges you?", options: [o("daily", "Daily", 100), o("several", "Several times a week", 80), o("occasionally", "Occasionally", 45), o("rarely", "Rarely", 15), o("never", "Never", 0)] },

  // 06 · Your Body
  { id: "H01", chapter: "body", kind: "single", importance: "core", area: "health", prompt: "How would you rate your physical health right now?", options: [o("poor", "Poor", 5), o("below", "Below average", 30), o("average", "Average", 55), o("good", "Good", 80), o("excellent", "Excellent", 100)] },
  { id: "H02", chapter: "body", kind: "scale", importance: "core", area: "health", prompt: "How's your energy through a normal day?", ...agree("Very low", "Very high") },
  { id: "H03", chapter: "body", kind: "single", importance: "core", area: "health", prompt: "How often do pain, discomfort or fatigue get in the way of your day?", options: FREQ_BAD },
  { id: "H06", chapter: "body", kind: "single", importance: "core", area: "health", prompt: "How many days a week do you move for 30 minutes or more?", options: [o("0", "None", 0), o("1-2", "1–2 days", 40), o("3-4", "3–4 days", 75), o("5-6", "5–6 days", 95), o("7", "Every day", 100)] },
  { id: "H07", chapter: "body", kind: "single", importance: "core", area: "health", prompt: "How would you describe the way you eat?", options: [o("very_inconsistent", "All over the place", 5), o("inconsistent", "Somewhat inconsistent", 35), o("balanced", "Mostly balanced", 75), o("very_balanced", "Very balanced", 100), o("unsure", "Not sure")] },
  { id: "H08", chapter: "body", kind: "single", importance: "core", area: "health", prompt: "How much do you usually sleep?", options: [o("<5", "Under 5 hours", 5), o("5-6", "5–6 hours", 35), o("6-7", "6–7 hours", 70), o("7-8", "7–8 hours", 100), o("8-9", "8–9 hours", 95), o("9+", "More than 9 hours", 65)] },
  { id: "H09", chapter: "body", kind: "single", importance: "core", area: "health", prompt: "How often do you wake up feeling rested?", options: FREQ_GOOD },
  { id: "H11", chapter: "body", kind: "single", importance: "optional", area: "health", prompt: "Do you smoke or use tobacco?", help: "Optional, but it changes your health forecast a lot.", options: [o("never", "Never", 100), o("former", "I used to", 80), o("occasionally", "Occasionally", 40), o("daily", "Daily", 0)] },
  { id: "H12", chapter: "body", kind: "single", importance: "optional", area: "health", prompt: "How often do you drink alcohol?", options: [o("never", "Never", 100), o("occasionally", "Occasionally", 85), o("weekly", "Weekly", 55), o("several", "Several times a week", 25), o("daily", "Daily", 5)] },
  { id: "H05", chapter: "body", kind: "single", importance: "core", area: "health", prompt: "How often do you get a health check-up?", options: [o("annual", "Every year", 100), o("2y", "Every couple of years", 70), o("occasional", "Occasionally", 40), o("unwell", "Only when I'm unwell", 15), o("never", "Never", 0)] },
  { id: "H14", chapter: "body", kind: "single", importance: "core", area: "health", prompt: "Are you living with a long-term health condition?", options: [o("yes", "Yes"), o("no", "No"), o("na", "Prefer not to say")] },
  { id: "H15", chapter: "body", kind: "multi", importance: "conditional", area: "health", prompt: "What kind of condition is it?", showIf: is("H14", "yes"), options: [o("musculoskeletal", "Bones, joints or muscles"), o("cardio", "Heart or blood pressure"), o("metabolic", "Diabetes, thyroid or metabolism"), o("respiratory", "Breathing (asthma etc.)"), o("neuro", "Neurological"), o("autoimmune", "Autoimmune"), o("digestive", "Digestive"), o("mental", "Mental health"), o("other", "Something else"), o("na", "Prefer not to say")] },
  { id: "H15N", chapter: "body", kind: "text", importance: "optional", area: "health", prompt: "Want to name it?", help: "Optional. Naming it lets your report use research on that specific condition.", showIf: is("H14", "yes"), placeholder: "e.g. prediabetes, PCOS, asthma", maxLength: 120 },
  { id: "H16", chapter: "body", kind: "single", importance: "conditional", area: "health", prompt: "Does it need ongoing treatment or monitoring?", showIf: is("H14", "yes"), options: [o("yes", "Yes"), o("no", "No"), o("unsure", "Not sure")] },
  { id: "H17", chapter: "body", kind: "scale", importance: "conditional", area: "health", prompt: "How much does it affect your everyday life?", showIf: is("H14", "yes"), ...agree("Not at all", "A great deal"), reverse: true },
  { id: "H18", chapter: "body", kind: "single", importance: "conditional", area: "health", prompt: "Is a doctor looking after it right now?", showIf: is("H14", "yes"), options: [o("yes", "Yes", 100), o("no", "No", 0), o("na", "Prefer not to say")] },
  { id: "H19", chapter: "body", kind: "multi", importance: "core", area: "health", prompt: "What would you most like to improve about your body?", help: "Pick up to three.", max: 3, exclusive: ["nothing"], options: [o("fitness", "Fitness"), o("strength", "Strength"), o("weight", "Weight"), o("energy", "Energy"), o("sleep", "Sleep"), o("mobility", "Mobility"), o("pain", "Pain"), o("nutrition", "Nutrition"), o("general", "General health"), o("nothing", "Nothing right now")] },

  // 07 · Your Drive
  { id: "P01", chapter: "drive", kind: "scale", importance: "core", area: "purpose", prompt: "Do you feel you know where you're heading in life?", ...agree() },
  { id: "P06", chapter: "drive", kind: "single", importance: "core", area: "purpose", prompt: "Are you learning or building new skills these days?", options: [o("consistent", "Yes, consistently", 100), o("occasional", "Now and then", 55), o("rarely", "Rarely", 20), o("no", "Not at the moment", 0)] },
  { id: "P08", chapter: "drive", kind: "scale", importance: "core", area: "purpose", prompt: "When you set yourself a goal, how often do you follow through?", ...agree("Rarely", "Almost always") },
  { id: "P09", chapter: "drive", kind: "multi", importance: "core", area: "purpose", prompt: "What usually stops you from reaching your goals?", help: "Pick any that apply.", exclusive: ["nothing"], options: [o("time", "Not enough time"), o("money", "Not enough money"), o("procrastination", "Procrastination"), o("fear", "Fear of failing"), o("clarity", "Not knowing what I want"), o("family", "Family responsibilities"), o("health", "Health"), o("discipline", "Discipline"), o("circumstances", "Things outside my control"), o("nothing", "Nothing really")] },
  { id: "P10", chapter: "drive", kind: "scale", importance: "core", area: "purpose", prompt: "Are you living up to your potential?", ...agree() },
  { id: "P14", chapter: "drive", kind: "scale", importance: "core", area: "purpose", prompt: "How much control do you feel you have over where your life goes?", ...agree("Very little", "A great deal") },
  { id: "P12", chapter: "drive", kind: "multi", importance: "core", area: "purpose", prompt: "What matters most to you in life?", help: "Pick up to five.", max: 5, options: [o("family", "Family"), o("freedom", "Financial freedom"), o("health", "Health"), o("love", "Love"), o("career", "Career success"), o("independence", "Independence"), o("knowledge", "Knowledge"), o("creativity", "Creativity"), o("spirituality", "Spirituality"), o("adventure", "Adventure"), o("recognition", "Recognition"), o("contribution", "Giving back"), o("peace", "Peace of mind")] },
  { id: "P13", chapter: "drive", kind: "single", importance: "core", area: "purpose", prompt: "Which would you regret most never achieving?", options: [o("freedom", "Financial independence"), o("career", "My career ambitions"), o("family", "My family goals"), o("growth", "Becoming who I could be"), o("experiences", "Meaningful experiences"), o("helping", "Helping others"), o("other", "Something else")] },

  // 08 · Your Future
  { id: "F01", chapter: "future", kind: "multi", importance: "core", prompt: "Which parts of your life do you most want to improve?", help: "Pick up to three.", max: 3, options: AREAS },
  { id: "F02", chapter: "future", kind: "single", importance: "core", prompt: "What's your single most important goal for the next 12 months?", options: [o("income", "Earn more"), o("career_change", "Change career"), o("business", "Start a business"), o("debt", "Reduce debt"), o("savings", "Build savings"), o("health", "Get healthier"), o("relationships", "Improve relationships"), o("education", "Further studies"), o("skills", "Build skills"), o("mind", "Feel better mentally"), o("other", "Something else")] },
  { id: "F03", chapter: "future", kind: "multi", importance: "core", prompt: "Five years from now, what would make you proud?", help: "Pick up to three.", max: 3, options: [o("freedom", "Financial independence"), o("leadership", "A leadership role"), o("business", "A successful business"), o("home", "Owning a home"), o("family", "A strong family life"), o("health", "Better health"), o("travel", "Travel and experiences"), o("fulfilment", "Feeling fulfilled"), o("contribution", "Making a difference")] },
  { id: "F03T", chapter: "future", kind: "text", importance: "optional", long: true, prompt: "Now say it in your own words — where do you want to be in five years?", help: "Optional, but this is what your roadmap gets built around. Be specific: money, work, family, places.", placeholder: "e.g. Head of Marketing, a 3BHK in Hyderabad, my daughter in a good school, weekends with my family…", maxLength: 600 },
  { id: "F04", chapter: "future", kind: "scale", importance: "core", prompt: "If your life stayed exactly as it is for the next five years, how would you feel?", ...agree("Very unhappy", "Perfectly happy") },
  { id: "F06", chapter: "future", kind: "single", importance: "core", prompt: "What feels like your biggest obstacle right now?", options: [o("money", "Money"), o("career", "Career"), o("health", "Health"), o("mind", "My mental state"), o("family", "Family responsibilities"), o("relationships", "Relationships"), o("direction", "Lack of direction"), o("time", "Lack of time"), o("opportunities", "Lack of opportunities"), o("nothing", "Nothing major")] },
  { id: "F07", chapter: "future", kind: "single", importance: "core", prompt: "How much time could you realistically put into changing things each week?", options: [o("<2", "Under 2 hours"), o("2-5", "2–5 hours"), o("5-10", "5–10 hours"), o("10-20", "10–20 hours"), o("20+", "More than 20 hours")] },
  { id: "F08", chapter: "future", kind: "scale", importance: "core", prompt: "How willing are you to make big changes to get there?", ...agree("Not willing", "Very willing") },
  { id: "F09", chapter: "future", kind: "multi", importance: "core", prompt: "What won't you compromise on along the way?", help: "Pick up to three.", max: 3, exclusive: ["nothing"], options: [o("health", "My health"), o("family", "Family time"), o("relationship", "My relationship"), o("security", "Financial security"), o("freedom", "Personal freedom"), o("balance", "Work-life balance"), o("values", "My values"), o("nothing", "Nothing specific")] },
  { id: "F10", chapter: "future", kind: "scale", importance: "core", prompt: "How comfortable are you with uncertainty and calculated risks?", ...agree("Very uncomfortable", "Very comfortable") },
  { id: "F12", chapter: "future", kind: "single", importance: "core", prompt: "How should Roomee talk to you?", options: [o("direct", "Direct and brutally honest"), o("supportive", "Supportive and encouraging"), o("analytical", "Analytical and data-driven"), o("mix", "A mix of these")] },
  { id: "F13", chapter: "future", kind: "text", importance: "optional", long: true, prompt: "Is there anything important about your life we haven't asked?", placeholder: "Anything you'd like your report to take into account…", maxLength: 800 },
];

export const QUESTION_BY_ID: Record<string, Question> = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

/** All answer IDs a question writes (a "numbers" group writes one per field). */
export function answerIds(q: Question): string[] {
  return q.kind === "numbers" ? q.fields.map((f) => f.id) : [q.id];
}

export function isVisible(q: Question, a: Answers): boolean {
  return !q.showIf || q.showIf(a);
}

export function visibleQuestions(a: Answers): Question[] {
  return QUESTIONS.filter((q) => isVisible(q, a));
}

export function isAnswered(q: Question, a: Answers): boolean {
  if (q.kind === "numbers") return q.fields.every((f) => f.optional || a[f.id] !== undefined);
  if (q.kind === "location") return typeof a.A04S === "string" && a.A04S !== "";
  const val = a[q.id];
  if (val === undefined || val === "") return false;
  if (Array.isArray(val)) return val.length > 0;
  return true;
}

/** Defaults applied before the questionnaire starts. */
export const DEFAULT_ANSWERS: Answers = { F12: "direct" };

export const SKIP = "__skip";

/** Every text answer — checked for explicit crisis wording before a report is written. */
export const FREE_TEXT_IDS = ["A01", "C02T", "H15N", "F03T", "F13"];

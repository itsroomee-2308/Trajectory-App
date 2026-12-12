/**
 * The Roomee questionnaire (v2).
 * Every answer the report may talk about must be asked here — the report can't mention anything else.
 */

export type Option = { value: string; label: string; score?: number };

export type Question =
  | { id: string; kind: "number"; label: string; help?: string; unit?: "₹" | "years" | "hours"; min: number; max: number; optional?: boolean; placeholder?: string }
  | { id: string; kind: "text"; label: string; help?: string; optional?: boolean; long?: boolean; placeholder?: string; maxLength?: number }
  | { id: string; kind: "select"; label: string; help?: string; options: Option[]; optional?: boolean }
  | { id: string; kind: "multi"; label: string; help?: string; options: Option[]; optional?: boolean }
  | { id: string; kind: "scale"; label: string; help?: string; low: string; high: string; steps: 5 | 10; optional?: boolean };

export type Section = { id: string; title: string; intro: string; questions: Question[] };

const AGREE5 = { low: "Strongly disagree", high: "Strongly agree", steps: 5 as const };
const FREQ = (good: "high" | "low"): Option[] => {
  const base = [
    { value: "never", label: "Never" },
    { value: "rarely", label: "Rarely" },
    { value: "sometimes", label: "Sometimes" },
    { value: "often", label: "Often" },
    { value: "always", label: "Almost always" },
  ];
  const scores = good === "high" ? [0, 25, 50, 80, 100] : [100, 80, 50, 25, 0];
  return base.map((o, i) => ({ ...o, score: scores[i] }));
};

export const INDUSTRIES: Option[] = [
  { value: "it_services", label: "IT services / consulting" },
  { value: "tech_product", label: "Tech product / startup / GCC" },
  { value: "bfsi", label: "Banking, finance, insurance, NBFC" },
  { value: "manufacturing", label: "Manufacturing / automotive / engineering" },
  { value: "pharma_health", label: "Pharma / healthcare" },
  { value: "retail_consumer", label: "Retail / consumer / e-commerce" },
  { value: "real_estate", label: "Real estate / infrastructure / construction" },
  { value: "education", label: "Education" },
  { value: "government", label: "Government / PSU" },
  { value: "media_other", label: "Media, creative or other" },
  { value: "none", label: "Not working / student" },
];

export const AREAS: Option[] = [
  { value: "career", label: "Career" },
  { value: "finance", label: "Money" },
  { value: "health", label: "Health" },
  { value: "mind", label: "Mental peace" },
  { value: "relationships", label: "Relationships" },
  { value: "purpose", label: "Purpose" },
];

export const SECTIONS: Section[] = [
  {
    id: "profile",
    title: "About you",
    intro: "The basics. These match you to people like you in national data.",
    questions: [
      { id: "firstName", kind: "text", label: "First name", optional: true, placeholder: "So the report can talk to you", maxLength: 40 },
      { id: "age", kind: "number", label: "Your age", unit: "years", min: 18, max: 90 },
      {
        id: "gender",
        kind: "select",
        label: "Gender",
        options: [
          { value: "male", label: "Male" },
          { value: "female", label: "Female" },
          { value: "nonbinary", label: "Non-binary" },
          { value: "na", label: "Prefer not to say" },
        ],
      },
      { id: "city", kind: "text", label: "City and state you live in", placeholder: "e.g. Pune, Maharashtra", maxLength: 80 },
      {
        id: "education",
        kind: "select",
        label: "Highest qualification",
        options: [
          { value: "school", label: "School" },
          { value: "diploma", label: "Diploma" },
          { value: "bachelors", label: "Bachelor's degree" },
          { value: "masters", label: "Master's degree / MBA" },
          { value: "doctorate", label: "Doctorate" },
        ],
      },
      { id: "profession", kind: "text", label: "Current job title or what you do", placeholder: "e.g. Senior Business Analyst", maxLength: 80 },
      {
        id: "status",
        kind: "select",
        label: "Work status",
        options: [
          { value: "student", label: "Student" },
          { value: "fulltime", label: "Employed full-time" },
          { value: "parttime", label: "Employed part-time" },
          { value: "self", label: "Self-employed / business" },
          { value: "unemployed", label: "Looking for work" },
          { value: "retired", label: "Retired" },
        ],
      },
      { id: "industry", kind: "select", label: "Industry", options: INDUSTRIES },
      {
        id: "dependents",
        kind: "select",
        label: "Do you financially support family members?",
        options: [
          { value: "none", label: "No" },
          { value: "partly", label: "Partly" },
          { value: "fully", label: "Yes, they depend on me" },
        ],
      },
    ],
  },
  {
    id: "career",
    title: "Career & work",
    intro: "Where your work is taking you, honestly.",
    questions: [
      { id: "experience", kind: "number", label: "Years of experience in your current field", unit: "years", min: 0, max: 60 },
      { id: "jobSatisfaction", kind: "scale", label: "I am satisfied with my current job", ...AGREE5 },
      { id: "growing", kind: "scale", label: "I am growing professionally", ...AGREE5 },
      {
        id: "learningHours",
        kind: "select",
        label: "Hours you spent learning a new skill in the last month",
        options: [
          { value: "0", label: "None", score: 0 },
          { value: "1-5", label: "1–5 hours", score: 35 },
          { value: "6-15", label: "6–15 hours", score: 70 },
          { value: "16+", label: "16+ hours", score: 100 },
        ],
      },
      {
        id: "planSwitch",
        kind: "select",
        label: "Do you plan to change jobs or career path in the next year?",
        options: [
          { value: "yes", label: "Yes" },
          { value: "no", label: "No" },
          { value: "unsure", label: "Not sure" },
        ],
      },
      {
        id: "workHours",
        kind: "select",
        label: "Hours you work in a typical week",
        options: [
          { value: "<40", label: "Under 40", score: 90 },
          { value: "40-50", label: "40–50", score: 80 },
          { value: "50-60", label: "50–60", score: 50 },
          { value: "60+", label: "60+", score: 20 },
        ],
      },
      { id: "workStress", kind: "scale", label: "My work leaves me stressed or drained", ...AGREE5 },
    ],
  },
  {
    id: "finance",
    title: "Money",
    intro: "Rough numbers are fine. These drive the money simulation.",
    questions: [
      { id: "income", kind: "number", label: "Your monthly take-home income", unit: "₹", min: 0, max: 10000000, placeholder: "e.g. 50000" },
      {
        id: "expenses",
        kind: "number",
        label: "Monthly essential spending (rent, food, bills, transport) — not counting EMIs",
        unit: "₹",
        min: 0,
        max: 10000000,
        placeholder: "e.g. 24000",
      },
      { id: "savings", kind: "number", label: "Total savings and investments today", unit: "₹", min: 0, max: 1000000000, placeholder: "0 if none" },
      { id: "debt", kind: "number", label: "Total loans you owe today (all loans, cards)", unit: "₹", min: 0, max: 1000000000, placeholder: "0 if none" },
      { id: "emi", kind: "number", label: "Total EMIs you pay every month today", unit: "₹", min: 0, max: 10000000, placeholder: "0 if none" },
      {
        id: "upcomingDebt",
        kind: "number",
        label: "New loans you expect to take on in the next 12 months (including family loans)",
        unit: "₹",
        min: 0,
        max: 1000000000,
        placeholder: "0 if none",
      },
      { id: "financialSecurity", kind: "scale", label: "I feel financially secure", ...AGREE5 },
      {
        id: "financialPlanning",
        kind: "select",
        label: "Are you actively planning for your financial future?",
        options: [
          { value: "yes", label: "Yes", score: 100 },
          { value: "somewhat", label: "Somewhat", score: 50 },
          { value: "no", label: "No", score: 0 },
        ],
      },
    ],
  },
  {
    id: "relationships",
    title: "Relationships",
    intro: "The people around you.",
    questions: [
      {
        id: "relationship",
        kind: "select",
        label: "Relationship status",
        options: [
          { value: "single", label: "Single" },
          { value: "relationship", label: "In a relationship" },
          { value: "married", label: "Married" },
          { value: "separated", label: "Separated / divorced" },
          { value: "widowed", label: "Widowed" },
        ],
      },
      { id: "relationshipYears", kind: "number", label: "How many years together? (if with a partner)", unit: "years", min: 0, max: 70, optional: true },
      { id: "supported", kind: "scale", label: "I feel emotionally supported in my personal life", ...AGREE5 },
      { id: "qualityTime", kind: "scale", label: "I spend enough quality time with the people I love", ...AGREE5 },
      { id: "relSatisfaction", kind: "scale", label: "I am satisfied with my romantic and family relationships", ...AGREE5 },
      {
        id: "crisisContacts",
        kind: "select",
        label: "How many people could you call at 2 a.m. in a crisis?",
        options: [
          { value: "0", label: "Nobody", score: 0 },
          { value: "1", label: "One", score: 45 },
          { value: "2-3", label: "Two or three", score: 80 },
          { value: "4+", label: "Four or more", score: 100 },
        ],
      },
    ],
  },
  {
    id: "mind",
    title: "Mind",
    intro: "How you're really doing.",
    questions: [
      { id: "wellbeing", kind: "scale", label: "Rate your mental wellbeing right now", low: "1 — Very poor", high: "10 — Excellent", steps: 10 },
      { id: "motivated", kind: "scale", label: "I feel motivated and optimistic about life", ...AGREE5 },
      { id: "anxious", kind: "select", label: "How often do you feel anxious, stressed or overwhelmed?", options: FREQ("low") },
      {
        id: "wellnessPractice",
        kind: "select",
        label: "How often do you do something for your mind (meditation, therapy, journaling, prayer)?",
        options: FREQ("high"),
      },
      {
        id: "sleep",
        kind: "select",
        label: "Average sleep per night",
        options: [
          { value: "<5", label: "Under 5 hours", score: 10 },
          { value: "5-6", label: "5–6 hours", score: 40 },
          { value: "6-7", label: "6–7 hours", score: 70 },
          { value: "7-9", label: "7–9 hours", score: 100 },
          { value: "9+", label: "More than 9 hours", score: 70 },
        ],
      },
    ],
  },
  {
    id: "health",
    title: "Body & habits",
    intro: "Optional questions are marked. Habits change the health forecast more than anything else.",
    questions: [
      {
        id: "exercise",
        kind: "select",
        label: "Days a week you exercise for 30+ minutes",
        options: [
          { value: "0", label: "None", score: 0 },
          { value: "1-2", label: "1–2 days", score: 45 },
          { value: "3-4", label: "3–4 days", score: 80 },
          { value: "5+", label: "5 or more", score: 100 },
        ],
      },
      { id: "diet", kind: "scale", label: "I eat a healthy, balanced diet", ...AGREE5 },
      {
        id: "smoking",
        kind: "select",
        label: "Do you smoke or use tobacco?",
        help: "Optional, but it changes your health forecast a lot.",
        optional: true,
        options: [
          { value: "no", label: "No", score: 100 },
          { value: "quit", label: "I quit", score: 80 },
          { value: "occasionally", label: "Occasionally", score: 45 },
          { value: "daily", label: "Daily", score: 0 },
        ],
      },
      {
        id: "alcohol",
        kind: "select",
        label: "How often do you drink alcohol?",
        optional: true,
        options: [
          { value: "never", label: "Never", score: 100 },
          { value: "occasionally", label: "Occasionally", score: 85 },
          { value: "weekly", label: "Weekly", score: 55 },
          { value: "daily", label: "Most days", score: 10 },
        ],
      },
      {
        id: "condition",
        kind: "text",
        label: "Any long-term health condition?",
        help: "Optional. e.g. diabetes, thyroid, ankylosing spondylitis. Leave blank if none.",
        optional: true,
        maxLength: 120,
      },
      {
        id: "conditionTreated",
        kind: "select",
        label: "If yes, is a doctor currently treating it?",
        optional: true,
        options: [
          { value: "yes", label: "Yes" },
          { value: "no", label: "No" },
          { value: "na", label: "No condition" },
        ],
      },
      {
        id: "physicalHealth",
        kind: "select",
        label: "Rate your physical health",
        options: [
          { value: "poor", label: "Poor", score: 10 },
          { value: "average", label: "Average", score: 50 },
          { value: "good", label: "Good", score: 80 },
          { value: "excellent", label: "Excellent", score: 100 },
        ],
      },
    ],
  },
  {
    id: "purpose",
    title: "Purpose",
    intro: "Direction is what turns effort into progress.",
    questions: [
      { id: "purposeSense", kind: "scale", label: "I have a clear sense of purpose in my life", ...AGREE5 },
      { id: "reflective", kind: "select", label: "How often do you reflect on your life or practise something spiritual?", options: FREQ("high") },
      { id: "potential", kind: "scale", label: "I am living up to my potential", ...AGREE5 },
      {
        id: "goalsActive",
        kind: "select",
        label: "Are you actively working toward a long-term goal?",
        options: [
          { value: "yes", label: "Yes", score: 100 },
          { value: "somewhat", label: "Somewhat", score: 50 },
          { value: "no", label: "No", score: 0 },
        ],
      },
    ],
  },
  {
    id: "future",
    title: "Your future",
    intro: "Your roadmap is built around these answers.",
    questions: [
      {
        id: "fiveYears",
        kind: "text",
        long: true,
        label: "Where do you want to be in 5 years?",
        placeholder: "Be specific: money, work, family, health, places…",
        maxLength: 600,
      },
      { id: "stuck", kind: "multi", label: "Where do you feel stuck?", options: AREAS, optional: true },
      { id: "improveFirst", kind: "select", label: "Which one area do you most want to change?", options: AREAS },
      {
        id: "anythingElse",
        kind: "text",
        long: true,
        optional: true,
        label: "Anything else about your life you want assessed?",
        maxLength: 800,
      },
    ],
  },
];

export const ALL_QUESTIONS: Question[] = SECTIONS.flatMap((s) => s.questions);

export type Answers = Record<string, string | number | string[] | undefined>;

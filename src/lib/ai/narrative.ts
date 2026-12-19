/**
 * The report Gemini writes. Gemini has a free hand on content: it may use its own knowledge,
 * name public sources, estimate figures and give its own probabilities.
 */

export type Forecast = { title: string; forecast: string; because: string; dataSays: string; chance: string };
export type AreaAnalysis = { score: number; verdict: string; analysis: string; versusPeers: string; strengths: string[]; risks: string[]; actions: string[] };
export type Phase = { name: string; timeframe: string; goal: string; actions: string[]; milestones: string[]; chanceOfSuccess: string; whatCouldDerailIt: string };
export type Odds = { outcome: string; ifNothingChanges: string; withTheRoadmap: string; why: string };

export type Insight = { title: string; detail: string; area: string };
export type Connection = { from: string; to: string; title: string; explanation: string; lever: string };

export type Narrative = {
  identityName: string;
  identityLine: string;
  topInsights: Insight[];
  connections: Connection[];
  trajectoryTitle: string;
  secondaryInfluences: string[];
  headline: string;
  outlook: string;
  areas: { career: AreaAnalysis; finance: AreaAnalysis; health: AreaAnalysis; mind: AreaAnalysis; relationships: AreaAnalysis; purpose: AreaAnalysis };
  shortTerm: Forecast[];
  midTerm: Forecast[];
  longTerm: Forecast[];
  oldAge: string;
  worstCase: string;
  bestCaseWithoutChange: string;
  probabilities: Odds[];
  hardTruths: string[];
  careerDeepDive: { roleOutlook: string; skillsToAdd: string[]; targetRoles: string[]; payBenchmark: string };
  moneyDeepDive: { debtPlan: string; savingsPlan: string; investingPlan: string; monthlyBudget: string };
  healthDeepDive: { keyRisks: string; conditionNotes: string; dailyHabits: string[]; checkups: string[] };
  mindAndRelationships: { mind: string; relationships: string; purpose: string };
  roadmap: Phase[];
  realisticTimeline: { oneYear: string; twoToThreeYears: string; fiveYears: string; sevenToTenYears: string };
  keyTakeaways: string[];
  closing: string;
  sourcesReferred: string[];
  explicitSelfHarmIntent: boolean;
};

const str = (description: string) => ({ type: "string", description });
// Counts go in descriptions, not minItems/maxItems: large schemas with many constraints can be rejected by the API.
const strArr = (description: string, min = 1, max = 8) => ({ type: "array", items: { type: "string" }, description: `${description} (${min}–${max} items)` });

const area = {
  type: "object",
  properties: {
    score: { type: "integer", description: "Copy the 0–100 score Roomee computed for this area." },
    verdict: str("One blunt sentence: the truth about this area of their life right now."),
    analysis: str("A deep, specific paragraph (90–160 words) on where this area stands and why, using their exact answers and what you know about people in their situation."),
    versusPeers: str("How they compare with people like them (age, city, profession, income), with concrete figures from public data or your knowledge, naming the source."),
    strengths: strArr("What is genuinely working in this area (can be empty only if truly nothing).", 0, 4),
    risks: strArr("The specific risks building up in this area.", 1, 5),
    actions: strArr("The most useful concrete actions for this area, specific to them, with numbers where useful.", 2, 4),
  },
  required: ["score", "verdict", "analysis", "versusPeers", "strengths", "risks", "actions"],
};

const forecast = {
  type: "object",
  properties: {
    title: str("Blunt 3–8 word headline."),
    forecast: str("What will likely happen, in 2–4 blunt, specific sentences."),
    because: str("Why: their own answers that drive it. Start with 'Because you'."),
    dataSays: str("The public evidence behind it: a figure or finding with its source (e.g. 'PLFS 2025: urban youth unemployment ~15%'). Use the Roomee data library where it fits, otherwise your own knowledge of public data."),
    chance: str("Rough likelihood, e.g. '60–70%' or 'High'."),
  },
  required: ["title", "forecast", "because", "dataSays", "chance"],
};

export const NARRATIVE_SCHEMA = {
  type: "object",
  properties: {
    explicitSelfHarmIntent: {
      type: "boolean",
      description: "true ONLY if the free-text answers state an explicit current intent or plan to self-harm or end their life. Feeling low, stuck, hopeless or purposeless is false.",
    },
    identityName: str("A memorable trajectory identity for this person in 2–4 words starting with 'The', e.g. 'The Disciplined Builder', 'The Overstretched Provider', 'The Restless Specialist'. Honest, not flattering, never insulting."),
    identityLine: str("One sentence explaining the identity name, using their own situation."),
    topInsights: {
      type: "array",
      description: "Exactly 3 of the most important, non-obvious insights about this life — things they probably haven't connected themselves. (3 items)",
      items: { type: "object", properties: { title: str("Short punchy title, 4–9 words."), detail: str("2–3 sentences with their specifics and a number."), area: { ...{ type: "string", enum: ["career", "finance", "health", "mind", "relationships", "purpose"] }, description: "The area it is mainly about." } }, required: ["title", "detail", "area"] },
    },
    connections: {
      type: "array",
      description: "How the areas of THIS person's life influence each other — cause and effect chains, e.g. long hours → no exercise → prediabetes risk → medical costs → money. Only real links from their answers. (3–5 items)",
      items: {
        type: "object",
        properties: {
          from: { ...{ type: "string", enum: ["career", "finance", "health", "mind", "relationships", "purpose"] }, description: "The area doing the influencing." },
          to: { ...{ type: "string", enum: ["career", "finance", "health", "mind", "relationships", "purpose"] }, description: "The area being influenced." },
          title: str("Short label for the link, 3–7 words."),
          explanation: str("2–3 sentences: how one drives the other in their life, with their numbers."),
          lever: str("One sentence: the single change that breaks or strengthens this link."),
        },
        required: ["from", "to", "title", "explanation", "lever"],
      },
    },
    trajectoryTitle: str("The life trajectory in 2–5 words, e.g. 'Stagnation → Financial collapse risk'."),
    secondaryInfluences: strArr("2–4 secondary forces shaping the trajectory.", 1, 4),
    headline: str("One brutally honest sentence summing up where this life is heading."),
    outlook: str("A paragraph (80–140 words): the overall outlook for the next 5 years."),
    areas: {
      type: "object",
      properties: { career: area, finance: area, health: area, mind: area, relationships: area, purpose: area },
      required: ["career", "finance", "health", "mind", "relationships", "purpose"],
    },
    shortTerm: { type: "array", items: forecast, description: "Next 1–3 years if nothing changes, across all areas. (4–7 items)" },
    midTerm: { type: "array", items: forecast, description: "3–7 years if nothing changes. (3–6 items)" },
    longTerm: { type: "array", items: forecast, description: "7–15 years if nothing changes. (3–5 items)" },
    oldAge: str("A paragraph on their retirement years if nothing changes."),
    worstCase: str("A paragraph: a realistic worst-case chain of events."),
    bestCaseWithoutChange: str("A paragraph: the best realistic outcome if they change nothing."),
    probabilities: {
      type: "array",
      description: "Odds across ALL areas (money, career, health, mind, relationships, purpose). Use Roomee's simulated money odds where given; estimate the rest. (6–10 items)",
      items: {
        type: "object",
        properties: { outcome: str("The outcome."), ifNothingChanges: str("e.g. '70–80%'."), withTheRoadmap: str("e.g. '25–35%'."), why: str("One line: the main driver.") },
        required: ["outcome", "ifNothingChanges", "withTheRoadmap", "why"],
      },
    },
    hardTruths: strArr("3–5 hard truths, one sentence each.", 3, 5),
    careerDeepDive: {
      type: "object",
      properties: {
        roleOutlook: str("A paragraph on the outlook for their specific role and industry in India over the next 5–10 years, including AI's impact."),
        skillsToAdd: strArr("Specific skills, tools or certifications to add, in priority order.", 3, 6),
        targetRoles: strArr("Specific roles they could realistically move into, with typical pay ranges in their city.", 2, 5),
        payBenchmark: str("What people in their role, experience and city typically earn, and where they stand."),
      },
      required: ["roleOutlook", "skillsToAdd", "targetRoles", "payBenchmark"],
    },
    moneyDeepDive: {
      type: "object",
      properties: {
        debtPlan: str("A specific plan for their loans, with rupee amounts and order."),
        savingsPlan: str("Emergency fund plan with target amount and timeline."),
        investingPlan: str("When and how to start investing (strategies, not specific funds)."),
        monthlyBudget: str("A suggested monthly split of their take-home pay in rupees."),
      },
      required: ["debtPlan", "savingsPlan", "investingPlan", "monthlyBudget"],
    },
    healthDeepDive: {
      type: "object",
      properties: {
        keyRisks: str("Their main health risks for their age, habits and conditions, with evidence."),
        conditionNotes: str("If they named a condition: what the evidence says about how it progresses and what changes its course. Otherwise, risks typical for their profile."),
        dailyHabits: strArr("Specific daily habits to build.", 3, 6),
        checkups: strArr("Tests or specialists to see, and how often.", 2, 5),
      },
      required: ["keyRisks", "conditionNotes", "dailyHabits", "checkups"],
    },
    mindAndRelationships: {
      type: "object",
      properties: {
        mind: str("A paragraph addressing their mental state directly, including anything they wrote."),
        relationships: str("A paragraph on their relationships and what to do."),
        purpose: str("A paragraph on purpose and direction, tied to their 5-year goal."),
      },
      required: ["mind", "relationships", "purpose"],
    },
    roadmap: {
      type: "array",
      description: "A phased roadmap to THEIR 5-year goal, specific to their profession, city, money and health. (4–6 items)",
      items: {
        type: "object",
        properties: {
          name: str("Phase name."),
          timeframe: str("e.g. 'Months 0–6'."),
          goal: str("What this phase achieves."),
          actions: strArr("Specific actions, with numbers where useful.", 3, 7),
          milestones: strArr("Measurable milestones.", 1, 4),
          chanceOfSuccess: str("Likelihood if followed, e.g. '70%'."),
          whatCouldDerailIt: str("The biggest risk to this phase."),
        },
        required: ["name", "timeframe", "goal", "actions", "milestones", "chanceOfSuccess", "whatCouldDerailIt"],
      },
    },
    realisticTimeline: {
      type: "object",
      properties: {
        oneYear: str("Where they can realistically be in 1 year on the roadmap, with odds."),
        twoToThreeYears: str("In 2–3 years, with odds."),
        fiveYears: str("In 5 years, with odds."),
        sevenToTenYears: str("In 7–10 years, with odds."),
      },
      required: ["oneYear", "twoToThreeYears", "fiveYears", "sevenToTenYears"],
    },
    keyTakeaways: strArr("4–6 key takeaways.", 4, 6),
    closing: str("One or two punchy closing sentences."),
    sourcesReferred: strArr("Public sources you drew on (names and years), e.g. 'PLFS 2025 (MoSPI)', 'NFHS-5'.", 1, 15),
  },
  required: [
    "explicitSelfHarmIntent",
    "identityName",
    "identityLine",
    "topInsights",
    "connections",
    "trajectoryTitle",
    "secondaryInfluences",
    "headline",
    "outlook",
    "areas",
    "shortTerm",
    "midTerm",
    "longTerm",
    "oldAge",
    "worstCase",
    "bestCaseWithoutChange",
    "probabilities",
    "hardTruths",
    "careerDeepDive",
    "moneyDeepDive",
    "healthDeepDive",
    "mindAndRelationships",
    "roadmap",
    "realisticTimeline",
    "keyTakeaways",
    "closing",
    "sourcesReferred",
  ],
};

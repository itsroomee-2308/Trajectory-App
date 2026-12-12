/** The shape of the words the LLM writes for a report. Numbers stay in the engine's Analysis. */

export type Bullet = { title: string; forecast: string; because: string; dataIds: string[] };
export type Phase = { name: string; timeframe: string; focus: string; actions: string[]; outcome: string };

export type Narrative = {
  headline: string;
  outlook: string;
  currentState: { career: string; finance: string; health: string; mind: string; relationships: string; purpose: string };
  shortTerm: Bullet[];
  midTerm: Bullet[];
  longTerm: Bullet[];
  oldAge: string;
  worstCase: string;
  bestCase: string;
  hardTruths: string[];
  roadmap: Phase[];
  closing: string;
};

export function narrativeSchema(dataIds: string[]) {
  const bullet = {
    type: "object",
    properties: {
      title: { type: "string", description: "3–7 word blunt headline for this forecast." },
      forecast: { type: "string", description: "The forecast in 1–2 blunt sentences, second person." },
      because: { type: "string", description: "Why: the user's own answers that drive it, in one sentence starting with 'Because you'." },
      dataIds: {
        type: "array",
        description: "IDs of the public data points that back this forecast (0–2). Only IDs from the list given.",
        items: { type: "string", enum: dataIds.length ? dataIds : ["none"] },
        maxItems: 2,
      },
    },
    required: ["title", "forecast", "because", "dataIds"],
  };
  const bullets = (min: number, max: number) => ({ type: "array", items: bullet, minItems: min, maxItems: max });
  const str = (description: string) => ({ type: "string", description });
  return {
    type: "object",
    properties: {
      headline: str("One blunt sentence naming where this life is heading."),
      outlook: str("2–3 blunt sentences on the overall outlook for the next 3–5 years."),
      currentState: {
        type: "object",
        properties: {
          career: str("2–3 sentences on where their career stands today."),
          finance: str("2–3 sentences on where their money stands today."),
          health: str("2–3 sentences on their physical health today."),
          mind: str("2–3 sentences on their mental state today."),
          relationships: str("2–3 sentences on their relationships today."),
          purpose: str("2–3 sentences on purpose and direction today."),
        },
        required: ["career", "finance", "health", "mind", "relationships", "purpose"],
      },
      shortTerm: bullets(3, 5),
      midTerm: bullets(2, 4),
      longTerm: bullets(2, 3),
      oldAge: str("2–3 sentences: retirement years if nothing changes."),
      worstCase: str("2–3 sentences: a realistic worst case, as a chain of events."),
      bestCase: str("1–2 sentences: the best case WITHOUT any change."),
      hardTruths: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 3, description: "Three hard truths, one sentence each." },
      roadmap: {
        type: "array",
        minItems: 3,
        maxItems: 5,
        items: {
          type: "object",
          properties: {
            name: str("Phase name, e.g. 'Reset and take control'."),
            timeframe: str("e.g. 'Months 0–6'."),
            focus: str("One line: what this phase is about."),
            actions: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 5 },
            outcome: str("One sentence: what success looks like at the end of the phase."),
          },
          required: ["name", "timeframe", "focus", "actions", "outcome"],
        },
      },
      closing: str("One or two punchy sentences: not doomed, but the clock is running."),
    },
    required: ["headline", "outlook", "currentState", "shortTerm", "midTerm", "longTerm", "oldAge", "worstCase", "bestCase", "hardTruths", "roadmap", "closing"],
  };
}

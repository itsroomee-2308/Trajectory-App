import { QUESTIONS, SKIP, STATES, isVisible, type Answers } from "./questions";

/** The few answers a report can't be built without. Everything else can be skipped. */
export const REQUIRED_IDS = ["A02", "A04S", "C01"];

/**
 * Keeps only valid answers to questions the person could actually see, in the right shape.
 * Returns the cleaned answers and any required answers that are missing.
 */
export function cleanAnswers(raw: Record<string, unknown>): { answers: Answers; missing: string[] } {
  const answers: Answers = {};
  const take = (id: string, v: unknown) => {
    if (v === SKIP) answers[id] = SKIP;
    else if (v !== undefined && v !== null && v !== "") return true;
    return false;
  };
  const num = (v: unknown, min: number, max: number) => {
    const n = typeof v === "number" ? v : Number(v);
    return Number.isFinite(n) && n >= min && n <= max ? n : undefined;
  };
  // Two passes, because whether a question shows depends on earlier answers.
  for (let pass = 0; pass < 2; pass++) {
    for (const q of QUESTIONS) {
      if (!isVisible(q, answers)) {
        if (q.kind === "numbers") q.fields.forEach((f) => delete answers[f.id]);
        else delete answers[q.id];
        continue;
      }
      if (q.kind === "numbers") {
        for (const f of q.fields) if (take(f.id, raw[f.id])) { const n = num(raw[f.id], f.min, f.max); if (n !== undefined) answers[f.id] = n; }
      } else if (q.kind === "number") {
        if (take(q.id, raw[q.id])) { const n = num(raw[q.id], q.field.min, q.field.max); if (n !== undefined) answers[q.id] = n; }
      } else if (q.kind === "scale") {
        if (take(q.id, raw[q.id])) { const n = num(raw[q.id], 1, q.steps); if (n !== undefined) answers[q.id] = Math.round(n); }
      } else if (q.kind === "single") {
        if (take(q.id, raw[q.id]) && typeof raw[q.id] === "string" && q.options.some((o) => o.value === raw[q.id])) answers[q.id] = raw[q.id] as string;
      } else if (q.kind === "multi") {
        if (take(q.id, raw[q.id])) {
          let vals = (Array.isArray(raw[q.id]) ? (raw[q.id] as unknown[]) : [raw[q.id]]).map(String).filter((x) => q.options.some((o) => o.value === x));
          vals = Array.from(new Set(vals)).slice(0, q.max ?? q.options.length);
          if (vals.length) answers[q.id] = vals;
        }
      } else if (q.kind === "location") {
        if (typeof raw.A04S === "string" && STATES.includes(raw.A04S)) answers.A04S = raw.A04S;
        if (typeof raw.A04C === "string" && raw.A04C.trim()) answers.A04C = raw.A04C.trim().slice(0, 60);
      } else if (q.kind === "text") {
        if (take(q.id, raw[q.id]) && typeof raw[q.id] === "string") answers[q.id] = (raw[q.id] as string).trim().slice(0, q.maxLength);
      }
    }
  }
  const missing = REQUIRED_IDS.filter((id) => answers[id] === undefined || answers[id] === SKIP);
  return { answers, missing };
}

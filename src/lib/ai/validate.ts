import type { Narrative } from "./narrative";

/**
 * Checks the LLM's words against the engine's analysis.
 * - Percentages and rupee amounts must appear in the input.
 * - Other large numbers must appear in the input.
 * - Banned topics and phrases are rejected.
 */

const BANNED: { re: RegExp; why: string }[] = [
  { re: /\bsuicid/i, why: "mentions suicide" },
  { re: /\bself[- ]?harm/i, why: "mentions self-harm" },
  { re: /\bkill (your|him|her)self\b/i, why: "mentions self-harm" },
  { re: /\b(end|take) your (own )?life\b/i, why: "mentions suicide" },
  { re: /\b(your )?(mother|father|mom|dad|parents?|partner|wife|husband|girlfriend|boyfriend) (will|could|may|might) die\b/i, why: "forecasts a family member's death" },
  { re: /\bdeath of your (mother|father|mom|dad|parents?|partner|wife|husband)\b/i, why: "forecasts a family member's death" },
  { re: /\bguarantee/i, why: "promises certainty" },
  { re: /\bAI doesn'?t lie\b/i, why: "misleading claim" },
  { re: /\b(lazy|loser|pathetic|worthless)\b/i, why: "insults the person" },
  { re: /\b(bitcoin|crypto(currency)?|dogecoin)\b/i, why: "names a speculative product" },
  { re: /\byou (have|suffer from) (depression|anxiety disorder|bipolar)\b/i, why: "diagnoses" },
];

export function narrativeText(n: Narrative): string {
  const parts: string[] = [n.headline, n.outlook, ...Object.values(n.currentState), n.oldAge, n.worstCase, n.bestCase, ...n.hardTruths, n.closing];
  for (const b of [...n.shortTerm, ...n.midTerm, ...n.longTerm]) parts.push(b.title, b.forecast, b.because);
  for (const p of n.roadmap) parts.push(p.name, p.timeframe, p.focus, ...p.actions, p.outcome);
  return parts.join("\n");
}

const norm = (s: string) => String(parseFloat(s.replace(/,/g, "")));

function numberSet(text: string): Set<string> {
  const set = new Set<string>();
  for (const m of text.matchAll(/\d[\d,]*(?:\.\d+)?/g)) set.add(norm(m[0]));
  return set;
}

/** Numbers that appear as percentages in the text, including both ends of ranges like "20–30%". */
function percentSet(text: string): Set<string> {
  const set = new Set<string>();
  for (const m of text.matchAll(/(\d+(?:\.\d+)?)(?:\s?[–-]\s?(\d+(?:\.\d+)?))?\s?%/g)) {
    set.add(norm(m[1]));
    if (m[2]) set.add(norm(m[2]));
  }
  for (const m of text.matchAll(/(?:under|over) (\d+)%/g)) set.add(norm(m[1]));
  return set;
}

/** Numbers that appear as rupee amounts ("₹26,200", "₹13.0 lakh"). */
function moneySet(text: string): Set<string> {
  const set = new Set<string>();
  for (const m of text.matchAll(/₹\s?(\d[\d,]*(?:\.\d+)?)/g)) set.add(norm(m[1]));
  for (const m of text.matchAll(/(\d[\d,]*(?:\.\d+)?)\s?(?:lakh|crore)/gi)) set.add(norm(m[1]));
  return set;
}

export type Check = { ok: boolean; issues: string[] };

export function validateNarrative(n: Narrative, allowedText: string, allowedDataIds: string[]): Check {
  const issues: string[] = [];
  const text = narrativeText(n);
  const allowed = numberSet(allowedText);
  const allowedPct = percentSet(allowedText);
  const allowedMoney = moneySet(allowedText);

  for (const { re, why } of BANNED) {
    const m = text.match(re);
    if (m) issues.push(`Contains "${m[0]}" (${why}).`);
  }

  const re = /(₹\s?)?(\d[\d,]*(?:\.\d+)?)(\s?(?:%|percent|lakh|crore|L\b|Cr\b))?/gi;
  for (const m of text.matchAll(re)) {
    const raw = m[2];
    const v = norm(raw);
    const num = parseFloat(v);
    const after = text.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 6);
    const isPct = /%|percent/i.test(m[3] ?? "") || /^[–-]\d+\s?%/.test(after);
    const isMoney = !!m[1] || /lakh|crore|L\b|Cr\b/i.test(m[3] ?? "") || /^[–-]\d+(\.\d+)?\s?(lakh|crore)/i.test(after);
    if (isPct || isMoney) {
      const ok = isPct ? allowedPct.has(v) : allowedMoney.has(v);
      if (!ok) issues.push(`Uses ${isPct ? "a percentage" : "an amount"} not in the analysis: "${m[0].trim()}".`);
      continue;
    }
    // Plain numbers: durations, ages, counts. Large unfamiliar numbers must come from the input.
    if (num <= 24 || (num >= 1900 && num <= 2100) || [30, 35, 40, 45, 50, 55, 60, 65, 70, 90, 100, 150, 180].includes(num)) continue;
    if (!allowed.has(v)) issues.push(`Uses a number not in the analysis: "${raw}".`);
  }

  for (const b of [...n.shortTerm, ...n.midTerm, ...n.longTerm]) {
    for (const id of b.dataIds) if (!allowedDataIds.includes(id)) issues.push(`Unknown data point "${id}".`);
    b.dataIds = b.dataIds.filter((id) => allowedDataIds.includes(id));
  }

  return { ok: issues.length === 0, issues: Array.from(new Set(issues)).slice(0, 12) };
}

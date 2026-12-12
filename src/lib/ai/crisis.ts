/**
 * Crisis keywords: explicit intent to self-harm or end one's life, in English and Hinglish.
 * Low mood, "stuck", "pointless", "no purpose" do NOT match — those people get the full report.
 * Gemini also flags explicit intent in the same call that writes the report (no extra quota used).
 */
const EXPLICIT = [
  /\b(kill|hurt|harm|cut) (myself|my self)\b/i,
  /\b(end|take) (my|my own) life\b/i,
  /\bsuicid(e|al)\b/i,
  /\bwant(ing)? to die\b/i,
  /\bdon'?t want to (live|be alive)\b/i,
  /\bbetter off dead\b/i,
  /\b(khudkushi|aatmhatya|atmahatya)\b/i,
  /\bmar(na|ne) (chahta|chahti)\b/i,
  /\bjeena nahi(n)? chahta\b/i,
];

export function keywordCrisis(texts: string[]): boolean {
  return texts.some((t) => EXPLICIT.some((re) => re.test(t)));
}

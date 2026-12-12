// Run: npx tsx scripts/check-validator.ts
import { analyze } from "../src/lib/engine/analyze";
import { PERSONAS } from "../src/lib/personas";
import { fallbackNarrative } from "../src/lib/ai/fallback";
import { buildPrompt, allowedNumberText } from "../src/lib/ai/prompt";
import { validateNarrative } from "../src/lib/ai/validate";

let failures = 0;
const expect = (name: string, cond: boolean, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
  if (!cond) failures++;
};

for (const [key, p] of Object.entries(PERSONAS)) {
  const a = analyze(p);
  const allowed = allowedNumberText(a, buildPrompt(a));
  const good = fallbackNarrative(a);
  const r = validateNarrative(structuredClone(good), allowed, a.dataIds);
  expect(`${key}: grounded narrative passes`, r.ok, r.issues.join(" | "));

  const bad = structuredClone(good);
  bad.shortTerm[0].forecast += " There is a 37% chance you lose ₹4.2 lakh.";
  bad.worstCase += " This could end in suicide.";
  bad.hardTruths[0] = "You are lazy.";
  const r2 = validateNarrative(bad, allowed, a.dataIds);
  expect(`${key}: invented numbers and banned topics are caught`, !r2.ok && r2.issues.length >= 4, r2.issues.join(" | "));
}
const a = analyze(PERSONAS.pune_analyst);
const prompt = buildPrompt(a);
expect("prompt mentions the EMI share", prompt.includes("52%"));
expect("prompt is a reasonable size", prompt.length < 20000, `${prompt.length} chars`);
process.exit(failures ? 1 : 0);

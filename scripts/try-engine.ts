import { analyze } from "../src/lib/engine/analyze";
import { PERSONAS } from "../src/lib/personas";
import { cleanAnswers } from "../src/lib/clean-answers";
import { buildPrompt } from "../src/lib/ai/prompt";
for (const [k, p] of Object.entries(PERSONAS)) {
  const { answers, missing } = cleanAnswers(p as Record<string, unknown>);
  const dropped = Object.keys(p).filter((x) => !(x in answers));
  const t = Date.now();
  const a = analyze(answers);
  console.log("\n==", k, `${Date.now() - t}ms`, "missing", missing, "dropped", dropped);
  console.log(a.scores, "overall", a.overall, "strongest", a.strongest, "priority", a.priority);
  console.log(Object.fromEntries(Object.entries(a.areas).map(([x, r]) => [x, Math.round(r.confidence * 100)])));
  console.log(a.trajectory.summary, a.flags);
  console.log("emi", a.money.emiShareNowText, "->", a.money.emiShareNextText, "surplus", Math.round(a.money.monthlySurplusNext), "months", a.money.savingsMonths.toFixed(1));
  for (const o of a.odds) console.log(" ", o.outcome, "|", o.noChange, "->", o.roadmap, "|", o.driver);
  if (a.sims) console.log(" NW nc", a.sims.noChange.netWorthMedian.map((v) => Math.round(v / 1e4) / 10).join(","), "\n NW rm", a.sims.roadmap.netWorthMedian.map((v) => Math.round(v / 1e4) / 10).join(","));
  for (const l of a.levers) console.log(" L:", l.title, "=>", l.effect);
  if (k === "struggling_freelancer") console.log(buildPrompt(a, answers).slice(0, 2500));
}

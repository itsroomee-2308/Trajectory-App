import { analyze } from "../src/lib/engine/analyze";
import { PERSONAS } from "../src/lib/personas";
for (const [k, p] of Object.entries(PERSONAS)) {
  const t = Date.now();
  const a = analyze(p);
  console.log("\n==", k, `${Date.now() - t}ms`);
  console.log(a.scores, "overall", a.overall);
  console.log(a.trajectory);
  console.log("emi", a.money.emiShareNowText, "->", a.money.emiShareNextText, "surplus", Math.round(a.money.monthlySurplusNext));
  for (const o of a.odds) console.log(" ", o.outcome, "|", o.noChange, "->", o.roadmap, "|", o.driver);
  console.log(" NW median nc", a.sims.noChange.netWorthMedian.map(v=>Math.round(v/1e5*10)/10).join(","));
  console.log(" NW median rm", a.sims.roadmap.netWorthMedian.map(v=>Math.round(v/1e5*10)/10).join(","));
  for (const l of a.levers) console.log(" L:", l.title, "=>", l.effect);
}

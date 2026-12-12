"use client";

import { CartesianGrid, Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, LabelList } from "recharts";
import { inr } from "@/lib/engine/util";

// Validated pair (light & dark, CVD-safe with labels): roadmap teal, no-change coral.
export const C_ROADMAP = "#12937a";
export const C_NOCHANGE = "#c2614c";
const GRID = "#e6e4dc";
const AXIS = "#6b7280";

export function LifeRadar({ data }: { data: { area: string; score: number }[] }) {
  return (
    <div className="h-72 w-full" role="img" aria-label={`Life scores: ${data.map((d) => `${d.area} ${d.score}`).join(", ")}`}>
      <ResponsiveContainer>
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke={GRID} />
          <PolarAngleAxis dataKey="area" tick={{ fill: "#17202d", fontSize: 12, fontWeight: 600 }} />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <Radar dataKey="score" stroke={C_ROADMAP} strokeWidth={2} fill={C_ROADMAP} fillOpacity={0.14} dot={{ r: 4, fill: C_ROADMAP, stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false} />
          <Tooltip formatter={(v) => [`${v} / 100`, "Score"]} contentStyle={{ borderRadius: 10, border: "1px solid #e6e4dc", fontSize: 13 }} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TwoFutures({ noChange, roadmap }: { noChange: number[]; roadmap: number[] }) {
  const rows = noChange.map((v, i) => ({ year: i === 0 ? "Now" : `Yr ${i}`, noChange: Math.round(v), roadmap: Math.round(roadmap[i]) }));
  const last = rows.length - 1;
  const endLabel = (key: "noChange" | "roadmap", color: string) =>
    function EndLabel(props: { x?: number | string; y?: number | string; index?: number; value?: unknown }) {
      if (props.index !== last) return null;
      return (
        <text x={Number(props.x) + 8} y={Number(props.y) + 4} fill="#17202d" fontSize={12} fontWeight={600}>
          <tspan fill={color}>●</tspan> {key === "roadmap" ? "Roadmap" : "No change"} · {inr(Number(props.value))}
        </text>
      );
    };
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-4 text-sm text-navy-700">
        <span className="inline-flex items-center gap-2">
          <span className="h-0.5 w-6 rounded" style={{ background: C_NOCHANGE }} /> If nothing changes
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-0.5 w-6 rounded" style={{ background: C_ROADMAP }} /> If you follow the roadmap
        </span>
      </div>
      <div className="h-72 w-full" role="img" aria-label="Median net worth over 10 years, with and without the roadmap">
        <ResponsiveContainer>
          <LineChart data={rows} margin={{ top: 10, right: 170, bottom: 0, left: 10 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey="year" tick={{ fill: AXIS, fontSize: 12 }} tickLine={false} axisLine={{ stroke: GRID }} />
            <YAxis tickFormatter={(v) => inr(v).replace(".0 ", " ")} tick={{ fill: AXIS, fontSize: 12 }} tickLine={false} axisLine={false} width={84} />
            <Tooltip
              formatter={(v, name) => [inr(Number(v)), name === "roadmap" ? "Roadmap" : "No change"]}
              contentStyle={{ borderRadius: 10, border: "1px solid #e6e4dc", fontSize: 13 }}
            />
            <Line type="monotone" dataKey="noChange" stroke={C_NOCHANGE} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false}>
              <LabelList dataKey="noChange" content={endLabel("noChange", C_NOCHANGE)} />
            </Line>
            <Line type="monotone" dataKey="roadmap" stroke={C_ROADMAP} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false}>
              <LabelList dataKey="roadmap" content={endLabel("roadmap", C_ROADMAP)} />
            </Line>
          </LineChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-2 text-sm text-navy-500">
        <summary className="cursor-pointer">Show as a table</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr>
              <th className="py-1">Year</th>
              <th>No change</th>
              <th>Roadmap</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.year} className="border-t border-navy/5">
                <td className="py-1">{r.year}</td>
                <td>{inr(r.noChange)}</td>
                <td>{inr(r.roadmap)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

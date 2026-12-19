"use client";

import type { AreaId, Band } from "@/lib/engine/score";
import type { ChapterId } from "@/lib/questions";
import { CHAPTER_TINT, ChapterIcon } from "@/components/journey/Art";

export type Writer = { source: string; model?: string; reason?: string; detail?: string };
export const AREAS: AreaId[] = ["career", "finance", "health", "mind", "relationships", "purpose"];
export const AREA_CHAPTER: Record<AreaId, ChapterId> = { career: "work", finance: "money", health: "body", mind: "mind", relationships: "people", purpose: "drive" };

export const bandStyle: Record<Band, { chip: string; label: string; bar: string }> = {
  green: { chip: "bg-mint text-teal-800", label: "On track", bar: "#12937a" },
  amber: { chip: "bg-amber-soft text-amber-700", label: "Watch", bar: "#c98a1b" },
  red: { chip: "bg-red-soft text-red-700", label: "Needs change", bar: "#c2614c" },
};

export const has = (s?: string | string[]) => (Array.isArray(s) ? s.filter(Boolean).length > 0 : !!s && s.trim().length > 0);

export function Card({ children, className = "", tone = "bg-white border-navy/5" }: { children: React.ReactNode; className?: string; tone?: string }) {
  return <div className={`rounded-3xl border p-5 sm:p-6 ${tone} ${className}`}>{children}</div>;
}

export function Kicker({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <p className={`text-xs font-semibold uppercase tracking-[0.14em] text-teal-700 ${className}`}>{children}</p>;
}

export function TabTitle({ kicker, title, intro }: { kicker: string; title: string; intro?: string }) {
  return (
    <div className="mb-6">
      <Kicker>{kicker}</Kicker>
      <h2 className="mt-1 text-3xl font-extrabold">{title}</h2>
      {intro && <p className="mt-2 max-w-2xl leading-relaxed text-navy-500">{intro}</p>}
    </div>
  );
}

export function Bullets({ items, className = "" }: { items?: string[]; className?: string }) {
  if (!items || !has(items)) return null;
  return (
    <ul className={`space-y-2 ${className}`}>
      {items.filter(Boolean).map((x, i) => (
        <li key={i} className="flex gap-2.5">
          <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-40" />
          <span>{x}</span>
        </li>
      ))}
    </ul>
  );
}

export function Chance({ text, tone = "coral" }: { text: string; tone?: "coral" | "teal" }) {
  if (!has(text)) return null;
  return <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${tone === "coral" ? "bg-[#fbe9e4] text-[#a14a37]" : "bg-mint text-teal-800"}`}>{text}</span>;
}

export function AreaBadge({ area, size = 36 }: { area: AreaId; size?: number }) {
  const t = CHAPTER_TINT[AREA_CHAPTER[area]];
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full" style={{ width: size, height: size, background: t.bg, color: t.ink }}>
      <ChapterIcon id={AREA_CHAPTER[area]} size={Math.round(size * 0.5)} />
    </span>
  );
}

/** A score meter: one bar, value labelled in text (never colour alone). */
export function Meter({ score, band }: { score: number; band: Band }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-navy/5" role="meter" aria-valuenow={score} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(3, score)}%`, background: bandStyle[band].bar }} />
    </div>
  );
}

/** Small "?" that explains a term on hover, focus or tap. */
export function Tip({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex align-middle">
      <button type="button" aria-label={text} className="ml-1 flex h-4 w-4 items-center justify-center rounded-full bg-navy/10 text-[10px] font-bold text-navy-500 focus:bg-teal-600 focus:text-white">
        ?
      </button>
      <span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 w-56 -translate-x-1/2 rounded-xl bg-navy px-3 py-2 text-xs font-normal normal-case leading-relaxed tracking-normal text-white opacity-0 shadow-lg transition group-focus-within:opacity-100 group-hover:opacity-100">
        {text}
      </span>
    </span>
  );
}

export function ScoreRing({ score, size = 112, light = false }: { score: number; size?: number; light?: boolean }) {
  const r = 44;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`Overall life score ${score} out of 100`}>
      <circle cx="50" cy="50" r={r} fill="none" stroke={light ? "rgba(255,255,255,.15)" : "rgba(23,32,45,.08)"} strokeWidth="8" />
      <circle cx="50" cy="50" r={r} fill="none" stroke={light ? "#83c9b6" : "#12937a"} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(score / 100) * c} ${c}`} transform="rotate(-90 50 50)" />
      <text x="50" y="50" textAnchor="middle" dominantBaseline="central" fontSize="28" fontWeight="800" fill={light ? "#fff" : "#17202d"} fontFamily="Manrope Variable, sans-serif">
        {score}
      </text>
      <text x="50" y="70" textAnchor="middle" fontSize="9" fill={light ? "rgba(255,255,255,.6)" : "#4b5667"}>
        / 100
      </text>
    </svg>
  );
}

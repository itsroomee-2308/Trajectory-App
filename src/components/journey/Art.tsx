import type { ChapterId } from "@/lib/questions";

/** Chapter colours, all from the Roomee palette. */
export const CHAPTER_TINT: Record<ChapterId, { bg: string; ink: string; soft: string }> = {
  world: { bg: "#dceaf5", ink: "#2a5f86", soft: "#eef5fb" },
  work: { bg: "#ddf2ea", ink: "#0e7c66", soft: "#eef8f4" },
  money: { bg: "#f9eeda", ink: "#9a6408", soft: "#fcf6ec" },
  people: { bg: "#fbe4de", ink: "#b5503d", soft: "#fdf2ef" },
  mind: { bg: "#e9e7f6", ink: "#5a4fa3", soft: "#f4f3fb" },
  body: { bg: "#ddf2ea", ink: "#12937a", soft: "#eef8f4" },
  drive: { bg: "#fbe9d3", ink: "#b5641d", soft: "#fdf4ea" },
  future: { bg: "#dceaf5", ink: "#17202d", soft: "#eef5fb" },
};

/** Small line icon per chapter. */
export function ChapterIcon({ id, size = 22, color = "currentColor" }: { id: ChapterId; size?: number; color?: string }) {
  const p = { fill: "none", stroke: color, strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const icons: Record<ChapterId, React.ReactNode> = {
    world: (
      <>
        <path {...p} d="M4 11.5 12 5l8 6.5" />
        <path {...p} d="M6 10v9h12v-9" />
        <path {...p} d="M10 19v-5h4v5" />
      </>
    ),
    work: (
      <>
        <rect {...p} x="3.5" y="7.5" width="17" height="11.5" rx="2.5" />
        <path {...p} d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17" />
      </>
    ),
    money: (
      <>
        <ellipse {...p} cx="12" cy="7" rx="6.5" ry="2.8" />
        <path {...p} d="M5.5 7v5c0 1.5 2.9 2.8 6.5 2.8s6.5-1.3 6.5-2.8V7M5.5 12v5c0 1.5 2.9 2.8 6.5 2.8s6.5-1.3 6.5-2.8v-5" />
      </>
    ),
    people: (
      <>
        <circle {...p} cx="9" cy="8.5" r="3" />
        <circle {...p} cx="16.5" cy="9.5" r="2.4" />
        <path {...p} d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5M14.5 14.6c.6-.3 1.3-.4 2-.4 2.2 0 3.7 1.5 4 4.3" />
      </>
    ),
    mind: (
      <>
        <path {...p} d="M12 20c-4.4 0-8-3.4-8-7.8C4 7.6 7.6 4 12 4s8 3.6 8 8.2" />
        <path {...p} d="M12 16.5c-2.4 0-4.2-1.9-4.2-4.2S9.6 8 12 8s4.2 1.8 4.2 4.1" />
        <circle cx="12" cy="12.2" r="1.3" fill={color} />
      </>
    ),
    body: <path {...p} d="M3.5 12.5h3.8l2-4.5 3.4 9 2.2-6 1.4 1.5h4.2" />,
    drive: (
      <>
        <circle {...p} cx="12" cy="12" r="8" />
        <path {...p} d="m14.8 9.2-1.8 4.6-4.6 1.8 1.8-4.6z" />
      </>
    ),
    future: (
      <>
        <path {...p} d="M3.5 17h17" />
        <path {...p} d="M7 17a5 5 0 0 1 10 0" />
        <path {...p} d="M12 5.5v2.5M5.6 8.6l1.6 1.6M18.4 8.6l-1.6 1.6" />
      </>
    ),
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {icons[id]}
    </svg>
  );
}

/**
 * A calm illustration per chapter: the Roomee sun and path, with a scene for each part of life.
 * Built from simple shapes so it stays light and on-brand.
 */
export function ChapterArt({ id, className = "" }: { id: ChapterId; className?: string }) {
  const t = CHAPTER_TINT[id];
  const scene: Record<ChapterId, React.ReactNode> = {
    world: (
      <>
        <rect x="118" y="96" width="64" height="52" rx="6" fill="#fff" />
        <path d="M110 100 150 68l40 32" fill="none" stroke={t.ink} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="142" y="120" width="16" height="28" rx="3" fill={t.ink} opacity=".85" />
        <circle cx="96" cy="140" r="12" fill="#83c9b6" />
        <rect x="94" y="140" width="4" height="10" fill={t.ink} opacity=".5" />
      </>
    ),
    work: (
      <>
        <rect x="104" y="112" width="20" height="36" rx="4" fill="#fff" />
        <rect x="132" y="92" width="20" height="56" rx="4" fill="#83c9b6" />
        <rect x="160" y="74" width="20" height="74" rx="4" fill={t.ink} opacity=".85" />
        <path d="M98 88c20-4 46-14 74-36" fill="none" stroke={t.ink} strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" />
      </>
    ),
    money: (
      <>
        <ellipse cx="128" cy="138" rx="26" ry="9" fill={t.ink} opacity=".85" />
        <ellipse cx="128" cy="128" rx="26" ry="9" fill="#fff" />
        <ellipse cx="128" cy="118" rx="26" ry="9" fill="#ffc58f" />
        <ellipse cx="172" cy="138" rx="22" ry="8" fill={t.ink} opacity=".6" />
        <ellipse cx="172" cy="129" rx="22" ry="8" fill="#fff" />
        <path d="M150 98c8-12 20-20 34-24" fill="none" stroke={t.ink} strokeWidth="3" strokeLinecap="round" />
        <path d="m178 68 8 6-8 6" fill="none" stroke={t.ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    people: (
      <>
        <circle cx="116" cy="104" r="15" fill="#fff" />
        <path d="M92 150c2-20 12-30 24-30s22 10 24 30z" fill="#fff" />
        <circle cx="160" cy="100" r="17" fill={t.ink} opacity=".85" />
        <path d="M134 150c2-22 13-34 26-34s24 12 26 34z" fill={t.ink} opacity=".85" />
        <circle cx="138" cy="124" r="8" fill="#ffc58f" />
      </>
    ),
    mind: (
      <>
        <circle cx="140" cy="108" r="40" fill="#fff" opacity=".9" />
        <path d="M140 140c-17 0-30-13-30-30s13-30 30-30 30 13 30 30" fill="none" stroke={t.ink} strokeWidth="4" strokeLinecap="round" />
        <path d="M140 126c-9 0-16-7-16-16s7-16 16-16 16 7 16 16" fill="none" stroke={t.ink} strokeWidth="4" strokeLinecap="round" opacity=".6" />
        <circle cx="140" cy="110" r="5" fill="#ffc58f" />
      </>
    ),
    body: (
      <>
        <path d="M140 146s-36-20-36-46c0-12 9-20 19-20 8 0 13 4 17 10 4-6 9-10 17-10 10 0 19 8 19 20 0 26-36 46-36 46z" fill="#fff" />
        <path d="M96 114h20l8-14 12 28 8-18 6 6h26" fill="none" stroke={t.ink} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    drive: (
      <>
        <circle cx="140" cy="112" r="38" fill="#fff" />
        <circle cx="140" cy="112" r="38" fill="none" stroke={t.ink} strokeWidth="3" opacity=".4" />
        <path d="m158 94-10 26-26 10 10-26z" fill={t.ink} opacity=".9" />
        <circle cx="140" cy="112" r="4" fill="#ffc58f" />
      </>
    ),
    future: (
      <>
        <path d="M92 150h96" stroke={t.ink} strokeWidth="3" strokeLinecap="round" />
        <path d="M110 150a30 30 0 0 1 60 0" fill="#ffc58f" />
        <path d="M140 102v-12M116 112l-8-8M164 112l8-8" stroke={t.ink} strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 280 180" className={className} role="img" aria-label="">
      <rect width="280" height="180" rx="28" fill={t.bg} />
      <circle cx="226" cy="44" r="18" fill="#ffc58f" opacity={id === "future" ? 0 : 0.9} />
      <path d="M0 158c50-26 92-30 140-20s86 6 140-14v56H0z" fill={t.soft} />
      <path d="M-4 180c30-30 62-44 110-52s88-14 120-38" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" opacity=".7" />
      <g className="art-float">{scene[id]}</g>
    </svg>
  );
}

/** The Roomee Guide: a small sun-and-horizon orb that speaks in short, calm lines. */
export function GuideOrb({ size = 36, pulse = false }: { size?: number; pulse?: boolean }) {
  return (
    <span className={`relative inline-flex shrink-0 ${pulse ? "guide-pulse" : ""}`} style={{ width: size, height: size }} aria-hidden="true">
      <svg width={size} height={size} viewBox="0 0 40 40">
        <defs>
          <linearGradient id="guide-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#087F9D" />
            <stop offset="1" stopColor="#83C9B6" />
          </linearGradient>
        </defs>
        <circle cx="20" cy="20" r="19" fill="url(#guide-g)" />
        <circle cx="25" cy="15" r="5.5" fill="#FFC58F" />
        <path d="M2 26c7-5 13-6 19-4.5S32 22 38 19v10a19 19 0 0 1-36 0z" fill="#14566A" />
        <path d="M5 33c5-6 10-8 16-9.5 5-1.3 9-2 13-5" fill="none" stroke="#E1F6E9" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function Guide({ children, tone = "plain" }: { children: React.ReactNode; tone?: "plain" | "warm" }) {
  return (
    <div className={`guide-in flex items-start gap-3 rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${tone === "warm" ? "bg-teal-50 text-navy" : "bg-white/80 text-navy-700"}`} role="status">
      <GuideOrb size={30} />
      <p className="pt-1">{children}</p>
    </div>
  );
}

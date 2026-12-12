/** Small, dependency-free helpers shared by the engine. */

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
export const round = (v: number, step = 1) => Math.round(v / step) * step;

export function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

/** Deterministic PRNG so the same answers always give the same report. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function gaussian(rand: () => number, mu = 0, sigma = 1): number {
  const u = Math.max(rand(), 1e-12);
  const v = rand();
  return mu + sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Indian-style rupee formatting: ₹6.7 lakh, ₹1.2 crore, ₹26,200. */
export function inr(v: number): string {
  const sign = v < 0 ? "−" : "";
  const a = Math.abs(v);
  if (a >= 1e7) return `${sign}₹${(a / 1e7).toFixed(1)} crore`;
  if (a >= 1e5) return `${sign}₹${(a / 1e5).toFixed(1)} lakh`;
  const r = a >= 1000 ? Math.round(a / 100) * 100 : Math.round(a);
  return `${sign}₹${r.toLocaleString("en-IN")}`;
}

export function pct(v: number): string {
  return `${Math.round(v * 100)}%`;
}

/** A probability shown as a range of ±5 points, as the doc's honesty rules require. */
export function pctRange(p: number): string {
  const c = Math.round(p * 100);
  if (c <= 3) return "under 5%";
  if (c >= 97) return "over 95%";
  const lo = Math.max(0, Math.floor((c - 5) / 5) * 5);
  const hi = Math.min(100, lo + 10);
  return `${lo}–${hi}%`;
}

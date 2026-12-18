import "server-only";
import { createHmac } from "node:crypto";

/**
 * One full report per person.
 *
 * A person is recognised by any of:
 *   - their device ID (a random ID kept in a cookie and in browser storage), or
 *   - their device fingerprint + network (catches incognito / cleared browsers).
 * Only salted hashes are stored — never the raw ID, fingerprint or IP.
 *
 * Storage: Upstash Redis when UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are set
 * (remembered permanently). Without them, records live in server memory and are forgotten
 * whenever the server restarts — browser-side markers still apply.
 *
 * REPORT_LOCK_DAYS: 0 (default) = one report ever; e.g. 90 = one report every 90 days.
 */

const SECRET = process.env.ROOMEE_HASH_SECRET || process.env.GEMINI_API_KEY || "roomee-dev-secret";
const hash = (kind: string, value: string) => createHmac("sha256", SECRET).update(`${kind}:${value}`).digest("hex").slice(0, 40);
const lockDays = () => Math.max(0, Number(process.env.REPORT_LOCK_DAYS ?? 0));

// ── Storage ────────────────────────────────────────────────────────────────
const memory = new Map<string, { value: string; expires: number }>();

function redisConfigured() {
  return !!(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}

async function redis(command: (string | number)[]): Promise<unknown> {
  const res = await fetch(process.env.UPSTASH_REDIS_REST_URL!, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  const j = (await res.json()) as { result?: unknown; error?: string };
  if (j.error) throw new Error(`Redis: ${j.error}`);
  return j.result;
}

async function getKey(key: string): Promise<string | null> {
  if (redisConfigured()) {
    try {
      return ((await redis(["GET", key])) as string | null) ?? null;
    } catch (err) {
      console.warn("[roomee] usage store read failed, allowing:", err);
      return null;
    }
  }
  const m = memory.get(key);
  if (!m) return null;
  if (m.expires && m.expires < Date.now()) {
    memory.delete(key);
    return null;
  }
  return m.value;
}

async function setKey(key: string, value: string): Promise<void> {
  const days = lockDays();
  if (redisConfigured()) {
    try {
      await redis(days ? ["SET", key, value, "EX", days * 86400] : ["SET", key, value]);
    } catch (err) {
      console.warn("[roomee] usage store write failed:", err);
    }
    return;
  }
  memory.set(key, { value, expires: days ? Date.now() + days * 86400_000 : 0 });
}

async function delKey(key: string): Promise<void> {
  if (redisConfigured()) {
    try {
      await redis(["DEL", key]);
    } catch {}
    return;
  }
  memory.delete(key);
}

// ── Identity ───────────────────────────────────────────────────────────────
export type Identity = { deviceIds: string[]; fingerprint?: string; ip: string };

/** IPv4 → first three parts (a home/office network); IPv6 → first four groups. */
function network(ip: string): string {
  if (ip.includes(":")) return ip.split(":").slice(0, 4).join(":");
  return ip.split(".").slice(0, 3).join(".");
}

function keysFor(id: Identity): string[] {
  const keys = id.deviceIds.filter((d) => /^[a-zA-Z0-9-]{16,64}$/.test(d)).map((d) => `roomee:used:dev:${hash("dev", d)}`);
  if (id.fingerprint && /^[a-f0-9]{32,64}$/.test(id.fingerprint) && id.ip) keys.push(`roomee:used:fp:${hash("fp", `${id.fingerprint}|${network(id.ip)}`)}`);
  return Array.from(new Set(keys));
}

export async function hasUsed(id: Identity): Promise<{ used: boolean; at?: string }> {
  for (const k of keysFor(id)) {
    const v = await getKey(k);
    if (v) return { used: true, at: v };
  }
  return { used: false };
}

export async function markUsed(id: Identity): Promise<void> {
  const at = new Date().toISOString();
  await Promise.all(keysFor(id).map((k) => setKey(k, at)));
}

export async function clearUsed(id: Identity): Promise<void> {
  await Promise.all(keysFor(id).map((k) => delKey(k)));
}

export function lockDescription(): string {
  const d = lockDays();
  return d ? `one report every ${d} days` : "one report per person";
}

export function storeDescription(): string {
  return redisConfigured() ? "permanent (Upstash Redis)" : "server memory only — forgotten on restart (set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN to make it permanent)";
}

// ── Request helpers ────────────────────────────────────────────────────────
export const DEVICE_COOKIE = "roomee_did";

export function identityFrom(req: Request, body?: { deviceId?: unknown; fingerprint?: unknown }): Identity {
  const cookie = req.headers.get("cookie") ?? "";
  const fromCookie = cookie.match(new RegExp(`(?:^|;\\s*)${DEVICE_COOKIE}=([^;]+)`))?.[1];
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "";
  const deviceIds = [fromCookie, typeof body?.deviceId === "string" ? body.deviceId : undefined].filter((x): x is string => !!x);
  return { deviceIds, fingerprint: typeof body?.fingerprint === "string" ? body.fingerprint : undefined, ip };
}

export function deviceCookie(deviceId: string): string {
  return `${DEVICE_COOKIE}=${deviceId}; Path=/; Max-Age=${60 * 60 * 24 * 730}; SameSite=Lax; HttpOnly; Secure`;
}

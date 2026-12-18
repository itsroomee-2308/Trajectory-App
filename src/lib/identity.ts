"use client";

/**
 * Browser-side identity for the one-report-per-person rule.
 * - deviceId: a random ID kept in browser storage (the server also keeps it in a cookie).
 * - fingerprint: a hash of stable device traits (screen, timezone, language, graphics),
 *   so a person in incognito or after clearing data is still recognised on the same network.
 * Nothing here identifies the person by name; the server stores only salted hashes.
 */

const DID_KEY = "roomee-did";
export const USED_KEY = "roomee-used";

export function getDeviceId(): string {
  try {
    let id = localStorage.getItem(DID_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(DID_KEY, id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function canvasTrait(): string {
  try {
    const c = document.createElement("canvas");
    c.width = 240;
    c.height = 60;
    const g = c.getContext("2d");
    if (!g) return "";
    g.textBaseline = "top";
    g.font = "16px Arial";
    g.fillStyle = "#f60";
    g.fillRect(100, 1, 62, 20);
    g.fillStyle = "#069";
    g.fillText("Roomee ✓ 2026 ₹", 2, 15);
    g.fillStyle = "rgba(102, 204, 0, 0.7)";
    g.fillText("Roomee ✓ 2026 ₹", 4, 17);
    return c.toDataURL();
  } catch {
    return "";
  }
}

function webglTrait(): string {
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl") || c.getContext("experimental-webgl")) as WebGLRenderingContext | null;
    if (!gl) return "";
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const vendor = ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
    const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return `${vendor}|${renderer}`;
  } catch {
    return "";
  }
}

let cached: Promise<string> | null = null;
export function getFingerprint(): Promise<string> {
  cached ??= (async () => {
    const n = navigator as Navigator & { deviceMemory?: number };
    const traits = [
      n.platform,
      n.language,
      (n.languages || []).join(","),
      Intl.DateTimeFormat().resolvedOptions().timeZone,
      screen.width,
      screen.height,
      screen.colorDepth,
      window.devicePixelRatio,
      n.hardwareConcurrency,
      n.deviceMemory ?? "",
      n.maxTouchPoints,
      canvasTrait(),
      webglTrait(),
    ].join("~");
    return sha256(traits);
  })();
  return cached;
}

export async function identity(): Promise<{ deviceId: string; fingerprint: string }> {
  return { deviceId: getDeviceId(), fingerprint: await getFingerprint().catch(() => "") };
}

export function markUsedLocally() {
  try {
    localStorage.setItem(USED_KEY, new Date().toISOString());
  } catch {}
}

export function usedLocally(): boolean {
  try {
    return !!localStorage.getItem(USED_KEY);
  } catch {
    return false;
  }
}

export function clearLocal() {
  try {
    localStorage.removeItem(USED_KEY);
  } catch {}
}

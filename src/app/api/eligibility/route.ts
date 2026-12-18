import { randomUUID } from "node:crypto";
import { clearUsed, deviceCookie, hasUsed, identityFrom, lockDescription, storeDescription } from "@/lib/usage";

/**
 * POST { deviceId, fingerprint }          → { used, at? }   (also sets the device cookie)
 * POST { deviceId, fingerprint, reset }   → clears this device's record if reset === ROOMEE_ADMIN_CODE
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { deviceId?: unknown; fingerprint?: unknown; reset?: unknown };
  const id = identityFrom(req, body);
  const headers = new Headers();
  if (!req.headers.get("cookie")?.includes("roomee_did=")) {
    headers.append("Set-Cookie", deviceCookie(typeof body.deviceId === "string" && /^[a-zA-Z0-9-]{16,64}$/.test(body.deviceId) ? body.deviceId : randomUUID()));
  }

  if (body.reset !== undefined) {
    const code = process.env.ROOMEE_ADMIN_CODE;
    if (!code || body.reset !== code) return Response.json({ ok: false, error: "Wrong or missing reset code." }, { status: 403, headers });
    await clearUsed(id);
    return Response.json({ ok: true, cleared: true, rule: lockDescription(), store: storeDescription() }, { headers });
  }

  const r = await hasUsed(id);
  return Response.json({ used: r.used, at: r.at }, { headers });
}

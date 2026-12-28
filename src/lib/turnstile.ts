/**
 * Server-side Cloudflare Turnstile Siteverify helper.
 * Active when TURNSTILE_SECRET is set (fails closed on missing/invalid tokens, wrong action,
 * wrong hostname, or missing TURNSTILE_HOSTNAMES). Gracefully skips when unconfigured so local
 * dev and existing deployments without a widget stay operational.
 */

export const TURNSTILE_ORDER_ACTION = "store_order";

interface SiteverifyResponse {
  success?: boolean;
  action?: string;
  hostname?: string;
}

export type TurnstileResult =
  | { ok: true; skipped?: boolean }
  | { ok: false; reason: string };

export async function verifyTurnstile(
  token: unknown,
  remoteIp: string,
  expectedAction: string,
): Promise<TurnstileResult> {
  const secret = (process.env.TURNSTILE_SECRET ?? "").trim();
  if (!secret) return { ok: true, skipped: true };

  const expectedHostnames = new Set(
    (process.env.TURNSTILE_HOSTNAMES ?? "")
      .split(",")
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean),
  );

  if (expectedHostnames.size === 0) {
    return { ok: false, reason: "misconfigured_hostnames" };
  }
  if (typeof token !== "string" || token.length === 0 || token.length > 2048) {
    return { ok: false, reason: "missing_token" };
  }

  let result: SiteverifyResponse;
  try {
    const body = new URLSearchParams({
      secret,
      response: token,
      ...(remoteIp && remoteIp !== "unknown" ? { remoteip: remoteIp } : {}),
    });
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      signal: AbortSignal.timeout(10_000),
      body,
    });
    if (!res.ok) return { ok: false, reason: `siteverify_${res.status}` };
    result = (await res.json()) as SiteverifyResponse;
  } catch {
    return { ok: false, reason: "siteverify_error" };
  }

  const hostname = typeof result.hostname === "string" ? result.hostname.toLowerCase() : "";
  if (result.success !== true || result.action !== expectedAction || !expectedHostnames.has(hostname)) {
    return { ok: false, reason: "verification_failed" };
  }

  return { ok: true };
}

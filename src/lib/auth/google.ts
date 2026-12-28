import { env } from "@/lib/env";
import { safeEqual } from "@/lib/crypto";

/**
 * Pure Web Crypto helpers for Google OAuth 2.0 + PKCE (S256).
 * Cloudflare Workers native — zero external OAuth dependencies, zero DB migration needed.
 */

export const GOOGLE_OAUTH_COOKIE = "dd_oauth_google";
export const GOOGLE_OAUTH_TTL_SECONDS = 600;

export interface GoogleOAuthState {
  state: string;
  verifier: string;
  next: string;
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
}

export function googleRedirectUri(): string {
  return `${env().APP_URL.replace(/\/$/, "")}/api/auth/google/callback`;
}

/** Strict same-site relative redirect check (blocks //evil, /\evil, and CRLF). */
export function safeRedirectPath(next: string | null | undefined, fallback = "/app"): string {
  if (!next || typeof next !== "string") return fallback;
  if (!/^\/(?![/\\])/.test(next) || /[\r\n]/.test(next)) return fallback;
  return next;
}

/** RFC 7636 S256 code challenge derived from the PKCE verifier via Web Crypto. */
export async function pkceChallenge(verifier: string): Promise<string> {
  const bytes = new TextEncoder().encode(verifier);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Buffer.from(digest).toString("base64url");
}

export function buildGoogleAuthUrl(opts: {
  clientId: string;
  redirectUri: string;
  state: string;
  challenge: string;
}): string {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", opts.clientId);
  url.searchParams.set("redirect_uri", opts.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", opts.state);
  url.searchParams.set("code_challenge", opts.challenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

export function parseOAuthCookie(raw: string | undefined): GoogleOAuthState | null {
  if (!raw || raw.length > 2048) return null;
  try {
    const data = JSON.parse(raw) as Partial<GoogleOAuthState>;
    if (typeof data.state !== "string" || data.state.length < 16) return null;
    if (typeof data.verifier !== "string" || data.verifier.length < 32) return null;
    return {
      state: data.state,
      verifier: data.verifier,
      next: safeRedirectPath(typeof data.next === "string" ? data.next : undefined),
    };
  } catch {
    return null;
  }
}

export function verifyGoogleState(expected: string, received: string | null | undefined): boolean {
  if (!expected || !received) return false;
  return safeEqual(expected, received);
}

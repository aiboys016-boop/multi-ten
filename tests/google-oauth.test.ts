import { afterEach, describe, expect, it } from "vitest";
import {
  buildGoogleAuthUrl,
  isGoogleOAuthConfigured,
  parseOAuthCookie,
  pkceChallenge,
  safeRedirectPath,
  verifyGoogleState,
} from "@/lib/auth/google";

describe("Google OAuth PKCE helpers", () => {
  const origId = process.env.GOOGLE_CLIENT_ID;
  const origSecret = process.env.GOOGLE_CLIENT_SECRET;

  afterEach(() => {
    if (origId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = origId;
    if (origSecret === undefined) delete process.env.GOOGLE_CLIENT_SECRET;
    else process.env.GOOGLE_CLIENT_SECRET = origSecret;
  });

  it("reports configured only when both client id and secret are present", () => {
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    expect(isGoogleOAuthConfigured()).toBe(false);

    process.env.GOOGLE_CLIENT_ID = "abc.apps.googleusercontent.com";
    expect(isGoogleOAuthConfigured()).toBe(false);

    process.env.GOOGLE_CLIENT_SECRET = "secret-val";
    expect(isGoogleOAuthConfigured()).toBe(true);
  });

  it("computes deterministic RFC 7636 S256 PKCE code challenge", async () => {
    // Official RFC 7636 Appendix B test vector
    const verifier = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
    await expect(pkceChallenge(verifier)).resolves.toBe("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  });

  it("blocks open redirects and CRLF injection", () => {
    expect(safeRedirectPath("/app/store")).toBe("/app/store");
    expect(safeRedirectPath("/onboarding?new=1")).toBe("/onboarding?new=1");
    expect(safeRedirectPath("//evil.example")).toBe("/app");
    expect(safeRedirectPath("/\\evil.example")).toBe("/app");
    expect(safeRedirectPath("https://evil.example")).toBe("/app");
    expect(safeRedirectPath("/app\r\nSet-Cookie: bad=1")).toBe("/app");
    expect(safeRedirectPath(undefined)).toBe("/app");
  });

  it("validates OAuth cookie structure and constant-time state comparison", () => {
    const valid = JSON.stringify({
      state: "state-token-1234567890",
      verifier: "v".repeat(43),
      next: "//evil.example",
    });
    expect(parseOAuthCookie(valid)).toEqual({
      state: "state-token-1234567890",
      verifier: "v".repeat(43),
      next: "/app",
    });
    expect(parseOAuthCookie("not-json")).toBeNull();
    expect(parseOAuthCookie(JSON.stringify({ state: "short", verifier: "v".repeat(43) }))).toBeNull();

    expect(verifyGoogleState("abc1234567890123", "abc1234567890123")).toBe(true);
    expect(verifyGoogleState("abc1234567890123", "abc1234567890124")).toBe(false);
    expect(verifyGoogleState("abc1234567890123", "")).toBe(false);
  });

  it("builds Google OAuth v2 authorization URL with PKCE S256 parameters", () => {
    const raw = buildGoogleAuthUrl({
      clientId: "cid.apps.googleusercontent.com",
      redirectUri: "https://example.in/api/auth/google/callback",
      state: "state123",
      challenge: "chal456",
    });
    const u = new URL(raw);
    expect(u.origin + u.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(u.searchParams.get("response_type")).toBe("code");
    expect(u.searchParams.get("code_challenge_method")).toBe("S256");
    expect(u.searchParams.get("code_challenge")).toBe("chal456");
    expect(u.searchParams.get("state")).toBe("state123");
    expect(u.searchParams.get("scope")).toBe("openid email profile");
  });
});

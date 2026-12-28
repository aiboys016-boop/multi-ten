import { NextRequest, NextResponse } from "next/server";
import { clientIp } from "@/lib/api";
import {
  buildGoogleAuthUrl,
  GOOGLE_OAUTH_COOKIE,
  GOOGLE_OAUTH_TTL_SECONDS,
  googleRedirectUri,
  isGoogleOAuthConfigured,
  pkceChallenge,
  safeRedirectPath,
} from "@/lib/auth/google";
import { randomToken } from "@/lib/crypto";
import { env } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";

function loginRedirect(code: string): NextResponse {
  const url = new URL("/login", env().APP_URL);
  url.searchParams.set("error", code);
  const res = NextResponse.redirect(url, { status: 302 });
  res.headers.set("Cache-Control", "no-store");
  return res;
}

/** Starts Google OAuth 2.0 + PKCE flow (free, unlimited, auto-verified emails). */
export async function GET(req: NextRequest) {
  const ip = clientIp(req);
  if (!rateLimit(`google-oauth-start:${ip}`, 20, 15 * 60 * 1000).ok) {
    return loginRedirect("google_rate_limit");
  }
  if (!isGoogleOAuthConfigured()) {
    return loginRedirect("google_disabled");
  }

  const clientId = process.env.GOOGLE_CLIENT_ID!.trim();
  const state = randomToken(24);
  const verifier = randomToken(32);
  const challenge = await pkceChallenge(verifier);
  const next = safeRedirectPath(req.nextUrl.searchParams.get("next"));

  const authUrl = buildGoogleAuthUrl({
    clientId,
    redirectUri: googleRedirectUri(),
    state,
    challenge,
  });

  const res = NextResponse.redirect(authUrl, { status: 302 });
  res.headers.set("Cache-Control", "no-store");
  res.cookies.set(GOOGLE_OAUTH_COOKIE, JSON.stringify({ state, verifier, next }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth/google",
    maxAge: GOOGLE_OAUTH_TTL_SECONDS,
  });
  return res;
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { clientIp } from "@/lib/api";
import { audit } from "@/lib/audit";
import {
  GOOGLE_OAUTH_COOKIE,
  googleRedirectUri,
  isGoogleOAuthConfigured,
  parseOAuthCookie,
  verifyGoogleState,
} from "@/lib/auth/google";
import { hashPassword } from "@/lib/auth/password";
import { setSessionCookie } from "@/lib/auth/session";
import { randomToken } from "@/lib/crypto";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";

const userInfoSchema = z.object({
  email: z.string().trim().email().max(254),
  email_verified: z.boolean().optional(),
  name: z.string().trim().max(120).optional(),
});

function clearAndRedirect(target: string): NextResponse {
  const res = NextResponse.redirect(new URL(target, env().APP_URL), { status: 302 });
  res.headers.set("Cache-Control", "no-store");
  res.cookies.set(GOOGLE_OAUTH_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth/google",
    maxAge: 0,
  });
  return res;
}

/** Completes Google OAuth 2.0 + PKCE exchange and signs in or creates a verified user. */
export async function GET(req: NextRequest) {
  const ip = clientIp(req);
  if (!rateLimit(`google-oauth-cb:${ip}`, 20, 15 * 60 * 1000).ok) {
    return clearAndRedirect("/login?error=google_rate_limit");
  }
  if (!isGoogleOAuthConfigured()) {
    return clearAndRedirect("/login?error=google_disabled");
  }

  const params = req.nextUrl.searchParams;
  if (params.get("error")) {
    return clearAndRedirect("/login?error=google_denied");
  }

  const code = params.get("code");
  const queryState = params.get("state");
  const oauth = parseOAuthCookie(req.cookies.get(GOOGLE_OAUTH_COOKIE)?.value);
  if (!code || code.length > 2048 || !queryState || queryState.length > 256 || !oauth || !verifyGoogleState(oauth.state, queryState)) {
    return clearAndRedirect("/login?error=google_failed");
  }

  const clientId = process.env.GOOGLE_CLIENT_ID!.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET!.trim();

  let accessToken = "";
  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: googleRedirectUri(),
        grant_type: "authorization_code",
        code_verifier: oauth.verifier,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!tokenRes.ok) return clearAndRedirect("/login?error=google_failed");
    const tokenJson = (await tokenRes.json()) as { access_token?: unknown };
    if (typeof tokenJson.access_token !== "string" || !tokenJson.access_token) {
      return clearAndRedirect("/login?error=google_failed");
    }
    accessToken = tokenJson.access_token;
  } catch {
    return clearAndRedirect("/login?error=google_failed");
  }

  let profile: z.infer<typeof userInfoSchema>;
  try {
    const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (!infoRes.ok) return clearAndRedirect("/login?error=google_failed");
    const parsed = userInfoSchema.safeParse(await infoRes.json());
    if (!parsed.success || parsed.data.email_verified !== true) {
      return clearAndRedirect("/login?error=google_unverified");
    }
    profile = parsed.data;
  } catch {
    return clearAndRedirect("/login?error=google_failed");
  }

  const email = profile.email.toLowerCase();
  let userId: string;
  let sessionVersion: number;
  let isNew = false;

  try {
    const existing = await db.user.findUnique({
      where: { email },
      select: { id: true, sessionVersion: true, emailVerifiedAt: true },
    });

    if (existing) {
      if (!existing.emailVerifiedAt) {
        // Pre-hijack defense: replace unverified local password and revoke stale sessions
        const updated = await db.user.update({
          where: { id: existing.id },
          data: {
            emailVerifiedAt: new Date(),
            passwordHash: await hashPassword(randomToken(32)),
            sessionVersion: { increment: 1 },
            lastLoginAt: new Date(),
          },
          select: { id: true, sessionVersion: true },
        });
        userId = updated.id;
        sessionVersion = updated.sessionVersion;
      } else {
        const updated = await db.user.update({
          where: { id: existing.id },
          data: { lastLoginAt: new Date() },
          select: { id: true, sessionVersion: true },
        });
        userId = updated.id;
        sessionVersion = updated.sessionVersion;
      }
      await audit({ action: "user.login", userId, ip, meta: { provider: "google" } });
    } else {
      const fallbackName = email.split("@")[0] || "Shop Owner";
      const name = (profile.name || fallbackName).slice(0, 80);
      const created = await db.user.create({
        data: {
          name,
          email,
          emailVerifiedAt: new Date(),
          passwordHash: await hashPassword(randomToken(32)),
          lastLoginAt: new Date(),
        },
        select: { id: true, sessionVersion: true },
      });
      userId = created.id;
      sessionVersion = created.sessionVersion;
      isNew = true;
      await audit({ action: "user.registered", userId, ip, meta: { provider: "google" } });
    }
  } catch {
    return clearAndRedirect("/login?error=google_failed");
  }

  await setSessionCookie(userId, sessionVersion);
  const destination = isNew && oauth.next === "/app" ? "/onboarding" : oauth.next;
  return clearAndRedirect(destination);
}

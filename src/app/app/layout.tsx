import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import { AppShell } from "@/components/app-shell/app-shell";
import type { ShellNotice } from "@/components/app-shell/shell-notice";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";
import { loadScopedMessages } from "@/i18n/messages";
import { requireOrg } from "@/lib/auth/session";
import { getEntitlements, type Entitlements } from "@/lib/billing/entitlements";
import { db } from "@/lib/db";
import { getBranding } from "@/lib/settings";
import { demoResetHours, isDemo } from "@/lib/demo/mode";

const DAY = 86_400_000;

function billingNotice(e: Entitlements, locale: string, timeZone: string): ShellNotice | null {
  const now = Date.now();
  if (e.locked === "suspended") return { kind: "suspended", reason: e.suspendedReason };
  if (e.locked) return { kind: "locked" };
  if (e.status === "PAST_DUE" && e.graceEndsAt) {
    const graceEndsAtText = new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
      dateStyle: "medium",
      timeZone,
    }).format(e.graceEndsAt);
    return { kind: "pastDue", graceEndsAtText };
  }
  const end = e.subscription?.currentPeriodEnd;
  if (e.status === "TRIALING" && end) return { kind: "trial", daysLeft: Math.max(0, Math.ceil((end.getTime() - now) / DAY)) };
  return null;
}

const APP_NAMESPACES = ["nav", "shell", "shellNotice", "counter", "board", "billing", "settings", "team"] as const;

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const [session, brand, rawLocale] = await Promise.all([requireOrg(), getBranding(), getLocale()]);
  const locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const [ent, pendingOrders, messages] = await Promise.all([
    getEntitlements(session.org.id),
    db.storeOrder
      .count({ where: { store: { orgId: session.org.id }, status: { in: ["PENDING", "SENT_TO_WHATSAPP"] } } })
      .catch((err) => {
        console.error("[app/layout] pendingOrders count failed", err);
        return 0;
      }),
    loadScopedMessages(locale, APP_NAMESPACES),
  ]);
  const notice: ShellNotice | null = session.impersonatorId
    ? { kind: "impersonating", name: session.user.name, email: session.user.email }
    : isDemo()
      ? { kind: "demo", hours: demoResetHours() }
      : billingNotice(ent, locale, session.org.timezone);
  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <AppShell
        brand={{ appName: brand.appName, logoUrl: brand.logoUrl }}
        user={{ name: session.user.name, email: session.user.email, isSuperAdmin: session.user.platformRole === "SUPER_ADMIN" }}
        org={{ id: session.org.id, name: session.org.name }}
        role={session.role}
        orgs={session.memberships.map((m) => ({ id: m.org.id, name: m.org.name, role: m.role }))}
        badges={{ store: pendingOrders }}
        notice={notice}
      >
        {children}
      </AppShell>
    </NextIntlClientProvider>
  );
}

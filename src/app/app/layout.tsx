import { AppShell } from "@/components/app-shell/app-shell";
import type { ShellNotice } from "@/components/app-shell/shell-notice";
import { requireOrg } from "@/lib/auth/session";
import { getEntitlements, type Entitlements } from "@/lib/billing/entitlements";
import { db } from "@/lib/db";
import { getBranding } from "@/lib/settings";
import { demoResetHours, isDemo } from "@/lib/demo/mode";
import { orgDb } from "@/lib/tenancy";
import { endOfDayIn } from "@/lib/time";

const DAY = 86_400_000;

function billingNotice(e: Entitlements): ShellNotice | null {
  const now = Date.now();
  if (e.locked === "suspended") return { kind: "suspended", reason: e.suspendedReason };
  if (e.locked) return { kind: "locked" };
  if (e.status === "PAST_DUE" && e.graceEndsAt) return { kind: "pastDue", graceEndsAt: e.graceEndsAt.toISOString() };
  const end = e.subscription?.currentPeriodEnd;
  if (e.status === "TRIALING" && end) return { kind: "trial", daysLeft: Math.max(0, Math.ceil((end.getTime() - now) / DAY)) };
  return null;
}

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const [session, brand] = await Promise.all([requireOrg(), getBranding()]);
  const tdb = orgDb(session.org.id);
  const [ent, openChats, pendingOrders, tasksDue] = await Promise.all([
    getEntitlements(session.org.id),
    tdb.conversation.count({ where: { status: "OPEN" } }).catch(() => 0),
    db.storeOrder.count({ where: { store: { orgId: session.org.id }, status: { in: ["PENDING", "SENT_TO_WHATSAPP"] } } }).catch(() => 0),
    tdb.task.count({ where: { assigneeId: session.user.id, completedAt: null, dueAt: { lte: endOfDayIn(session.org.timezone, new Date()) } } }).catch(() => 0),
  ]);
  const notice: ShellNotice | null = session.impersonatorId
    ? { kind: "impersonating", name: session.user.name, email: session.user.email }
    : isDemo()
      ? { kind: "demo", hours: demoResetHours() }
      : billingNotice(ent);
  return (
    <AppShell
      brand={{ appName: brand.appName, logoUrl: brand.logoUrl }}
      user={{ name: session.user.name, email: session.user.email, isSuperAdmin: session.user.platformRole === "SUPER_ADMIN" }}
      org={{ id: session.org.id, name: session.org.name }}
      role={session.role}
      orgs={session.memberships.map((m) => ({ id: m.org.id, name: m.org.name, role: m.role }))}
      badges={{ inbox: openChats, store: pendingOrders, tasks: tasksDue }}
      notice={notice}
    >
      {children}
    </AppShell>
  );
}

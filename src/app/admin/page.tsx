import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney } from "@/lib/billing/money";
import { db } from "@/lib/db";
import { getBilling } from "@/lib/settings";
import { getWorkerStatus } from "@/lib/worker-status";
import { cn } from "@/lib/utils";
import { daysAgo } from "@/lib/time";
import { ManageShopButton } from "./manage-shop-button";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminOverviewPage() {
  const t = await getTranslations("admin");
  const since = daysAgo(30);
  const [users, verified, orgs, newUsers, worker, billing, active, trials, revenue, toReview, stores] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { emailVerifiedAt: { not: null } } }),
    db.organization.count(),
    db.user.count({ where: { createdAt: { gte: since } } }),
    getWorkerStatus(),
    getBilling(),
    db.subscription.count({ where: { status: "ACTIVE", plan: { OR: [{ priceMonthly: { gt: 0 } }, { priceYearly: { gt: 0 } }] } } }),
    db.subscription.count({ where: { status: "TRIALING" } }),
    db.invoice.groupBy({ by: ["currency"], where: { status: "PAID", paidAt: { gte: since } }, _sum: { total: true } }),
    db.payment.count({ where: { status: "REVIEW" } }),
    db.store.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
      select: {
        id: true,
        orgId: true,
        name: true,
        slug: true,
        city: true,
        isActive: true,
        upiId: true,
        _count: { select: { products: true, orders: true } },
      },
    }),
  ]);
  const revenueText = revenue.length ? revenue.map((r) => formatMoney(r._sum.total ?? 0, r.currency)).join(" + ") : formatMoney(0, billing.currency);
  const stats = [
    { label: t("users"), value: users },
    { label: t("verifiedUsers"), value: verified },
    { label: t("organizations"), value: orgs },
    { label: t("newUsers30d"), value: newUsers },
  ];
  const billingStats = [
    { label: t("revenue30d"), value: revenueText },
    { label: t("paidSubscriptions"), value: active },
    { label: t("trials"), value: trials },
    { label: t("paymentsToReview"), value: toReview, href: "/admin/invoices?status=review" },
  ];
  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("overview")}</h1>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <span className={cn("size-2.5 rounded-full", worker.online ? "bg-primary" : "bg-destructive")} />
            {t("workerTitle")}: {worker.online ? t("workerOnline") : t("workerOffline")}
          </CardTitle>
          <CardDescription>
            {worker.lastSeen ? t("workerLastSeen", { time: worker.lastSeen.toLocaleString() }) : t("workerNeverSeen")}
          </CardDescription>
        </CardHeader>
        {!worker.online && (
          <CardContent className="text-sm text-muted-foreground">
            {t("workerHint")} <code className="rounded bg-muted px-1.5 py-0.5">npm run worker</code>
          </CardContent>
        )}
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardHeader>
              <CardDescription>{s.label}</CardDescription>
              <CardTitle className="text-3xl">{s.value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="text-base">Live Shops ({stores.length})</CardTitle>
            <CardDescription>Every storefront listed across cities</CardDescription>
          </div>
          <Link href="/admin/workspaces" className="text-sm font-semibold text-primary hover:underline">
            All Workspaces →
          </Link>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full text-sm tabular-nums">
            <thead className="border-y bg-muted/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 text-start">Shop</th>
                <th className="px-4 py-2.5 text-start">City</th>
                <th className="px-4 py-2.5 text-start">Status</th>
                <th className="px-4 py-2.5 text-start">UPI</th>
                <th className="px-4 py-2.5 text-end">Items</th>
                <th className="px-4 py-2.5 text-end">Orders</th>
                <th className="px-4 py-2.5 text-end">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {stores.map((s) => (
                <tr key={s.id} className="hover:bg-muted/30">
                  <td className="px-4 py-2.5">
                    <Link href={`/admin/workspaces/${s.orgId}`} className="font-semibold text-foreground hover:underline">
                      {s.name}
                    </Link>
                    <a href={`/store/${s.slug}`} target="_blank" rel="noreferrer" className="ms-2 text-xs text-primary hover:underline">
                      /store/{s.slug}
                    </a>
                  </td>
                  <td className="px-4 py-2.5 text-muted-foreground">{s.city || "—"}</td>
                  <td className="px-4 py-2.5">
                    <span className={cn("rounded px-2 py-0.5 text-xs font-semibold", s.isActive ? "bg-emerald-100 text-emerald-800" : "bg-muted text-muted-foreground")}>
                      {s.isActive ? "Open" : "Closed"}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-xs">{s.upiId || "—"}</td>
                  <td className="px-4 py-2.5 text-end">{s._count.products}</td>
                  <td className="px-4 py-2.5 text-end font-semibold">{s._count.orders}</td>
                  <td className="px-4 py-2.5 text-end">
                    <ManageShopButton orgId={s.orgId} />
                  </td>
                </tr>
              ))}
              {stores.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">No stores created yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {billing.enabled ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {billingStats.map((s) => (
            <Card key={s.label}>
              <CardHeader>
                <CardDescription>{s.label}</CardDescription>
                <CardTitle className="truncate text-2xl">{s.href && s.value ? <Link href={s.href} className="text-primary hover:underline">{s.value}</Link> : s.value}</CardTitle>
              </CardHeader>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("billingOff")}</CardTitle>
            <CardDescription>
              {t("billingOffText")}{" "}
              <Link href="/admin/settings#billing" className="text-primary hover:underline">
                {t("billingOffLink")}
              </Link>
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}

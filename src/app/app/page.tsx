import Link from "next/link";
import { getLocale } from "next-intl/server";
import { ArrowRight, CheckCircle2, Circle, Store } from "lucide-react";
import { pageTitle } from "@/i18n/page-title";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireOrg } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { CONFIRMED_ORDER_STATUSES, startOfToday } from "@/lib/store/dashboard";
import { formatPrice } from "@/lib/store/format";
import { cn } from "@/lib/utils";

export const generateMetadata = pageTitle("nav.dashboard");

export default async function DashboardPage() {
  const session = await requireOrg();
  const locale = await getLocale();
  const dateTitle = new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: session.org.timezone,
  }).format(new Date());

  const todayStart = startOfToday(session.org.timezone);
  const [store, totalStoreOrders, orderValue, todayAgg] = await Promise.all([
    db.store.findUnique({
      where: { orgId: session.org.id },
      select: {
        name: true,
        slug: true,
        city: true,
        currency: true,
        isActive: true,
        upiId: true,
        _count: {
          select: {
            orders: { where: { status: { in: ["PENDING", "SENT_TO_WHATSAPP"] } } },
            products: { where: { isAvailable: true, OR: [{ stock: null }, { stock: { gt: 0 } }] } },
          },
        },
      },
    }),
    db.storeOrder.count({ where: { store: { orgId: session.org.id }, status: { not: "CANCELLED" } } }),
    db.storeOrder.aggregate({
      where: { store: { orgId: session.org.id }, status: { in: [...CONFIRMED_ORDER_STATUSES] } },
      _sum: { totalAmount: true },
    }),
    db.storeOrder.aggregate({
      where: { store: { orgId: session.org.id }, status: { in: [...CONFIRMED_ORDER_STATUSES] }, createdAt: { gte: todayStart } },
      _sum: { totalAmount: true },
      _count: { _all: true },
    }),
  ]);

  const pendingOrders = store?._count.orders ?? 0;
  const currency = store?.currency ?? session.org.currency;
  const todayCount = todayAgg._count._all;
  const stats = [
    { label: "Today's Sales", value: formatPrice(todayAgg._sum.totalAmount ?? 0, currency), hint: todayCount > 0 ? `${todayCount} confirmed today` : "No confirmed orders today", href: "/app/store" },
    { label: "Pending Orders", value: pendingOrders.toLocaleString("en-IN"), hint: pendingOrders > 0 ? "Needs confirmation" : "All caught up", href: "/app/store" },
    { label: "Active Orders", value: totalStoreOrders.toLocaleString("en-IN"), hint: "Excludes cancelled", href: "/app/store" },
    { label: "Confirmed Sales", value: formatPrice(orderValue._sum.totalAmount ?? 0, currency), hint: "Confirmed & delivered", href: "/app/store" },
    { label: "Live Products", value: (store?._count.products ?? 0).toLocaleString("en-IN"), hint: store?.currency === "INR" ? (store.upiId ? "UPI Ready" : "Add UPI ID") : "Catalog live", href: "/app/store" },
  ];

  const shopChecklist = [
    { done: Boolean(store?.city), label: "1. Shop name, city & WhatsApp", href: "/app/store?setup=1" },
    { done: (store?._count.products ?? 0) > 0, label: "2. Add your first product or service", href: "/app/store" },
    { done: Boolean(store?.upiId), label: "3. Add UPI ID & share QR link", href: "/app/store" },
  ];
  const readyCount = shopChecklist.filter((x) => x.done).length;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{dateTitle}</p>
          <h1 className="text-2xl font-semibold tracking-tight">{store?.name ?? session.org.name}</h1>
        </div>
        <Link prefetch={false}
          href="/app/store"
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <Store className="size-4" />
          Open Store
          <ArrowRight className="size-4" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stats.map((s) => (
          <Link prefetch={false} key={s.label} href={s.href} className="group min-w-0">
            <Card className="h-full transition-colors group-hover:border-primary/50">
              <CardHeader className="pb-2">
                <CardDescription>{s.label}</CardDescription>
                <CardTitle className="text-2xl tabular-nums">{s.value}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">{s.hint}</CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Shop Readiness ({readyCount}/3)</CardTitle>
          <CardDescription>Complete these three steps to start receiving direct WhatsApp orders.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2">
          {shopChecklist.map((step) => (
            <Link prefetch={false}
              key={step.label}
              href={step.href}
              className="flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-sm transition-colors hover:bg-muted/50"
            >
              <span className="flex items-center gap-2.5">
                {step.done ? <CheckCircle2 className="size-4 text-primary" /> : <Circle className="size-4 text-muted-foreground" />}
                <span className={cn(step.done && "text-muted-foreground line-through")}>{step.label}</span>
              </span>
              <ArrowRight className="size-4 text-muted-foreground" />
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

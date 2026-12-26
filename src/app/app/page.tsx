import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, CheckCircle2, Circle, Store } from "lucide-react";
import { pageTitle } from "@/i18n/page-title";
import { formatMoney } from "@/components/crm/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireOrg } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { endOfDayIn, daysAgo } from "@/lib/time";
import { orgDb } from "@/lib/tenancy";
import { cn } from "@/lib/utils";

export const generateMetadata = pageTitle("nav.dashboard");

export default async function DashboardPage() {
  const session = await requireOrg();
  const t = await getTranslations("dashboard");
  const dateTitle = new Intl.DateTimeFormat((await getLocale()) === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: session.org.timezone }).format(new Date());
  const tdb = orgDb(session.org.id);
  const weekAgo = daysAgo(7);
  const [members, pendingInvites, numbers, contacts, newContacts, openChats, openDeals, tasksDue, deals, campaigns, store, totalStoreOrders] = await Promise.all([
    tdb.membership.count(),
    tdb.invitation.count({ where: { acceptedAt: null, expiresAt: { gt: new Date() } } }),
    tdb.whatsAppAccount.count(),
    tdb.contact.count(),
    tdb.contact.count({ where: { createdAt: { gte: weekAgo } } }),
    tdb.conversation.count({ where: { status: "OPEN" } }),
    tdb.deal.aggregate({ where: { status: "OPEN" }, _count: { _all: true }, _sum: { value: true } }),
    tdb.task.count({ where: { assigneeId: session.user.id, completedAt: null, dueAt: { lte: endOfDayIn(session.org.timezone, new Date()) } } }),
    tdb.deal.count(),
    tdb.campaign.count({ where: { status: { not: "DRAFT" } } }),
    db.store.findUnique({
      where: { orgId: session.org.id },
      select: {
        name: true,
        slug: true,
        city: true,
        description: true,
        boardColor: true,
        isActive: true,
        upiId: true,
        categories: { take: 3, orderBy: { name: "asc" }, select: { name: true } },
        _count: {
          select: {
            orders: { where: { status: { in: ["PENDING", "SENT_TO_WHATSAPP"] } } },
            products: { where: { isAvailable: true } },
          },
        },
      },
    }),
    db.storeOrder.count({ where: { store: { orgId: session.org.id } } }),
  ]);
  const newOrders = store?._count.orders ?? 0;

  // Work first: what is waiting, the most urgent on top
  const waiting = [
    { count: newOrders, label: t("ordersWaiting", { count: newOrders }), href: "/app/store" },
    { count: openChats, label: t("chatsWaiting", { count: openChats }), href: "/app/inbox" },
    { count: tasksDue, label: t("tasksWaiting", { count: tasksDue }), href: "/app/tasks" },
  ].filter((w) => w.count > 0);

  const stats = [
    { label: t("contacts"), value: contacts.toLocaleString("en-IN"), hint: t("newThisWeek", { count: newContacts }), href: "/app/contacts" },
    {
      label: t("openDeals"),
      value: formatMoney(openDeals._sum.value?.toNumber() ?? 0, session.org.currency, "en"),
      hint: t("dealCount", { count: openDeals._count._all }),
      href: "/app/deals",
    },
    { label: "Total Orders", value: totalStoreOrders.toLocaleString("en-IN"), hint: newOrders > 0 ? `${newOrders} pending` : "All caught up", href: "/app/store" },
    { label: "Live Products", value: (store?._count.products ?? 0).toLocaleString("en-IN"), hint: store?.upiId ? "UPI Ready" : "WhatsApp Orders", href: "/app/store" },
  ];

  // Getting-started checklist; later milestones add steps (first campaign, first flow, ...)
  const steps = [
    { done: true, label: t("stepCreateOrg") },
    { done: numbers > 0, label: t("stepConnectNumber"), href: "/app/settings/numbers" },
    { done: members > 1 || pendingInvites > 0, label: t("stepInviteTeam"), href: "/app/settings/team" },
    { done: contacts > 0, label: t("stepImportContacts"), href: "/app/contacts/import" },
    { done: deals > 0, label: t("stepFirstDeal"), href: "/app/deals" },
    { done: campaigns > 0, label: t("stepFirstCampaign"), href: "/app/campaigns" },
  ];

  // Simple 3-step shopkeeper readiness bar
  const shopChecklist = [
    { done: Boolean(store?.city), label: "1. Shop name, city & WhatsApp", href: "/app/store?setup=1" },
    { done: (store?._count.products ?? 0) > 0, label: "2. Add your first product", href: "/app/store" },
    { done: Boolean(store?.upiId), label: "3. Add UPI ID & share link", href: "/app/store" },
  ];
  const shopReadyCount = shopChecklist.filter((x) => x.done).length;

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-semibold">{dateTitle}</h1>
        {store && (
          <a
            href={`/store/${store.slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-md border border-border bg-white px-3.5 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            View Live Shop <ArrowRight className="size-4" />
          </a>
        )}
      </div>

      {shopReadyCount < 3 && (
        <Card className="border-primary/30 bg-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Finish setting up your shop ({shopReadyCount}/3)</CardTitle>
            <CardDescription>Complete these 3 quick steps so local buyers can find and pay you directly.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-3">
              {shopChecklist.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2 rounded-md border px-3 py-2.5 text-sm font-medium transition-colors",
                    item.done ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-border bg-background hover:border-primary",
                  )}
                >
                  {item.done ? <CheckCircle2 className="size-4 shrink-0" /> : <Circle className="size-4 shrink-0 text-muted-foreground" />}
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="waiting">
          <h2 id="waiting" className="border-b-4 border-foreground pb-1 text-lg font-semibold">{t("today")}</h2>
          {waiting.length === 0 ? (
            <p className="py-8 text-lg text-muted-foreground">{t("allClear")}</p>
          ) : (
            <ul className="divide-y">
              {waiting.map((w, i) => (
                <li key={w.href}>
                  <Link href={w.href} className="group flex items-center gap-5 py-4 focus-visible:outline-3 focus-visible:outline-ring">
                    <span className={cn("narrow w-20 text-6xl leading-none font-extrabold tabular-nums", i === 0 && "text-primary")}>{w.count}</span>
                    <span className="flex-1 text-xl font-semibold">{w.label}</span>
                    <ArrowRight className="size-6 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-foreground rtl:rotate-180" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-label={t("yourShop")} className="flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-white shadow-xs">
          <div className="bg-[#0f172a] p-5 text-white">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-300">
                  {store?.isActive ? t("shopOpen") : store ? t("shopClosed") : "Storefront"}
                </p>
                <h2 className="mt-1 truncate text-xl font-extrabold tracking-tight">{store?.name ?? session.org.name}</h2>
              </div>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white">
                <Store className="size-5" />
              </span>
            </div>
            {store && (
              <p className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1 font-mono text-[11px] text-blue-100">
                <span className={cn("size-1.5 shrink-0 rounded-full", store.isActive ? "bg-emerald-400" : "bg-slate-400")} aria-hidden />
                <span className="truncate">/store/{store.slug}</span>
              </p>
            )}
          </div>
          <div className="space-y-3 p-5">
            {store ? (
              <>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold">
                    {store.categories.map((c) => c.name).join(" · ") || "Online Store"}
                  </span>
                  {store.upiId && (
                    <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-semibold text-primary">UPI Ready</span>
                  )}
                </div>
                {store.description && <p className="line-clamp-2 text-xs text-muted-foreground">{store.description}</p>}
                <Link href="/app/store" className="flex items-center justify-between border-t border-border pt-3 text-sm font-bold text-primary underline-offset-4 hover:underline">
                  <span>{t("goToShop")}</span>
                  <ArrowRight className="size-4" />
                </Link>
              </>
            ) : (
              <>
                <p className="text-base font-bold">{t("noShop")}</p>
                <p className="mt-1 text-sm text-muted-foreground">{t("noShopText")}</p>
                <Link href="/app/store" className="mt-4 flex h-11 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90">{t("putUpBoard")}</Link>
              </>
            )}
          </div>
        </section>
      </div>

      <section aria-labelledby="business">
        <h2 id="business" className="border-b-4 border-foreground pb-1 text-lg font-semibold">{t("business")}</h2>
        <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <Link key={s.label} href={s.href} className="group rounded-lg border bg-card p-4 transition-colors hover:border-primary">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground group-hover:text-foreground">{s.label}</span>
              <span className="mt-1 block truncate text-3xl font-extrabold tabular-nums">{s.value}</span>
              {s.hint && <span className="text-xs text-muted-foreground">{s.hint}</span>}
            </Link>
          ))}
        </div>
      </section>

      {steps.some((s) => !s.done) && (
        <Card>
          <CardHeader>
            <CardTitle>{t("gettingStarted")}</CardTitle>
            <CardDescription>{t("gettingStartedText")}</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-3">
              {steps.map((step) => (
                <li key={step.label} className="flex items-center gap-3 text-sm">
                  {step.done ? <CheckCircle2 className="size-5 text-primary" /> : <Circle className="size-5 text-muted-foreground" />}
                  {step.href && !step.done ? (
                    <Link href={step.href} className="font-medium hover:underline">
                      {step.label}
                    </Link>
                  ) : (
                    <span className={step.done ? "text-muted-foreground line-through" : "font-medium"}>{step.label}</span>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { pageTitle } from "@/i18n/page-title";
import { formatMoney } from "@/components/crm/format";
import { Signboard } from "@/components/store/signboard";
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
  const [members, pendingInvites, numbers, contacts, newContacts, openChats, openDeals, tasksDue, deals, campaigns, store] = await Promise.all([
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
      select: { name: true, boardColor: true, isActive: true, _count: { select: { orders: { where: { status: { in: ["PENDING", "SENT_TO_WHATSAPP"] } } } } } },
    }),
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

  return (
    <div className="grid gap-8">
      <h1 className="text-3xl font-semibold">{dateTitle}</h1>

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

        <section aria-label={t("yourShop")} className="overflow-hidden rounded-md">
          <Signboard name={store?.name ?? session.org.name} color={store?.boardColor ?? "kajal"} size="sm" />
          <div className={cn("shutter", store?.isActive ? "h-3" : "h-16")} aria-hidden />
          <div className="shutter-foot" aria-hidden />
          <div className="border-x-2 border-b-2 bg-card p-4">
            {store ? (
              <Link href="/app/store" className="flex items-center justify-between text-lg font-bold underline-offset-4 hover:underline">
                <span className={store.isActive ? "text-emerald-700" : "text-muted-foreground"}>{store.isActive ? t("shopOpen") : t("shopClosed")}</span>
                {t("goToShop")}
              </Link>
            ) : (
              <>
                <p className="text-lg font-bold">{t("noShop")}</p>
                <p className="mt-1 text-base text-muted-foreground">{t("noShopText")}</p>
                <Link href="/app/store" className="mt-4 flex h-11 items-center justify-center rounded-md bg-primary text-base font-bold text-primary-foreground">{t("putUpBoard")}</Link>
              </>
            )}
          </div>
        </section>
      </div>

      <section aria-labelledby="business">
        <h2 id="business" className="border-b-4 border-foreground pb-1 text-lg font-semibold">{t("business")}</h2>
        <div className="grid sm:grid-cols-2 sm:divide-x">
          {stats.map((s) => (
            <Link key={s.label} href={s.href} className="group py-4 sm:px-6 sm:first:ps-0">
              <span className="text-base text-muted-foreground group-hover:text-foreground">{s.label}</span>
              <span className="block truncate text-3xl font-extrabold tabular-nums">{s.value}</span>
              {s.hint && <span className="text-sm text-muted-foreground">{s.hint}</span>}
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

import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Check } from "lucide-react";
import { LanguageSwitch } from "@/components/language-switch";
import { Brand } from "@/components/brand";
import { PaintYourBoard } from "@/components/landing/paint-your-board";
import { TryAnOrder } from "@/components/landing/try-an-order";
import { buttonVariants } from "@/components/ui/button";
import { formatMoney } from "@/lib/billing/money";
import { FEATURE_KEYS, LIMIT_KEYS, UNLIMITED, readFeatures, readLimits } from "@/lib/billing/plans";
import { db } from "@/lib/db";
import { DEMO_STORE_SLUG } from "@/lib/demo/seed";
import { getBilling, getBranding } from "@/lib/settings";
import { cn } from "@/lib/utils";

export default async function HomePage() {
  const [t, l, b, brand, billing, demoStore] = await Promise.all([
    getTranslations("home"),
    getTranslations("landing"),
    getTranslations("billing"),
    getBranding(),
    getBilling(),
    // Only there when the demo data was added; without it the links would lead nowhere
    db.store.findFirst({ where: { slug: DEMO_STORE_SLUG, isActive: true }, select: { slug: true } }),
  ]);
  const demoHref = demoStore ? `/store/${demoStore.slug}` : null;
  const plans = billing.enabled
    ? await db.plan.findMany({
        where: { isActive: true, isPublic: true },
        orderBy: [{ sortOrder: "asc" }, { priceMonthly: "asc" }],
      })
    : [];
  const tools = [
    { title: t("featureInbox"), text: t("featureInboxText") },
    { title: t("featureCrm"), text: t("featureCrmText") },
    { title: t("featureCampaigns"), text: t("featureCampaignsText") },
    { title: t("featureBots"), text: t("featureBotsText") },
    { title: t("featureAi"), text: t("featureAiText") },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Brand appName={brand.appName} logoUrl={brand.logoUrl} className="min-w-0 text-lg font-bold" />
        <nav className="ms-auto flex items-center gap-1 text-base font-semibold sm:gap-3">
          {plans.length > 0 && <a href="#pricing" className="px-2 py-2 underline-offset-4 hover:underline max-sm:hidden">{l("prices")}</a>}
          <LanguageSwitch />
          <Link href="/login" className="rounded-md border-2 border-foreground/70 px-4 py-1.5 whitespace-nowrap transition-colors hover:bg-foreground hover:text-background">{t("signIn")}</Link>
        </nav>
      </header>

      <main>
        <PaintYourBoard demoHref={demoHref} />

        <section className="border-t bg-muted">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <h2 className="mb-8 max-w-2xl text-4xl leading-tight font-extrabold text-balance">{l("tryTitle")}</h2>
            <TryAnOrder />
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="lg:sticky lg:top-10 lg:self-start">
            <h2 className="text-4xl leading-tight font-extrabold text-balance">{l("busyTitle")}</h2>
            <p className="mt-3 max-w-sm text-lg text-muted-foreground">{l("busyText")}</p>
          </div>
          <dl className="divide-y border-y">
            {tools.map((f) => (
              <div key={f.title} className="grid gap-x-8 gap-y-1 py-5 sm:grid-cols-[11rem_minmax(0,1fr)]">
                <dt className="text-xl font-bold">{f.title}</dt>
                <dd className="text-lg leading-relaxed text-muted-foreground">{f.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Pricing */}
        {plans.length > 0 && (
          <section id="pricing" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <h2 className="text-4xl font-extrabold">{t("pricing")}</h2>
            <p className="mt-2 text-lg text-muted-foreground">{t("pricingText")}</p>
            <div className={cn("mt-8 grid border-t-4 border-foreground max-sm:divide-y sm:grid-cols-2 sm:divide-x", plans.length >= 3 && "lg:grid-cols-3", plans.length >= 4 && "xl:grid-cols-4")}>
              {plans.map((p) => {
                const limits = readLimits(p.limits);
                const planFeatures = readFeatures(p.features);
                const free = p.priceMonthly === 0 && p.priceYearly === 0;
                return (
                  <div
                    key={p.id}
                    className="flex flex-col py-6 sm:px-6 sm:first:ps-0"
                  >
                    <h3 className="text-2xl font-bold">{p.name}</h3>
                    {p.description && <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>}
                    <div className="mt-4 tabular-nums">
                      {free ? (
                        <span className="narrow text-4xl font-extrabold">{b("free")}</span>
                      ) : p.priceMonthly > 0 ? (
                        <>
                          <span className="narrow text-4xl font-extrabold">{formatMoney(p.priceMonthly, billing.currency)}</span>
                          <span className="text-sm text-muted-foreground"> / {b("per.MONTHLY")}</span>
                        </>
                      ) : (
                        <>
                          <span className="narrow text-4xl font-extrabold">{formatMoney(p.priceYearly, billing.currency)}</span>
                          <span className="text-sm text-muted-foreground"> / {b("per.YEARLY")}</span>
                        </>
                      )}
                      {p.priceMonthly > 0 && p.priceYearly > 0 && (
                        <div className="mt-0.5 text-xs text-muted-foreground">{t("orYearly", { price: formatMoney(p.priceYearly, billing.currency) })}</div>
                      )}
                    </div>
                    <ul className="mt-5 grid flex-1 content-start gap-2 text-base">
                      {LIMIT_KEYS.map((k) => (
                        <li key={k} className="flex gap-2">
                          <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                          <span>{limits[k] === UNLIMITED ? b(`planLimitUnlimited.${k}`) : b(`planLimit.${k}`, { n: limits[k] })}</span>
                        </li>
                      ))}
                      {FEATURE_KEYS.filter((f) => planFeatures[f]).map((f) => (
                        <li key={f} className="flex gap-2">
                          <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                          <span>{b(`feature.${f}`)}</span>
                        </li>
                      ))}
                    </ul>
                    <Link href="/register" className={cn(buttonVariants({ variant: free ? "outline" : "default" }), "mt-6 h-12 text-base font-bold")}>
                      {p.trialDays > 0 && !free ? t("startTrial", { days: p.trialDays }) : t("getStarted")}
                    </Link>
                  </div>
                );
              })}
            </div>
            {billing.taxPercent > 0 && <p className="mt-5 text-sm text-muted-foreground">{t("pricesExclTax", { tax: billing.taxName })}</p>}
          </section>
        )}
      </main>

      <footer>
        <div className="shutter flex h-40 items-center justify-center px-4 sm:h-52">
          <Link href="/register" className="slip-shadow -rotate-2 transition-transform hover:rotate-0">
            <span className="block bg-white px-7 py-4 text-center text-xl font-extrabold sm:text-2xl">{l("shutter")}</span>
          </Link>
        </div>
        <div className="shutter-foot" aria-hidden />
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-base sm:px-6">
          <Brand appName={brand.appName} logoUrl={brand.logoUrl} />
          <div className="flex flex-wrap items-center gap-6 font-medium">
            {demoHref && <Link href={demoHref} className="underline-offset-4 hover:underline">{l("demoShop")}</Link>}
            <Link href="/login" className="underline-offset-4 hover:underline">{t("signIn")}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

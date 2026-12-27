import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, ExternalLink, QrCode, Smartphone, Store, Wallet } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { SiteHeader } from "@/components/site-header";
import { TryAnOrder } from "@/components/landing/try-an-order";
import { buttonVariants } from "@/components/ui/button";
import { getSession } from "@/lib/auth/session";
import { formatMoney } from "@/lib/billing/money";
import { FEATURE_KEYS, LIMIT_KEYS, UNLIMITED, readFeatures, readLimits } from "@/lib/billing/plans";
import { db } from "@/lib/db";
import { getBilling, getBranding } from "@/lib/settings";
import { getBazaarDirectory } from "@/lib/store/directory";
import { cn } from "@/lib/utils";

const DEMO_STORE_SLUG = "sharma-shoes";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "For Sellers — Create Your Shop Website",
  description: "Give your local shop its own easy website with WhatsApp ordering, live stock, UPI QR, and dashboard.",
};

/** Clean seller onboarding page matching the exact visual language of `/` (no mismatched retro box) */
export default async function SellPage() {
  const [t, l, b, brand, billing, demoStore, session, directory] = await Promise.all([
    getTranslations("home"),
    getTranslations("landing"),
    getTranslations("billing"),
    getBranding(),
    getBilling(),
    db.store.findFirst({ where: { slug: DEMO_STORE_SLUG, isActive: true }, select: { slug: true, name: true } }),
    getSession().catch(() => null),
    getBazaarDirectory().catch(() => ({ stores: [], products: [], categories: [], cities: [] })),
  ]);
  const demoHref = demoStore ? `/store/${demoStore.slug}` : null;
  const primaryHref = session ? "/onboarding?new=1" : "/register";
  const primaryLabel = session ? "Create a New Shop" : "Create Free Shop";
  const plans = billing.enabled
    ? await db.plan.findMany({
        where: { isActive: true, isPublic: true },
        orderBy: [{ sortOrder: "asc" }, { priceMonthly: "asc" }],
      })
    : [];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader
        appName={brand.appName}
        logoUrl={brand.logoUrl}
        signedIn={Boolean(session)}
        cities={directory.cities}
        active="sell"
      />

      <main>
        {/* Clean Modern Seller Hero */}
        <section className="border-b border-border bg-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">For Local Shopkeepers</p>
              <h1 className="mt-3 text-3xl leading-[1.12] font-extrabold tracking-tight text-balance sm:text-5xl">
                Give your shop its own clean website and WhatsApp order desk.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
                Share one simple link in your Instagram bio, WhatsApp status, and Google Business profile. Customers browse your real stock, send neat orders, and pay your UPI directly with zero commission.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href={primaryHref} className="inline-flex h-12 items-center gap-2 rounded-md bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90">
                  <Store className="size-4" /> {primaryLabel} <ArrowRight className="size-4" />
                </Link>
                {session && (
                  <Link href="/app/store" className="inline-flex h-12 max-w-full items-center truncate rounded-md border border-border px-5 text-sm font-semibold hover:border-foreground/40">
                    Manage Current Shop ({session.org?.name ?? "Dashboard"})
                  </Link>
                )}
                {!session && demoHref && (
                  <Link href={demoHref} className="inline-flex h-12 items-center gap-1.5 rounded-md border border-border px-5 text-sm font-semibold hover:border-foreground/40">
                    View Sample Shop <ExternalLink className="size-4" />
                  </Link>
                )}
              </div>

              {session && (
                <p className="mt-3 text-xs text-muted-foreground">
                  Signed in as <strong>{session.user.email}</strong>. Clicking &ldquo;Create a New Shop&rdquo; opens a fresh workspace instead of your current demo store.
                </p>
              )}
            </div>

            {/* Deep Navy Website Preview Frame */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-slate-800 bg-foreground text-white shadow-xl shadow-slate-900/15">
                <div className="flex items-center gap-2 border-b border-white/10 bg-white/5 px-4 py-3 text-xs">
                  <span className="flex gap-1.5" aria-hidden>
                    <span className="size-2.5 rounded-full bg-white/25" />
                    <span className="size-2.5 rounded-full bg-white/25" />
                    <span className="size-2.5 rounded-full bg-white/25" />
                  </span>
                  <span className="ms-2 truncate rounded-md bg-white/10 px-2.5 py-0.5 font-mono text-[11px] text-slate-100">
                    yourcity.app/store/your-shop
                  </span>
                </div>
                <div className="divide-y divide-white/10 px-5 py-2">
                  {[
                    { icon: Smartphone, title: "Your own Instagram bio link", desc: "Standalone page — zero competitor shops shown." },
                    { icon: Wallet, title: "Direct UPI QR payments", desc: "Exact bill QR straight to your UPI ID, 0% fee." },
                    { icon: QrCode, title: "Printable counter QR poster", desc: "One-click download for your physical shop desk." },
                  ].map(({ icon: Icon, title, desc }) => (
                    <div key={title} className="flex items-start gap-3.5 py-4">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-blue-300 ring-1 ring-blue-400/20">
                        <Icon className="size-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-white">{title}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-300">{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Order Flow Demo */}
        <section className="border-b border-border bg-muted/40">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="inline-flex items-center rounded-full border border-primary/20 bg-accent px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-primary">
                  Interactive Preview
                </span>
                <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{l("tryTitle")}</h2>
                <p className="mt-1 text-sm text-muted-foreground">Tap a size below to see how an order moves from your buyer&apos;s phone to your WhatsApp &amp; counter.</p>
              </div>
            </div>
            <TryAnOrder />
          </div>
        </section>

        {/* Pricing */}
        {plans.length > 0 && (
          <section id="pricing" className="border-t border-border bg-white">
            <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
              <h2 className="text-3xl font-extrabold tracking-tight">{t("pricing")}</h2>
              <p className="mt-2 text-base text-muted-foreground">{t("pricingText")}</p>
              <div className={cn("mt-8 grid gap-4 sm:grid-cols-2", plans.length >= 3 && "lg:grid-cols-3", plans.length >= 4 && "xl:grid-cols-4")}>
                {plans.map((p) => {
                  const limits = readLimits(p.limits);
                  const planFeatures = readFeatures(p.features);
                  const free = p.priceMonthly === 0 && p.priceYearly === 0;
                  return (
                    <div key={p.id} className="flex flex-col rounded-xl border border-border bg-background p-6">
                      <h3 className="text-xl font-bold">{p.name}</h3>
                      {p.description && <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>}
                      <div className="mt-4 tabular-nums">
                        {free ? (
                          <span className="text-3xl font-extrabold">{b("free")}</span>
                        ) : (
                          <>
                            <span className="text-3xl font-extrabold">{formatMoney(p.priceMonthly || p.priceYearly, billing.currency)}</span>
                            <span className="text-sm text-muted-foreground"> / {b(p.priceMonthly > 0 ? "per.MONTHLY" : "per.YEARLY")}</span>
                          </>
                        )}
                      </div>
                      <ul className="mt-5 grid flex-1 content-start gap-2 text-sm">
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
                      <Link href={primaryHref} className={cn(buttonVariants({ variant: free ? "outline" : "default" }), "mt-6 h-11 text-sm font-semibold")}>
                        {session ? "Create New Shop" : p.trialDays > 0 && !free ? t("startTrial", { days: p.trialDays }) : t("getStarted")}
                      </Link>
                    </div>
                  );
                })}
              </div>
              {billing.taxPercent > 0 && <p className="mt-5 text-sm text-muted-foreground">{t("pricesExclTax", { tax: billing.taxName })}</p>}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

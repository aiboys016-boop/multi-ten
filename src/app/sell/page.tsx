import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, CheckCircle2, ExternalLink, Gift, Layers, MessageCircle, QrCode, RefreshCw, ShieldCheck, Smartphone, Store, Wallet, X } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { TryAnOrder } from "@/components/landing/try-an-order";
import { buttonVariants } from "@/components/ui/button";
import { getSession } from "@/lib/auth/session";
import { formatMoney } from "@/lib/billing/money";
import { FEATURE_KEYS, LIMIT_KEYS, UNLIMITED, readFeatures, readLimits } from "@/lib/billing/plans";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { getBilling, getBranding } from "@/lib/settings";
import { getBazaarDirectory } from "@/lib/store/directory";
import { cn } from "@/lib/utils";

const DEMO_STORE_SLUG = "sharma-shoes";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBranding().catch(() => null);
  const name = brand?.appName ?? "DigiDukaan";
  const baseUrl = env().APP_URL.replace(/\/$/, "");
  return {
    title: "For Sellers — Create Your Shop Website",
    description: "Give your local shop its own easy website with WhatsApp ordering, live stock, UPI QR, and dashboard — 0% commission.",
    alternates: { canonical: "/sell" },
    openGraph: {
      title: `Launch Your Shop Website | ${name}`,
      description: `Standalone storefront URL, live stock, WhatsApp orders, and direct UPI QR — 0% commission.`,
      type: "website",
      url: `${baseUrl}/sell`,
    },
  };
}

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
  const displayHost = new URL(env().APP_URL).host;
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
        {/* Clean Editorial Seller Hero */}
        <section className="atelier-wash border-b border-border">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
            <div className="lg:col-span-7">
              <p className="inline-flex items-center gap-2 rounded-full border border-[#b49b67]/40 bg-white px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#8a6f3f]">
                <span className="size-1.5 rounded-full bg-[#b49b67]" aria-hidden />
                Partner With Us · For Shopkeepers &amp; Brands
              </p>
              <h1 className="mt-4 font-serif text-4xl leading-[1.06] font-normal tracking-tight text-balance sm:text-5xl lg:text-6xl">
                Give your shop its own{" "}
                <span className="text-[#8a6f3f] italic">atelier website</span>{" "}
                and WhatsApp desk.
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

            {/* Obsidian Website Preview Frame with Champagne Gold Glow */}
            <div className="lg:col-span-5">
              <div
                className="overflow-hidden rounded-2xl border border-stone-800 bg-[#0c0a09] text-[#fafaf9] shadow-xl"
                style={{ backgroundImage: "radial-gradient(circle at 90% 10%, rgba(180,155,103,0.28), transparent 55%)" }}
              >
                <div className="flex items-center gap-2 border-b border-white/10 bg-white/5 px-4 py-3 text-xs">
                  <span className="flex gap-1.5" aria-hidden>
                    <span className="size-2.5 rounded-full bg-white/25" />
                    <span className="size-2.5 rounded-full bg-white/25" />
                    <span className="size-2.5 rounded-full bg-white/25" />
                  </span>
                  <span className="ms-2 truncate rounded-md bg-white/10 px-2.5 py-0.5 font-mono text-[11px] text-[#d8c49a]">
                    {displayHost}/store/your-shop
                  </span>
                </div>
                <div className="divide-y divide-white/10 px-5 py-2">
                  {[
                    { icon: Smartphone, title: "Your own Instagram bio link", desc: "Standalone page — zero competitor shops shown." },
                    { icon: Wallet, title: "Direct UPI QR payments", desc: "Exact bill QR straight to your UPI ID, 0% fee." },
                    { icon: QrCode, title: "Printable counter QR poster", desc: "One-click download for your physical shop desk." },
                  ].map(({ icon: Icon, title, desc }) => (
                    <div key={title} className="flex items-start gap-3.5 py-4">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#b49b67]/20 text-[#d8c49a] ring-1 ring-[#b49b67]/30">
                        <Icon className="size-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-white">{title}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-stone-300">{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Old DM Chaos vs 1-Link Flow */}
        <section className="border-b border-border bg-white">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <div className="mb-7 max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">Why Shops Switch</p>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">Stop losing buyers to 6 back-and-forth DM questions.</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-border bg-[#faf7f0] p-6">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">The Old WhatsApp / DM Way</p>
                <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
                  {["“Size kya hai? Color kaunsa?”", "“Address, pincode, phone number bhejo”", "“Payment karke screenshot bhejo”", "Buyers get tired and leave without ordering"].map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-border/80 text-foreground"><X className="size-3" /></span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-primary/25 bg-accent/50 p-6">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary">With One {brand.appName} Link</p>
                <ul className="mt-4 space-y-2.5 text-sm font-medium text-foreground">
                  {["Buyer picks size, variant & optional +₹99 gift box", "Clean itemized order arrives on your WhatsApp", "Exact-amount UPI QR paid straight to your bank", "1-tap Packed, Shipped, Refill & Review follow-ups"].map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check className="size-3" /></span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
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

        {/* Lightweight Flagship Bento Features */}
        <section className="border-b border-border bg-white">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <div className="mb-8 max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">Built for Local Retail</p>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">Everything a shop needs — zero heavy software.</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { icon: Layers, title: "3-Level Categories & Stock", desc: "Organize Clothes › Winter Wear › Hoodie with live counts that auto-decrement on order." },
                { icon: Gift, title: "+₹99 Gift Box & Card Upsell", desc: "Built for hampers, jewellery & boutiques — custom card notes ride right into the WhatsApp slip." },
                { icon: RefreshCw, title: "1-Tap Refill & Review", desc: "Turn past buyers into repeat revenue from Customers with pre-filled WhatsApp reminders." },
                { icon: MessageCircle, title: "Zero Ban Risk", desc: "Official wa.me links only — keep your main business WhatsApp safe with zero API fees." },
                { icon: Wallet, title: "Buyer Coupons & Direct UPI", desc: "Create festive or clearance promo codes per shop; money lands straight in your account." },
                { icon: ShieldCheck, title: "Full Seller + Admin Control", desc: "Sellers run their shop, stock & team. Platform admin manages approvals, plans & safety." },
              ].map(({ icon: Icon, title, desc }) => (
                <div key={title} className="card-lift rounded-2xl border border-border bg-[#faf7f0] p-6 transition-colors hover:bg-white">
                  <span className="flex size-10 items-center justify-center rounded-xl border border-[#b49b67]/30 bg-white text-[#8a6f3f]">
                    <Icon className="size-4" />
                  </span>
                  <h3 className="mt-4 font-serif text-xl text-foreground">{title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-stone-600 sm:text-sm">{desc}</p>
                </div>
              ))}
            </div>

            {/* Clean Dual Control Strip */}
            <div className="mt-8 grid gap-4 rounded-2xl border border-stone-800 bg-[#0c0a09] p-6 text-[#fafaf9] sm:grid-cols-2 sm:p-8" style={{ backgroundImage: "radial-gradient(circle at 90% 10%, rgba(180,155,103,0.24), transparent 55%)" }}>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#b49b67]">Shopkeeper Control (/app)</p>
                <p className="mt-2 font-serif text-2xl">Your shop, your rules.</p>
                <p className="mt-1.5 text-sm text-stone-300">Edit banner, colors, UPI ID, stock, coupons, staff roles, and 1-tap order updates from any phone.</p>
              </div>
              <div className="border-t border-white/10 pt-5 sm:border-s sm:border-t-0 sm:ps-8 sm:pt-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#d8c49a]">Platform Admin Control (/admin)</p>
                <p className="mt-2 font-serif text-2xl">Separated and locked down.</p>
                <p className="mt-1.5 text-sm text-stone-300">Verify or suspend shops, manage subscription plans, platform coupons, invoices, and branding securely.</p>
              </div>
            </div>

            {/* Built for Every Shop Type */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-foreground">
                <span className="me-1 text-stone-500">Works for:</span>
                {["Hampers & Gifts", "Jewellery", "Boutiques", "Shoes & Apparel", "Electronics"].map((kind) => (
                  <span key={kind} className="inline-flex items-center gap-1 rounded-full border border-border bg-[#faf7f0] px-3 py-1">
                    <CheckCircle2 className="size-3 text-[#8a6f3f]" /> {kind}
                  </span>
                ))}
              </div>
              <Link href={primaryHref} className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90">
                {primaryLabel} <ArrowRight className="size-4" />
              </Link>
            </div>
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
      <SiteFooter
        appName={brand.appName}
        logoUrl={brand.logoUrl}
        supportEmail={brand.supportEmail}
        cities={directory.cities}
        categories={directory.categories}
      />
    </div>
  );
}

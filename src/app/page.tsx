import Link from "next/link";
import { getTranslations } from "next-intl/server";
import {
  ArrowRight,
  BadgeCheck,
  Bot,
  Check,
  Inbox,
  Megaphone,
  MessageCircle,
  Scissors,
  ShoppingBag,
  Sparkles,
  Store,
  Users,
  Zap,
} from "lucide-react";
import { Brand } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";
import { formatMoney } from "@/lib/billing/money";
import { FEATURE_KEYS, LIMIT_KEYS, UNLIMITED, readFeatures, readLimits } from "@/lib/billing/plans";
import { db } from "@/lib/db";
import { getBilling, getBranding } from "@/lib/settings";
import { cn } from "@/lib/utils";

const CATEGORIES = [
  { icon: ShoppingBag, label: "Shoe & Sneaker Stores" },
  { icon: Store, label: "Clothing & Boutiques" },
  { icon: Scissors, label: "Salons & Beauty Parlors" },
  { icon: Zap, label: "Mobile & Electronics" },
  { icon: MessageCircle, label: "Local Bakeries & Cafes" },
];

export default async function HomePage() {
  const [t, b, brand, billing] = await Promise.all([
    getTranslations("home"),
    getTranslations("billing"),
    getBranding(),
    getBilling(),
  ]);
  const plans = billing.enabled
    ? await db.plan.findMany({
        where: { isActive: true, isPublic: true },
        orderBy: [{ sortOrder: "asc" }, { priceMonthly: "asc" }],
      })
    : [];

  const features = [
    {
      icon: Store,
      title: "Mini Digital Store",
      text: "Give every shop a clean /store link with sizes, photos, cart, and one-tap Order on WhatsApp.",
      highlight: true,
    },
    { icon: Inbox, title: t("featureInbox"), text: t("featureInboxText"), highlight: false },
    { icon: Sparkles, title: t("featureAi"), text: t("featureAiText"), highlight: false },
    { icon: Bot, title: t("featureBots"), text: t("featureBotsText"), highlight: false },
    { icon: Users, title: t("featureCrm"), text: t("featureCrmText"), highlight: false },
    { icon: Megaphone, title: t("featureCampaigns"), text: t("featureCampaignsText"), highlight: false },
  ];

  const steps = [
    { num: "01", title: "Connect WhatsApp", text: "Link your business number in 30 seconds via QR code or Official Meta Cloud API." },
    { num: "02", title: "Add Products or Services", text: "Upload photos, prices, and variants — your mobile store link goes live instantly." },
    { num: "03", title: "Sell & Support 24×7", text: "Orders land straight in your inbox & CRM while AI answers customer questions." },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Sticky Glass Navbar */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Brand appName={brand.appName} logoUrl={brand.logoUrl} className="min-w-0" />
          <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex md:ms-8">
            <a href="#features" className="transition-colors hover:text-foreground">Features</a>
            <a href="#how-it-works" className="transition-colors hover:text-foreground">How it works</a>
            <Link href="/store/sharma-shoes" className="transition-colors hover:text-primary">Live Store Demo</Link>
            {plans.length > 0 && <a href="#pricing" className="transition-colors hover:text-foreground">{t("pricing")}</a>}
          </nav>
          <div className="ms-auto flex items-center gap-2">
            <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              {t("signIn")}
            </Link>
            <Link href="/register" className={buttonVariants({ size: "sm" })}>
              {t("getStarted")}
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Split Hero + Realistic Live Phone Mockup */}
        <section className="relative overflow-hidden border-b bg-gradient-to-b from-primary/[0.04] via-background to-background">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:py-24">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary">
                <Sparkles className="size-3.5" />
                Built for local shops, boutiques &amp; salons
              </div>
              <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.4rem]">
                Turn every WhatsApp chat into a{" "}
                <span className="text-primary">24×7 digital store.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                No heavy website needed. Share one clean store link, accept orders directly on WhatsApp, manage every customer in a shared inbox, and let AI reply while you sleep.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/register" className={cn(buttonVariants({ size: "lg" }), "h-12 px-6 text-sm font-semibold shadow-sm")}>
                  {t("getStarted")}
                  <ArrowRight className="size-4" />
                </Link>
                <Link
                  href="/store/sharma-shoes"
                  className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-12 px-6 text-sm font-semibold")}
                >
                  <Store className="size-4 text-primary" />
                  Try Live Demo Store
                </Link>
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><Check className="size-4 text-primary" /> Setup in 2 minutes</span>
                <span className="inline-flex items-center gap-1.5"><Check className="size-4 text-primary" /> QR Code &amp; Official Meta API</span>
                <span className="inline-flex items-center gap-1.5"><Check className="size-4 text-primary" /> 100% Mobile-First</span>
              </div>
            </div>

            {/* Crisp Phone Preview */}
            <div className="flex justify-center lg:col-span-5 lg:justify-end">
              <div className="w-full max-w-[320px] rounded-[2.2rem] border-[6px] border-foreground/90 bg-background p-3 shadow-2xl">
                <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-muted-foreground/25" />
                <div className="flex items-center gap-2.5 rounded-xl border bg-card p-2.5 shadow-xs">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-extrabold text-primary-foreground">S</div>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1 truncate text-xs font-extrabold">
                      Sharma Shoes <BadgeCheck className="size-3.5 text-primary" />
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">Online · Replies instantly</p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {[
                    { name: "Air Max Runner", price: "₹1,299", mrp: "₹1,999", off: "35% OFF", tag: "UK 7–10" },
                    { name: "Classic White", price: "₹999", mrp: "₹1,499", off: "33% OFF", tag: "UK 6–9" },
                  ].map((item) => (
                    <div key={item.name} className="overflow-hidden rounded-xl border bg-card p-2">
                      <div className="relative flex aspect-[4/3] items-center justify-center rounded-lg bg-muted">
                        <ShoppingBag className="size-6 text-muted-foreground/60" />
                        <span className="absolute start-1.5 top-1.5 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">{item.off}</span>
                      </div>
                      <p className="mt-2 truncate text-xs font-bold">{item.name}</p>
                      <p className="text-[11px] text-muted-foreground">{item.tag}</p>
                      <div className="mt-1 flex items-center justify-between tabular-nums">
                        <span className="text-xs font-extrabold">{item.price}</span>
                        <span className="text-[11px] text-muted-foreground line-through">{item.mrp}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 rounded-xl border border-primary/20 bg-primary/10 p-3">
                  <div className="flex items-center justify-between text-xs font-bold text-primary">
                    <span className="inline-flex items-center gap-1.5"><MessageCircle className="size-3.5" /> New WhatsApp Order</span>
                    <span>#104</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-foreground/80">
                    Air Max Runner (UK 9) × 1 — <strong className="tabular-nums">₹1,299</strong>
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-primary">✓ Saved to CRM Contacts automatically</p>
                </div>
                <div className="mt-3 flex h-10 items-center justify-center rounded-xl bg-primary text-xs font-bold text-primary-foreground">
                  Send Order on WhatsApp →
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Built For Categories Strip */}
        <section className="border-b bg-muted/30">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
            <p className="mb-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Made for growing businesses selling on WhatsApp
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
              {CATEGORIES.map(({ icon: Icon, label }) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-2 rounded-full border bg-background px-3.5 py-1.5 text-xs font-semibold text-foreground/85 shadow-2xs"
                >
                  <Icon className="size-3.5 text-primary" />
                  {label}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Everything a shop needs to sell faster</h2>
            <p className="mt-3 text-base text-muted-foreground">
              Replace messy chat screenshots and notebooks with one fast, mobile-ready workspace.
            </p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, text, highlight }) => (
              <div
                key={title}
                className={cn(
                  "group rounded-2xl border bg-card p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md",
                  highlight && "border-primary/40 bg-primary/[0.03] ring-1 ring-primary/15",
                )}
              >
                <div
                  className={cn(
                    "inline-flex size-11 items-center justify-center rounded-xl",
                    highlight ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary",
                  )}
                >
                  <Icon className="size-5" />
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <h3 className="text-base font-bold">{title}</h3>
                  {highlight && (
                    <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-bold text-primary">NEW</span>
                  )}
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-y bg-muted/25">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-extrabold tracking-tight">Live in 3 simple steps</h2>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">Zero technical knowledge required.</p>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {steps.map((s) => (
                <div key={s.num} className="rounded-2xl border bg-background p-6 shadow-2xs">
                  <span className="inline-flex rounded-lg bg-primary/10 px-2.5 py-1 font-mono text-xs font-bold text-primary">
                    {s.num}
                  </span>
                  <h3 className="mt-4 text-base font-bold">{s.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        {plans.length > 0 && (
          <section id="pricing" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("pricing")}</h2>
              <p className="mt-3 text-muted-foreground">{t("pricingText")}</p>
            </div>
            <div className={cn("mt-12 grid gap-5 sm:grid-cols-2", plans.length >= 3 && "lg:grid-cols-3", plans.length >= 4 && "xl:grid-cols-4")}>
              {plans.map((p, idx) => {
                const limits = readLimits(p.limits);
                const planFeatures = readFeatures(p.features);
                const free = p.priceMonthly === 0 && p.priceYearly === 0;
                const popular = !free && idx === 1;
                return (
                  <div
                    key={p.id}
                    className={cn(
                      "relative flex flex-col rounded-2xl border bg-card p-6 transition-shadow hover:shadow-md",
                      popular && "border-primary ring-2 ring-primary/20 shadow-sm",
                    )}
                  >
                    {popular && (
                      <span className="absolute -top-3 start-6 rounded-full bg-primary px-3 py-0.5 text-[11px] font-bold text-primary-foreground">
                        Most Popular
                      </span>
                    )}
                    <h3 className="text-lg font-bold">{p.name}</h3>
                    {p.description && <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>}
                    <div className="mt-4 tabular-nums">
                      {free ? (
                        <span className="text-3xl font-extrabold">{b("free")}</span>
                      ) : p.priceMonthly > 0 ? (
                        <>
                          <span className="text-3xl font-extrabold">{formatMoney(p.priceMonthly, billing.currency)}</span>
                          <span className="text-sm text-muted-foreground"> / {b("per.MONTHLY")}</span>
                        </>
                      ) : (
                        <>
                          <span className="text-3xl font-extrabold">{formatMoney(p.priceYearly, billing.currency)}</span>
                          <span className="text-sm text-muted-foreground"> / {b("per.YEARLY")}</span>
                        </>
                      )}
                      {p.priceMonthly > 0 && p.priceYearly > 0 && (
                        <div className="mt-0.5 text-xs text-muted-foreground">{t("orYearly", { price: formatMoney(p.priceYearly, billing.currency) })}</div>
                      )}
                    </div>
                    <ul className="mt-5 grid flex-1 gap-2 text-sm">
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
                    <Link href="/register" className={cn(buttonVariants({ variant: popular ? "default" : free ? "outline" : "default" }), "mt-6 h-10 font-semibold")}>
                      {p.trialDays > 0 && !free ? t("startTrial", { days: p.trialDays }) : t("getStarted")}
                    </Link>
                  </div>
                );
              })}
            </div>
            {billing.taxPercent > 0 && <p className="mt-5 text-center text-xs text-muted-foreground">{t("pricesExclTax", { tax: billing.taxName })}</p>}
          </section>
        )}

        {/* Bottom CTA */}
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24">
          <div className="rounded-3xl border border-primary/20 bg-primary/5 px-6 py-12 text-center sm:px-12">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Ready to bring your shop onto WhatsApp?</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground sm:text-base">
              Launch your Mini Digital Store, connect WhatsApp, and start taking orders in minutes.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/register" className={cn(buttonVariants({ size: "lg" }), "h-11 px-6 font-semibold")}>
                {t("getStarted")}
                <ArrowRight className="size-4" />
              </Link>
              <Link href="/store/sharma-shoes" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-11 px-6 font-semibold")}>
                View Sharma Shoes Demo
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t bg-background">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <Brand appName={brand.appName} logoUrl={brand.logoUrl} />
          <div className="flex flex-wrap items-center gap-5 font-medium">
            <Link href="/store/sharma-shoes" className="hover:text-foreground">Live Store Demo</Link>
            <Link href="/login" className="hover:text-foreground">{t("signIn")}</Link>
            <Link href="/register" className="hover:text-foreground">{t("getStarted")}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

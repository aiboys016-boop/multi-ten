import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, MapPin, MessageCircle, QrCode, Smartphone, Users, Wallet } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { buttonVariants } from "@/components/ui/button";
import { getSession } from "@/lib/auth/session";
import { formatMoney } from "@/lib/billing/money";
import { FEATURE_KEYS, LIMIT_KEYS, UNLIMITED, readFeatures, readLimits } from "@/lib/billing/plans";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { getBilling, getBranding } from "@/lib/settings";
import { getBazaarDirectory } from "@/lib/store/directory";
import { cn } from "@/lib/utils";

const PREFERRED_SAMPLE_SLUGS = ["panchachuli-organic", "sharma-shoes"] as const;

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBranding().catch(() => null);
  const name = brand?.appName ?? "Dukzy";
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

/**
 * Calm, high-converting Atelier seller page built for local shopkeepers:
 * 5-second hero + real live shop preview -> 3 simple steps -> 4 clear benefits -> single closing CTA.
 * Zero internal `/admin` leaks, zero empty simulator boxes, full Hindi toggle support.
 */
export default async function SellPage() {
  const [locale, t, b, brand, billing, sampleStores, session, directory] = await Promise.all([
    getLocale(),
    getTranslations("home"),
    getTranslations("billing"),
    getBranding(),
    getBilling(),
    db.store.findMany({
      where: { isActive: true, slug: { in: [...PREFERRED_SAMPLE_SLUGS] } },
      select: { slug: true, name: true, city: true, coverUrl: true, logoUrl: true },
    }),
    getSession().catch(() => null),
    getBazaarDirectory().catch(() => ({ stores: [], products: [], categories: [], cities: [] })),
  ]);

  const hi = locale === "hi";
  const sampleStore =
    sampleStores.find((s) => s.slug === PREFERRED_SAMPLE_SLUGS[0]) ??
    sampleStores.find((s) => s.slug === PREFERRED_SAMPLE_SLUGS[1]) ??
    null;
  const fallbackDirStore = directory.stores.find((s) => s.coverImage) ?? null;
  const liveSample = sampleStore
    ? { slug: sampleStore.slug, name: sampleStore.name, city: sampleStore.city, cover: sampleStore.coverUrl, logo: sampleStore.logoUrl }
    : fallbackDirStore
      ? { slug: fallbackDirStore.slug, name: fallbackDirStore.name, city: fallbackDirStore.city, cover: fallbackDirStore.coverImage, logo: fallbackDirStore.logoUrl }
      : null;

  const displayHost = new URL(env().APP_URL).host;
  const primaryHref = session ? "/onboarding?new=1" : "/register";
  const primaryLabel = session
    ? hi ? "नई दुकान बनाएँ" : "Create New Shop"
    : hi ? "मुफ़्त में दुकान बनाएँ" : "Create Free Shop";

  const plans = billing.enabled
    ? await db.plan.findMany({
        where: { isActive: true, isPublic: true },
        orderBy: [{ sortOrder: "asc" }, { priceMonthly: "asc" }],
      })
    : [];

  const steps = hi
    ? [
        { icon: Smartphone, title: "फ़ोटो और दाम डालें", desc: "अपने फ़ोन से सामान, साफ़ दाम और कैटेगरी जोड़ें — 5 मिनट में कैटलॉग तैयार।" },
        { icon: QrCode, title: "एक लिंक और QR शेयर करें", desc: "Instagram बायो, WhatsApp स्टेटस, Google Maps और काउंटर पर प्रिंटेबल QR लगाएँ।" },
        { icon: MessageCircle, title: "सीधे WhatsApp पर ऑर्डर लें", desc: "ग्राहक खुद आइटम चुनकर साफ़ बिल भेजेगा — UPI या कैश से सीधा पेमेंट लें।" },
      ]
    : [
        { icon: Smartphone, title: "Add photos & prices", desc: "Upload products from your phone with clear prices and categories — ready in 5 minutes." },
        { icon: QrCode, title: "Share one link & QR", desc: "Put your link in Instagram bio, WhatsApp status, Google Maps, and download a counter QR poster." },
        { icon: MessageCircle, title: "Take direct orders", desc: "Customers pick what they want and send a neat bill to your WhatsApp — paid straight to you." },
      ];

  const benefits = hi
    ? [
        { icon: Wallet, title: "0% कमीशन · सीधा UPI", desc: "पूरा पैसा सीधे आपके बैंक/UPI में आता है। कोई छिपा शुल्क या कटौती नहीं।" },
        { icon: MessageCircle, title: "साफ़ WhatsApp ऑर्डर", desc: "आइटम, मात्रा, दाम और पता एक मैसेज में — बार-बार 'प्राइस बताओ' नहीं।" },
        { icon: QrCode, title: "डैशबोर्ड और स्टॉक हिसाब", desc: "पेंडिंग ऑर्डर, लाइव स्टॉक, ऑफ़र कूपन और पुराने ग्राहक एक ही फ़ोन स्क्रीन पर।" },
        { icon: Users, title: "स्टाफ़ और ऑप्शनल गिफ्ट बॉक्स", desc: "अपना लॉगिन शेयर किए बिना स्टाफ़ जोड़ें। ज़रूरत हो तो गिफ्ट बॉक्स/कार्ड नोट ऑन करें।" },
      ]
    : [
        { icon: Wallet, title: "0% commission · Direct UPI", desc: "Every rupee goes straight to your UPI ID or cash counter. No middleman cut." },
        { icon: MessageCircle, title: "Neat WhatsApp orders", desc: "Item, option, price & customer details arrive formatted — no endless back-and-forth DMs." },
        { icon: QrCode, title: "Orders & stock in one place", desc: "Track pending orders, live stock, coupons, and repeat buyers right from your phone." },
        { icon: Users, title: "Staff access & optional gifting", desc: "Invite helpers without sharing your owner login. Enable gift box & card notes whenever needed." },
      ];

  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <SiteHeader
        appName={brand.appName}
        logoUrl={brand.logoUrl}
        hi={hi}
        signedIn={Boolean(session)}
        cities={directory.cities}
        active="sell"
      />

      <main>
        {/* Calm 5-Second Hero + Real Live Storefront Card */}
        <section className="border-b border-border bg-[#faf7f0]">
          <div className="mx-auto grid max-w-6xl items-center gap-9 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-12 lg:gap-12 lg:py-16">
            <div className="min-w-0 lg:col-span-7">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.26em] text-[#8a6f3f]">
                {hi ? "0% कमीशन · लोकल दुकानदारों के लिए" : "0% Commission · For Local Shops"}
              </p>
              <h1 className="mt-3 font-serif text-[2.05rem] leading-[1.08] font-normal tracking-[-0.025em] text-[#0c0a09] sm:text-5xl lg:text-[3.75rem]">
                {hi ? "आपकी दुकान की अपनी वेबसाइट।" : "Your shop’s own website."}{" "}
                <span className="block italic text-[#8a6f3f]">
                  {hi ? "ऑर्डर सीधे WhatsApp पर।" : "Orders straight on WhatsApp."}
                </span>
              </h1>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-stone-700 sm:text-base">
                {hi
                  ? "ग्राहक आपकी फ़ोटो और दाम खुद देखें, आइटम चुनें और साफ़ ऑर्डर सीधा आपके WhatsApp पर भेजें। कोई ऐप नहीं, कोई कमीशन नहीं।"
                  : "Customers browse your photos and prices, pick their option, and send a neat order straight to your WhatsApp. No app installs, zero commission."}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-2.5 sm:gap-3">
                <Link prefetch={false}
                  href={primaryHref}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0c0a09] px-6 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#fafaf9] shadow-float transition-colors hover:bg-[#8a6f3f]"
                >
                  {primaryLabel} <ArrowRight className="size-3.5" />
                </Link>
                {session ? (
                  <Link prefetch={false}
                    href="/app/store"
                    className="inline-flex h-11 max-w-full items-center truncate rounded-full border border-[#d6cec2] bg-white px-5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#0c0a09] transition-colors hover:border-[#b49b67] hover:text-[#8a6f3f]"
                  >
                    {hi ? "मेरा स्टोर खोलें" : `Open ${session.org?.name ?? "Dashboard"}`}
                  </Link>
                ) : liveSample ? (
                  <Link prefetch={false}
                    href={`/store/${liveSample.slug}`}
                    className="inline-flex h-11 items-center gap-1.5 rounded-full border border-[#d6cec2] bg-white px-5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#0c0a09] transition-colors hover:border-[#b49b67] hover:text-[#8a6f3f]"
                  >
                    {hi ? "लाइव दुकान देखें" : "See Live Shop"} <ArrowUpRight className="size-3.5" />
                  </Link>
                ) : null}
              </div>

              {session && (
                <p className="mt-3 text-xs text-stone-500">
                  {hi
                    ? `${session.user.email} से लॉग इन हैं — नया स्टोर अलग वर्कस्पेस में खुलेगा।`
                    : `Signed in as ${session.user.email}. A new shop opens in its own separate workspace.`}
                </p>
              )}
            </div>

            {/* Real Live Storefront Proof Card (replaces abstract dark checklist box) */}
            <div className="min-w-0 lg:col-span-5">
              {liveSample ? (
                <Link prefetch={false}
                  href={`/store/${liveSample.slug}`}
                  className="group block overflow-hidden rounded-[1.5rem] border border-border bg-white p-2.5 shadow-[0_24px_60px_-28px_rgba(12,10,9,0.3)] transition-transform duration-300 hover:-translate-y-0.5"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#f3ede3]">
                    {liveSample.cover ? (
                      // eslint-disable-next-line @next/next/no-img-element -- real live shop cover photo
                      <img src={liveSample.cover} alt={liveSample.name} className="img-zoom h-full w-full object-cover object-center" />
                    ) : (
                      <div className="flex h-full items-center justify-center font-serif text-2xl text-stone-500">{liveSample.name}</div>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-3 px-2 pt-3.5 pb-1.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      {liveSample.logo && (
                        // eslint-disable-next-line @next/next/no-img-element -- real shop logo
                        <img src={liveSample.logo} alt="" className="size-9 shrink-0 rounded-full border border-border bg-white object-cover" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-serif text-lg leading-tight text-[#0c0a09] group-hover:text-[#8a6f3f]">
                          {liveSample.name}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-stone-500">
                          {liveSample.city && (
                            <>
                              <MapPin className="size-3 shrink-0 text-[#8a6f3f]" /> {liveSample.city} ·{" "}
                            </>
                          )}
                          <span className="truncate font-mono text-[10.5px]">{displayHost}/store/{liveSample.slug}</span>
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="size-4 shrink-0 text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#8a6f3f]" />
                  </div>
                </Link>
              ) : null}
              <p className="mt-2.5 text-center text-[10px] font-semibold uppercase tracking-[0.22em] text-stone-500">
                {hi ? `${brand.appName} पर चल रही असली दुकान` : `Real shop running on ${brand.appName}`}
              </p>
            </div>
          </div>
        </section>

        {/* How It Works — 3 Simple Steps (No Empty Simulator Boxes) */}
        <section className="border-b border-border bg-white">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#8a6f3f]">
                  {hi ? "कैसे काम करता है" : "How It Works"}
                </p>
                <h2 className="mt-1 font-serif text-2xl font-normal tracking-tight sm:text-4xl">
                  {hi ? "सिर्फ़ 3 आसान स्टेप्स" : "Live in 3 simple steps"}
                </h2>
              </div>
              <p className="text-xs text-stone-500 sm:text-sm">
                {hi ? "कोई कोडिंग या ऐप नहीं चाहिए।" : "No technical skills or app required."}
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3 md:gap-8">
              {steps.map(({ icon: Icon, title, desc }) => (
                <div key={title} className="flex flex-col border-b border-border/70 pb-6 last:border-b-0 last:pb-0 md:border-b-0 md:pb-0">
                  <span className="flex size-10 items-center justify-center rounded-full border border-[#b49b67]/35 bg-[#faf7f0] text-[#8a6f3f]">
                    <Icon className="size-4" />
                  </span>
                  <h3 className="mt-4 font-serif text-2xl font-normal text-[#0c0a09]">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-600">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4 Clear Benefits (Zero Jargon, Zero /admin Leak) */}
        <section className="border-b border-border bg-[#faf7f0]">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <div className="mb-8 border-b border-border pb-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#8a6f3f]">
                {hi ? "क्यों बदलें दुकानदार" : "What You Get"}
              </p>
              <h2 className="mt-1 font-serif text-2xl font-normal tracking-tight sm:text-4xl">
                {hi ? "जरूरी सबकुछ, बिना झंझट" : "Everything essential, nothing heavy"}
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {benefits.map(({ icon: Icon, title, desc }) => (
                <div key={title} className="rounded-[1.35rem] border border-border bg-white p-5 sm:p-6">
                  <div className="flex items-start gap-3.5">
                    <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full border border-[#b49b67]/30 bg-[#faf7f0] text-[#8a6f3f]">
                      <Icon className="size-4" />
                    </span>
                    <div>
                      <h3 className="font-serif text-xl font-normal text-[#0c0a09]">{title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-stone-600">{desc}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing (only shown when billing is enabled) */}
        {plans.length > 0 && (
          <section id="pricing" className="border-b border-border bg-white">
            <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#8a6f3f]">
                {hi ? "प्लान" : "Pricing"}
              </p>
              <h2 className="mt-1 font-serif text-2xl font-normal tracking-tight sm:text-4xl">{t("pricing")}</h2>
              <p className="mt-2 text-sm text-stone-600 sm:text-base">{t("pricingText")}</p>
              <div className={cn("mt-8 grid gap-4 sm:grid-cols-2", plans.length >= 3 && "lg:grid-cols-3", plans.length >= 4 && "xl:grid-cols-4")}>
                {plans.map((p) => {
                  const limits = readLimits(p.limits);
                  const planFeatures = readFeatures(p.features);
                  const free = p.priceMonthly === 0 && p.priceYearly === 0;
                  return (
                    <div key={p.id} className="flex flex-col rounded-[1.35rem] border border-border bg-[#faf7f0] p-6">
                      <h3 className="font-serif text-2xl font-normal">{p.name}</h3>
                      {p.description && <p className="mt-1 text-sm text-stone-600">{p.description}</p>}
                      <div className="mt-4 tabular-nums">
                        {free ? (
                          <span className="font-serif text-3xl">{b("free")}</span>
                        ) : (
                          <>
                            <span className="font-serif text-3xl">{formatMoney(p.priceMonthly || p.priceYearly, billing.currency)}</span>
                            <span className="text-sm text-stone-500"> / {b(p.priceMonthly > 0 ? "per.MONTHLY" : "per.YEARLY")}</span>
                          </>
                        )}
                      </div>
                      <ul className="mt-5 grid flex-1 content-start gap-2 text-sm">
                        {LIMIT_KEYS.map((k) => (
                          <li key={k} className="flex gap-2">
                            <Check className="mt-0.5 size-4 shrink-0 text-[#8a6f3f]" />
                            <span>{limits[k] === UNLIMITED ? b(`planLimitUnlimited.${k}`) : b(`planLimit.${k}`, { n: limits[k] })}</span>
                          </li>
                        ))}
                        {FEATURE_KEYS.filter((f) => planFeatures[f]).map((f) => (
                          <li key={f} className="flex gap-2">
                            <Check className="mt-0.5 size-4 shrink-0 text-[#8a6f3f]" />
                            <span>{b(`feature.${f}`)}</span>
                          </li>
                        ))}
                      </ul>
                      <Link prefetch={false} href={primaryHref} className={cn(buttonVariants({ variant: free ? "outline" : "default" }), "mt-6 h-11 rounded-full text-sm font-semibold")}>
                        {session ? (hi ? "नई दुकान बनाएँ" : "Create New Shop") : p.trialDays > 0 && !free ? t("startTrial", { days: p.trialDays }) : t("getStarted")}
                      </Link>
                    </div>
                  );
                })}
              </div>
              {billing.taxPercent > 0 && <p className="mt-5 text-sm text-stone-500">{t("pricesExclTax", { tax: billing.taxName })}</p>}
            </div>
          </section>
        )}

        {/* Quiet Single Closing CTA */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div
            className="flex flex-col items-start justify-between gap-6 rounded-[1.5rem] bg-[#0c0a09] p-7 text-[#fafaf9] sm:p-10 md:flex-row md:items-center"
            style={{ backgroundImage: "radial-gradient(circle at 88% 18%, rgba(180,155,103,0.28), transparent 55%)" }}
          >
            <div className="max-w-xl">
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#b49b67]">
                {hi ? "कपड़े · ऑर्गेनिक · ज्वैलरी · जूते · इलेक्ट्रॉनिक्स" : "Apparel · Organic · Jewellery · Shoes · Electronics"}
              </p>
              <h2 className="mt-2 font-serif text-3xl font-normal tracking-tight sm:text-4xl">
                {hi ? "अपनी दुकान 5 मिनट में ऑनलाइन लाएँ।" : "Bring your shop online in 5 minutes."}
              </h2>
              <p className="mt-2 text-sm text-stone-300">
                {hi
                  ? "कोई एडवांस नहीं, कोई ऑटो-चार्ज नहीं — लिंक पसंद आए तभी इस्तेमाल जारी रखें।"
                  : "No advance card, no hidden fees. Your standalone store link is ready right away."}
              </p>
            </div>
            <Link prefetch={false}
              href={primaryHref}
              className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-[#b49b67] px-7 text-[11px] font-bold uppercase tracking-[0.2em] text-[#0c0a09] transition-colors hover:bg-[#d8c49a]"
            >
              {primaryLabel} <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter
        appName={brand.appName}
        logoUrl={brand.logoUrl}
        supportEmail={brand.supportEmail}
        cities={directory.cities}
        categories={directory.categories}
        hi={hi}
      />
    </div>
  );
}

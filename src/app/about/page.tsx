import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Globe2, ShieldCheck, Store, Wallet } from "lucide-react";
import { getLocale } from "next-intl/server";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getSession } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { getBilling, getBranding } from "@/lib/settings";
import { getBazaarDirectory, safeJsonLd } from "@/lib/store/directory";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBranding().catch(() => null);
  const name = brand?.appName ?? "Dukzy";
  const baseUrl = env().APP_URL.replace(/\/$/, "");
  return {
    title: "About Us",
    description: `${name} helps independent local shops across cities launch fast, 0%-commission websites with WhatsApp ordering and direct UPI payments.`,
    alternates: { canonical: "/about" },
    openGraph: {
      title: `About ${name}`,
      description: `Multi-city digital storefronts built for independent retail shops, boutiques, and neighborhood businesses.`,
      type: "website",
      url: `${baseUrl}/about`,
    },
  };
}

export default async function AboutPage() {
  const [locale, brand, billing, dir, session] = await Promise.all([
    getLocale(),
    getBranding().catch(() => null),
    getBilling().catch(() => null),
    getBazaarDirectory().catch(() => ({ stores: [], products: [], categories: [], cities: [] })),
    getSession().catch(() => null),
  ]);
  const hi = locale === "hi";
  const appName = brand?.appName ?? "Dukzy";
  const baseUrl = env().APP_URL.replace(/\/$/, "");
  const operatorName = billing?.sellerName?.trim() || null;
  const operatorAddress = billing?.sellerAddress?.trim() || null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: `About ${appName}`,
    url: `${baseUrl}/about`,
    mainEntity: {
      "@type": "Organization",
      name: operatorName ?? appName,
      url: baseUrl,
      ...(brand?.supportEmail ? { email: brand.supportEmail } : {}),
    },
  };

  const pillars = [
    {
      icon: Wallet,
      tone: "bg-[#f3ede3] text-[#8a6f3f] border-[#b49b67]/30",
      title: hi ? "0% ऑर्डर कमीशन" : "0% Order Commission",
      body: hi
        ? "पैसे किसी मिडलमैन वॉलेट में नहीं फंसते। ग्राहक सीधे दुकानदार की UPI ID या कैश से भुगतान करता है।"
        : "Money never sits in a weekly payout wallet. Buyers pay the shopkeeper directly via UPI QR or cash.",
    },
    {
      icon: Store,
      tone: "bg-[#f3ede3] text-[#8a6f3f] border-[#b49b67]/30",
      title: hi ? "हर दुकान की अपनी पहचान" : "Standalone Shop Websites",
      body: hi
        ? "हर स्टोर को अपना साफ लिंक मिलता है — Instagram बायो, WhatsApp स्टेटस और Google Maps के लिए तैयार।"
        : "Every merchant gets a clean brand URL ready for Instagram bios, WhatsApp statuses, and Google Business profiles.",
    },
    {
      icon: Globe2,
      tone: "bg-[#f3ede3] text-[#8a6f3f] border-[#b49b67]/30",
      title: hi ? "सिर्फ एक शहर नहीं, मल्टी-सिटी" : "Built Beyond One City",
      body: hi
        ? "उत्तराखंड से लेकर भारत के हर शहर के रिटेल, बुटीक, ज्वेलरी, फुटवियर और होम ब्रांड्स के लिए डिज़ाइन किया गया।"
        : "Built as a scalable multi-city platform for retail shops, boutiques, jewellers, footwear stores, and local brands.",
    },
    {
      icon: ShieldCheck,
      tone: "bg-[#f3ede3] text-[#8a6f3f] border-[#b49b67]/30",
      title: hi ? "हल्का, तेज़ और SEO-फ़र्स्ट" : "Fast & Search-Engine Ready",
      body: hi
        ? "बिना भारी ऐप डाउनलोड किए हर स्टोर पेज Google और AI सर्च पर साफ स्ट्रक्चर्ड डेटा के साथ दिखता है।"
        : "Zero app install friction for buyers, and server-rendered pages with structured data so shops get discovered on Google.",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <SiteHeader appName={appName} logoUrl={brand?.logoUrl ?? null} hi={hi} signedIn={Boolean(session)} cities={dir.cities} />

      <main>
        <section className="atelier-wash border-b border-border">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <nav className="mb-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-stone-400" aria-label="Breadcrumb">
              <Link prefetch={false} href="/" className="hover:text-foreground">{hi ? "होम" : "Home"}</Link>
              <span className="mx-2 text-stone-300">/</span>
              <strong className="text-[#8a6f3f]">{hi ? "हमारे बारे में" : "About Us"}</strong>
            </nav>
            <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-8">
                <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#8a6f3f]">
                  {hi ? "हमारा मिशन" : "Our Mission"}
                </p>
                <h1 className="mt-2.5 font-serif text-4xl leading-[1.06] font-normal tracking-tight text-balance sm:text-6xl">
                  {hi ? (
                    <>
                      हर शहर की लोकल दुकान को{" "}
                      <span className="text-[#8a6f3f] italic">अपनी वेबसाइट देना।</span>
                    </>
                  ) : (
                    <>
                      Giving every independent shop{" "}
                      <span className="text-[#8a6f3f] italic">its own digital home.</span>
                    </>
                  )}
                </h1>
                <p className="mt-4 max-w-2xl text-base leading-relaxed font-light text-stone-600">
                  {hi
                    ? `${appName} कमीशन वाले डिलीवरी ऐप जैसा नहीं है। हम दुकानदारों को आसान, हल्का और तेज़ डिजिटल स्टोरफ्रंट देते हैं ताकि ग्राहक बिना ऐप डाउनलोड किए कैटलॉग देखें, WhatsApp पर ऑर्डर करें और सीधा पेमेंट करें।`
                    : `${appName} is not another high-commission delivery marketplace. We give local shopkeepers, boutiques, and emerging brands their own fast online storefront where customers browse live stock, order on WhatsApp, and pay directly.`}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-3 rounded-2xl border border-border bg-white p-5 text-center shadow-float tabular-nums lg:col-span-4">
                <div>
                  <p className="font-serif text-3xl text-[#0c0a09]">{dir.stores.length}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500">{hi ? "लाइव दुकानें" : "Shops"}</p>
                </div>
                <div>
                  <p className="font-serif text-3xl text-[#0c0a09]">{dir.cities.length}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500">{hi ? "शहर" : "Cities"}</p>
                </div>
                <div>
                  <p className="font-serif text-3xl text-[#8a6f3f]">0%</p>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500">{hi ? "कमीशन" : "Fee"}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="grid gap-4 sm:grid-cols-2">
            {pillars.map(({ icon: Icon, tone, title, body }) => (
              <div key={title} className="rounded-2xl border border-border bg-white p-6">
                <span className={`inline-flex size-10 items-center justify-center rounded-xl border ${tone}`}>
                  <Icon className="size-5" />
                </span>
                <h2 className="mt-4 text-lg font-bold">{title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </div>
            ))}
          </div>

          {dir.cities.length > 0 && (
            <div className="mt-10 rounded-2xl border border-border bg-[#faf7f0] p-6 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                {hi ? "मौजूदा शहर" : "Active Cities"}
              </p>
              <h2 className="mt-1 text-xl font-bold">{hi ? "अभी यहाँ दुकानें लाइव हैं" : "Where shops are live today"}</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {dir.cities.map((c) => (
                  <Link prefetch={false}
                    key={c}
                    href={`/bazaar?city=${encodeURIComponent(c)}`}
                    className="rounded-full border border-border bg-white px-4 py-1.5 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    {c}
                  </Link>
                ))}
                <Link prefetch={false}
                  href="/contact"
                  className="rounded-full border border-dashed border-primary/50 bg-accent px-4 py-1.5 text-sm font-semibold text-primary hover:bg-primary/10"
                >
                  {hi ? "+ अपना शहर जोड़ें" : "+ Bring your city"}
                </Link>
              </div>
            </div>
          )}

          {(operatorName || operatorAddress) && (
            <div className="mt-8 rounded-2xl border border-border bg-white p-6 text-sm text-muted-foreground">
              <p className="font-bold text-foreground">{hi ? "प्लेटफ़ॉर्म संचालक" : "Platform Operator"}</p>
              {operatorName && <p className="mt-1">{operatorName}</p>}
              {operatorAddress && <p className="whitespace-pre-line">{operatorAddress}</p>}
            </div>
          )}

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#0c0a09] p-6 text-[#fafaf9] sm:p-8" style={{ backgroundImage: "radial-gradient(circle at 90% 15%, rgba(180,155,103,0.28), transparent 54%)" }}>
            <div>
              <h2 className="font-serif text-2xl font-normal sm:text-3xl">
                {hi ? "अपनी दुकान ऑनलाइन लाने के लिए तैयार हैं?" : "Ready to launch your shop online?"}
              </h2>
              <p className="mt-1 text-sm text-stone-300">
                {hi ? "मिनटों में स्टोर सेटअप करें और लिंक शेयर करें।" : "Set up your storefront in minutes and share your link everywhere."}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link prefetch={false} href="/bazaar" className="inline-flex h-11 items-center rounded-lg border border-white/20 px-4 text-sm font-semibold text-white hover:bg-white/10">
                {hi ? "बाज़ार देखें" : "Explore Bazaar"}
              </Link>
              <Link prefetch={false} href="/sell" className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90">
                {hi ? "दुकान जोड़ें" : "Create your shop"} <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter appName={appName} logoUrl={brand?.logoUrl ?? null} supportEmail={brand?.supportEmail} cities={dir.cities} categories={dir.categories} hi={hi} />
    </div>
  );
}

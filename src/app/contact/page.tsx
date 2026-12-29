import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Mail, MapPin, MessageCircle, Store } from "lucide-react";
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
    title: "Contact Us",
    description: `Contact ${name} for merchant onboarding, multi-city partnerships, account support, or privacy requests.`,
    alternates: { canonical: "/contact" },
    openGraph: {
      title: `Contact ${name}`,
      description: `Reach the ${name} team for shop onboarding, city launches, or support.`,
      type: "website",
      url: `${baseUrl}/contact`,
    },
  };
}

export default async function ContactPage() {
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
  const supportEmail = brand?.supportEmail?.trim() || null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: `Contact ${appName}`,
    url: `${baseUrl}/contact`,
    ...(supportEmail
      ? {
          mainEntity: {
            "@type": "Organization",
            name: billing?.sellerName?.trim() || appName,
            email: supportEmail,
            url: baseUrl,
          },
        }
      : {}),
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <SiteHeader appName={appName} logoUrl={brand?.logoUrl ?? null} hi={hi} signedIn={Boolean(session)} cities={dir.cities} />

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <nav className="mb-4 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground" aria-label="Breadcrumb">
          <Link prefetch={false} href="/" className="hover:text-foreground">{hi ? "होम" : "Home"}</Link>
          <span className="mx-2 text-border">/</span>
          <strong className="text-primary">{hi ? "संपर्क करें" : "Contact"}</strong>
        </nav>

        <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
          {hi ? "संपर्क करें" : "Get in touch"}
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
          {hi
            ? "नई दुकान जोड़नी हो, अपने शहर में शुरुआत करनी हो, या खाते से जुड़ा कोई सवाल हो — नीचे सही विकल्प चुनें।"
            : "Whether you want to list a shop, bring the platform to your city, or need help with an account, choose the fastest route below."}
        </p>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          <div className="flex flex-col justify-between rounded-2xl border border-border bg-white p-6">
            <div>
              <span className="inline-flex size-10 items-center justify-center rounded-xl border border-[#b49b67]/30 bg-[#f3ede3] text-[#8a6f3f]">
                <Store className="size-5" />
              </span>
              <h2 className="mt-4 text-lg font-bold">{hi ? "दुकानदारों के लिए" : "List a Shop"}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {hi
                  ? "खुद अपनी दुकान का पेज बनाएँ, प्रोडक्ट जोड़ें और सीधा WhatsApp ऑर्डर चालू करें।"
                  : "Create your storefront yourself, add products or boutique services, and go live with WhatsApp ordering."}
              </p>
            </div>
            <Link prefetch={false} href="/sell" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
              {hi ? "शुरू करें" : "Go to For Sellers"} <ArrowRight className="size-4" />
            </Link>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-border bg-white p-6">
            <div>
              <span className="inline-flex size-10 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700">
                <MessageCircle className="size-5" />
              </span>
              <h2 className="mt-4 text-lg font-bold">{hi ? "किसी ऑर्डर के लिए" : "Order & Delivery Help"}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {hi
                  ? "हर ऑर्डर सीधे दुकानदार के WhatsApp पर जाता है। रिफंड, एक्सचेंज या डिलीवरी के लिए उसी दुकान के पेज से संपर्क करें।"
                  : "Every order goes straight to the independent shop. For delivery, exchange, or UPI payment questions, message that shop directly from its store page."}
              </p>
            </div>
            <Link prefetch={false} href="/bazaar" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline">
              {hi ? "दुकान खोजें" : "Find a shop"} <ArrowRight className="size-4" />
            </Link>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-border bg-white p-6">
            <div>
              <span className="inline-flex size-10 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-800">
                <Mail className="size-5" />
              </span>
              <h2 className="mt-4 text-lg font-bold">{hi ? "सपोर्ट और पार्टनरशिप" : "Platform Support & Cities"}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {supportEmail
                  ? hi
                    ? "पार्टनरशिप, रिपोर्ट, अकाउंट या गोपनीयता से जुड़े सवालों के लिए ईमेल करें।"
                    : "Email us for city partnerships, account help, abuse reports, or privacy/data deletion requests."
                  : hi
                    ? "एडमिन › सेटिंग्स में Support Email जोड़ने पर यहाँ सीधा संपर्क ईमेल दिखेगा।"
                    : "Direct support email can be configured by the platform administrator inside Admin › Settings."}
              </p>
            </div>
            {supportEmail ? (
              <a
                href={`mailto:${supportEmail}`}
                className="mt-6 inline-flex items-center gap-1.5 break-all text-sm font-semibold text-foreground hover:text-primary hover:underline"
              >
                {supportEmail} <ArrowRight className="size-4 shrink-0" />
              </a>
            ) : (
              <Link prefetch={false} href="/app/store" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground">
                {hi ? "डैशबोर्ड खोलें" : "Open Seller Dashboard"} <ArrowRight className="size-4" />
              </Link>
            )}
          </div>
        </div>

        {(billing?.sellerName || billing?.sellerAddress || dir.cities.length > 0) && (
          <div className="mt-8 flex flex-wrap items-start justify-between gap-6 rounded-2xl border border-border bg-[#faf7f0] p-6">
            {dir.cities.length > 0 && (
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-primary">
                  <MapPin className="size-3.5" /> {hi ? "सक्रिय शहर" : "Live Cities"}
                </p>
                <p className="mt-1.5 text-sm font-medium text-foreground">{dir.cities.join(" · ")}</p>
              </div>
            )}
            {(billing?.sellerName || billing?.sellerAddress) && (
              <div className="text-sm text-muted-foreground">
                {billing.sellerName && <p className="font-bold text-foreground">{billing.sellerName}</p>}
                {billing.sellerAddress && <p className="mt-0.5 whitespace-pre-line">{billing.sellerAddress}</p>}
              </div>
            )}
          </div>
        )}
      </main>

      <SiteFooter appName={appName} logoUrl={brand?.logoUrl ?? null} supportEmail={supportEmail} cities={dir.cities} categories={dir.categories} hi={hi} />
    </div>
  );
}

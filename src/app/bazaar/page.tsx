import type { Metadata } from "next";
import Link from "next/link";
import { getLocale } from "next-intl/server";
import { Store } from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { env } from "@/lib/env";
import { getBranding } from "@/lib/settings";
import { getBazaarDirectory, safeJsonLd } from "@/lib/store/directory";
import { BazaarBrowser } from "./bazaar-browser";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBranding().catch(() => null);
  const name = brand?.appName ?? "Dukzy";
  const baseUrl = env().APP_URL.replace(/\/$/, "");
  return {
    title: "Bazaar — Local Shops & Categories",
    description: `Browse local shops and categories on ${name}. Order straight on WhatsApp with instant UPI QR — no app download.`,
    metadataBase: new URL(baseUrl),
    alternates: { canonical: "/bazaar" },
    openGraph: {
      title: `Bazaar — Local Shops | ${name}`,
      description: `Discover verified neighborhood shops and order straight on WhatsApp.`,
      type: "website",
      url: `${baseUrl}/bazaar`,
    },
  };
}

export default async function BazaarPage() {
  const [locale, brand, directory] = await Promise.all([
    getLocale(),
    getBranding().catch(() => null),
    getBazaarDirectory().catch(() => ({ stores: [], products: [], categories: [], cities: [] })),
  ]);
  const hi = locale === "hi";
  const appName = brand?.appName ?? "Dukzy";
  const baseUrl = env().APP_URL.replace(/\/$/, "");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${appName} Local Bazaar`,
    url: `${baseUrl}/bazaar`,
    description: `Directory of local shops accepting WhatsApp orders and UPI payments.`,
    potentialAction: {
      "@type": "SearchAction",
      target: `${baseUrl}/bazaar?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
    hasPart: directory.categories.map((cat) => ({
      "@type": "CollectionPage",
      name: cat.name,
      url: `${baseUrl}/bazaar/${cat.slug}`,
    })),
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: directory.stores.length,
      itemListElement: directory.stores.map((shop, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: shop.name,
        url: `${baseUrl}/store/${shop.slug}`,
      })),
    },
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />

      <SiteHeader
        appName={appName}
        logoUrl={brand?.logoUrl ?? null}
        hi={hi}
        cities={directory.cities}
        active="bazaar"
      />

      <section className="atelier-wash border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <nav className="mb-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-stone-400" aria-label="Breadcrumb">
            <Link prefetch={false} href="/" className="hover:text-foreground">{hi ? "होम" : "Home"}</Link>
            <span className="mx-2 text-stone-300">/</span>
            <strong className="text-[#8a6f3f]">{hi ? "बाज़ार" : "Bazaar"}</strong>
          </nav>
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <h1 className="font-serif text-4xl leading-[1.06] font-normal tracking-[-0.02em] text-balance sm:text-6xl">
                {hi ? (
                  <>लोकल दुकानें एक बाज़ार में — <span className="text-[#8a6f3f] italic">सीधा WhatsApp ऑर्डर।</span></>
                ) : (
                  <>Local shops in one bazaar — <span className="text-[#8a6f3f] italic">order on WhatsApp.</span></>
                )}
              </h1>
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed font-light text-stone-600 sm:text-base">
                {hi
                  ? "कैटेगरी के हिसाब से दुकानें खोजें, लाइव स्टॉक देखें और सीधा WhatsApp या UPI QR से ऑर्डर करें।"
                  : "Browse neighborhood stores by category, check live stock, and send structured orders directly on WhatsApp or pay via UPI QR."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 lg:col-span-4 lg:justify-end">
              <Link prefetch={false}
                href="/sell"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0c0a09] px-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#fafaf9] shadow-float transition-colors hover:bg-[#8a6f3f]"
              >
                <Store className="size-4" /> {hi ? "अपनी दुकान जोड़ें" : "List your shop"}
              </Link>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-border pt-4 text-[10px] font-semibold uppercase tracking-[0.18em] tabular-nums text-stone-600">
            <span className="rounded-full border border-border bg-white px-3.5 py-1">{directory.stores.length} {hi ? "सक्रिय दुकानें" : "Active Shops"}</span>
            <span className="rounded-full border border-border bg-white px-3.5 py-1">{directory.categories.length} {hi ? "कैटेगरी" : "Categories"}</span>
            <span className="rounded-full border border-border bg-white px-3.5 py-1">{directory.products.length} {hi ? "लाइव आइटम" : "Live Items"}</span>
            <span className="rounded-full border border-[#b49b67]/40 bg-[#f3ede3] px-3.5 py-1 text-[#8a6f3f]">{hi ? "0% कमीशन · सीधा UPI" : "0% Commission · Direct UPI"}</span>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <BazaarBrowser
          appName={appName}
          stores={directory.stores}
          categories={directory.categories}
          products={directory.products}
          cities={directory.cities}
        />
      </main>
      <SiteFooter
        appName={appName}
        logoUrl={brand?.logoUrl ?? null}
        supportEmail={brand?.supportEmail}
        cities={directory.cities}
        categories={directory.categories}
        hi={hi}
      />
    </div>
  );
}

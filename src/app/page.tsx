import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { HomeClient } from "@/components/home/home-client";
import { env } from "@/lib/env";
import { getBranding, getCampaign } from "@/lib/settings";
import { getBazaarDirectory, safeJsonLd } from "@/lib/store/directory";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBranding().catch(() => null);
  const appName = brand?.appName ?? "DigiDukaan";
  const baseUrl = env().APP_URL.replace(/\/$/, "");
  return {
    title: `${appName} — Digital Websites & WhatsApp Orders for Local Shops`,
    description: `Browse independent local shops across cities or launch your own 0%-commission shop website with WhatsApp ordering and direct UPI payments.`,
    alternates: { canonical: "/" },
    openGraph: {
      title: `${appName} — Local Shops, One Tap Away`,
      description: `Standalone storefronts, live prices, WhatsApp orders, and direct UPI payments across cities.`,
      type: "website",
      url: baseUrl,
    },
  };
}

/**
 * Hyperlocal super-app style buyer homepage for DigiDukaan.
 * Full filterable directory lives at `/bazaar`; seller onboarding lives at `/sell`.
 */
export default async function HomePage() {
  const [locale, brand, campaign, directory] = await Promise.all([
    getLocale(),
    getBranding(),
    getCampaign().catch(() => null),
    getBazaarDirectory().catch(() => ({ stores: [], products: [], categories: [], cities: [] })),
  ]);
  const baseUrl = env().APP_URL.replace(/\/$/, "");
  const displayHost = new URL(baseUrl).host;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: brand.appName,
        url: baseUrl,
        potentialAction: {
          "@type": "SearchAction",
          target: `${baseUrl}/bazaar?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "Organization",
        name: brand.appName,
        url: baseUrl,
        ...(brand.supportEmail ? { email: brand.supportEmail } : {}),
        ...(directory.cities.length > 0 ? { areaServed: directory.cities } : {}),
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <HomeClient
        appName={brand.appName}
        logoUrl={brand.logoUrl}
        supportEmail={brand.supportEmail}
        displayHost={displayHost}
        hi={locale === "hi"}
        campaign={campaign?.enabled && campaign.title ? campaign : null}
        stores={directory.stores}
        categories={directory.categories}
        products={directory.products}
        cities={directory.cities}
      />
    </>
  );
}

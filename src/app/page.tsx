import { getLocale } from "next-intl/server";
import { HomeClient } from "@/components/home/home-client";
import { getSession } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { getBranding } from "@/lib/settings";
import { getBazaarDirectory, safeJsonLd } from "@/lib/store/directory";

export const dynamic = "force-dynamic";

/**
 * Hyperlocal super-app style buyer homepage for DigiDukaan.
 * Full filterable directory lives at `/bazaar`; seller onboarding lives at `/sell`.
 */
export default async function HomePage() {
  const [locale, brand, directory, session] = await Promise.all([
    getLocale(),
    getBranding(),
    getBazaarDirectory().catch(() => ({ stores: [], products: [], categories: [], cities: [] })),
    getSession().catch(() => null),
  ]);
  const baseUrl = env().APP_URL.replace(/\/$/, "");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: brand.appName,
    url: baseUrl,
    potentialAction: {
      "@type": "SearchAction",
      target: `${baseUrl}/bazaar?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <HomeClient
        appName={brand.appName}
        logoUrl={brand.logoUrl}
        hi={locale === "hi"}
        signedIn={Boolean(session)}
        stores={directory.stores}
        categories={directory.categories}
        products={directory.products}
        cities={directory.cities}
      />
    </>
  );
}

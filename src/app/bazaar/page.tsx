import type { Metadata } from "next";
import Link from "next/link";
import { Store } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { getSession } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { getBranding } from "@/lib/settings";
import { getBazaarDirectory, safeJsonLd } from "@/lib/store/directory";
import { BazaarBrowser } from "./bazaar-browser";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBranding().catch(() => null);
  const name = brand?.appName ?? "DigiDukaan";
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
  const [brand, directory, session] = await Promise.all([
    getBranding().catch(() => null),
    getBazaarDirectory().catch(() => ({ stores: [], products: [], categories: [], cities: [] })),
    getSession().catch(() => null),
  ]);
  const appName = brand?.appName ?? "DigiDukaan";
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
        signedIn={Boolean(session)}
        cities={directory.cities}
        active="bazaar"
      />

      <section className="border-b bg-muted">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <nav className="mb-4 text-sm text-muted-foreground" aria-label="Breadcrumb">
            <Link href="/" className="hover:underline">Home</Link>
            <span className="mx-2">/</span>
            <strong className="text-foreground">Bazaar</strong>
          </nav>
          <h1 className="max-w-3xl text-4xl leading-tight font-extrabold tracking-tight text-balance sm:text-5xl">
            Local shops in one bazaar — order on WhatsApp.
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
            Browse verified neighborhood stores by category, check live stock, and send your order directly on WhatsApp or pay via UPI QR.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3 text-sm font-semibold tabular-nums">
            <span className="rounded-md border bg-background px-3 py-1.5">{directory.stores.length} Active Shops</span>
            <span className="rounded-md border bg-background px-3 py-1.5">{directory.categories.length} Categories</span>
            <span className="rounded-md border bg-background px-3 py-1.5">{directory.products.length} Live Items</span>
            <Link href="/register" className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-1.5 text-primary-foreground hover:opacity-90">
              <Store className="size-4" /> List your shop free
            </Link>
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
    </div>
  );
}

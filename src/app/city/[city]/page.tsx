import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { ArrowRight, MapPin, Package, Store } from "lucide-react";
import { ShopCard } from "@/components/shop-card";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { env } from "@/lib/env";
import { getBranding } from "@/lib/settings";
import { getBazaarDirectory, safeJsonLd } from "@/lib/store/directory";
import { categorySlug } from "@/lib/store/drive";
import { formatPrice, productHref } from "@/lib/store/format";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ city: string }> };

function resolveCity(cities: string[], slug: string): string | null {
  const normalized = slug.trim().toLowerCase();
  return cities.find((c) => categorySlug(c) === normalized) ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city } = await params;
  const [brand, dir] = await Promise.all([
    getBranding().catch(() => null),
    getBazaarDirectory().catch(() => ({ stores: [], products: [], categories: [], cities: [] })),
  ]);
  const cityName = resolveCity(dir.cities, city);
  if (!cityName) return {};

  const appName = brand?.appName ?? "Dukzy";
  const baseUrl = env().APP_URL.replace(/\/$/, "");
  const citySlug = categorySlug(cityName);
  const count = dir.stores.filter((s) => (s.city ?? "").toLowerCase() === cityName.toLowerCase()).length;
  const title = `Local Shops in ${cityName} — WhatsApp Orders & Direct UPI`;
  const description = `Browse ${count} independent local ${count === 1 ? "shop" : "shops"} in ${cityName} on ${appName}. Live prices, direct WhatsApp ordering, and 0%-commission UPI payments.`;

  return {
    metadataBase: new URL(baseUrl),
    title,
    description,
    alternates: { canonical: `/city/${citySlug}` },
    openGraph: {
      title: `${title} | ${appName}`,
      description,
      type: "website",
      url: `${baseUrl}/city/${citySlug}`,
    },
  };
}

/** Auto-generated per-city SEO landing page driven directly by active stores in Neon DB */
export default async function CityLandingPage({ params }: Props) {
  const { city } = await params;
  const [locale, brand, dir] = await Promise.all([
    getLocale(),
    getBranding().catch(() => null),
    getBazaarDirectory().catch(() => ({ stores: [], products: [], categories: [], cities: [] })),
  ]);
  const hi = locale === "hi";
  const cityName = resolveCity(dir.cities, city);
  if (!cityName) notFound();

  const appName = brand?.appName ?? "Dukzy";
  const baseUrl = env().APP_URL.replace(/\/$/, "");
  const citySlug = categorySlug(cityName);
  const cityStores = dir.stores.filter((s) => (s.city ?? "").toLowerCase() === cityName.toLowerCase());
  const storeSlugs = new Set(cityStores.map((s) => s.slug));
  const cityProducts = dir.products.filter((p) => storeSlugs.has(p.storeSlug));

  const catMap = new Map<string, { name: string; slug: string; count: number }>();
  for (const p of cityProducts) {
    const prev = catMap.get(p.categorySlug);
    if (prev) prev.count += 1;
    else catMap.set(p.categorySlug, { name: p.categoryName, slug: p.categorySlug, count: 1 });
  }
  const cityCats = [...catMap.values()].sort((a, b) => b.count - a.count);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
          { "@type": "ListItem", position: 2, name: "Bazaar", item: `${baseUrl}/bazaar` },
          { "@type": "ListItem", position: 3, name: cityName, item: `${baseUrl}/city/${citySlug}` },
        ],
      },
      {
        "@type": "CollectionPage",
        name: `Local Shops in ${cityName} — ${appName}`,
        url: `${baseUrl}/city/${citySlug}`,
        about: { "@type": "City", name: cityName },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: cityStores.length,
          itemListElement: cityStores.map((shop, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            name: shop.name,
            url: `${baseUrl}/store/${shop.slug}`,
          })),
        },
      },
    ],
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />

      <SiteHeader
        appName={appName}
        logoUrl={brand?.logoUrl ?? null}
        hi={hi}
        cities={dir.cities}
        city={cityName}
        active="bazaar"
      />

      <section className="atelier-wash border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <nav className="mb-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-stone-400" aria-label="Breadcrumb">
            <Link prefetch={false} href="/" className="hover:text-foreground">Home</Link>
            <span className="mx-2 text-stone-300">/</span>
            <Link prefetch={false} href="/bazaar" className="hover:text-foreground">Bazaar</Link>
            <span className="mx-2 text-stone-300">/</span>
            <strong className="text-[#8a6f3f]">{cityName}</strong>
          </nav>

          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <p className="inline-flex items-center gap-1.5 rounded-full border border-[#b49b67]/40 bg-white px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#8a6f3f]">
                <MapPin className="size-3" /> {cityName} · {cityStores.length} {cityStores.length === 1 ? "shop" : "shops"} · {cityProducts.length} items
              </p>
              <h1 className="mt-4 font-serif text-4xl leading-[1.06] font-normal tracking-[-0.02em] text-balance sm:text-6xl">
                Local shops in <span className="text-[#8a6f3f] italic">{cityName}.</span>
              </h1>
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed font-light text-stone-600 sm:text-base">
                Browse independent stores in {cityName} with standalone digital storefronts, live stock, direct WhatsApp orders, and instant UPI — 0% commission.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 lg:col-span-4 lg:justify-end">
              <Link prefetch={false}
                href="/sell"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0c0a09] px-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#fafaf9] shadow-float transition-colors hover:bg-[#8a6f3f]"
              >
                <Store className="size-3.5" /> List Your Shop Free
              </Link>
            </div>
          </div>

          {cityCats.length > 0 && (
            <div className="mt-6 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
              {cityCats.map((cat) => (
                <Link prefetch={false}
                  key={cat.slug}
                  href={`/bazaar/${cat.slug}?city=${encodeURIComponent(cityName)}`}
                  className="shrink-0 rounded-full border border-[#d6cec2] bg-white px-3.5 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:border-[#b49b67] hover:text-[#8a6f3f]"
                >
                  {cat.name} <span className="ms-1 text-stone-400 tabular-nums">{cat.count}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <section>
          <div className="mb-6 flex items-end justify-between gap-4 border-b border-border pb-3">
            <h2 className="font-serif text-2xl font-normal sm:text-3xl">{hi ? `${cityName} की दुकानें` : `Shops in ${cityName}`}</h2>
            <Link prefetch={false} href="/bazaar" className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8a6f3f] hover:text-[#0c0a09]">
              {hi ? "सभी शहर" : "All cities"} <ArrowRight className="size-3.5" />
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cityStores.map((shop) => (
              <ShopCard key={shop.id} shop={shop} appName={appName} hi={hi} />
            ))}
          </div>
        </section>

        {cityProducts.length > 0 && (
          <section className="mt-14">
            <div className="mb-6 flex items-end justify-between gap-4 border-b border-border pb-3">
              <h2 className="font-serif text-2xl font-normal sm:text-3xl">Featured Pieces in {cityName}</h2>
              <Link prefetch={false} href={`/bazaar?city=${encodeURIComponent(cityName)}`} className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8a6f3f] hover:text-[#0c0a09]">
                View catalog <ArrowRight className="size-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
              {cityProducts.slice(0, 12).map((p) => (
                <Link prefetch={false}
                  key={p.id}
                  href={productHref(p.storeSlug, { id: p.id, name: p.name }, cityProducts.filter((x) => x.storeSlug === p.storeSlug))}
                  className="group card-lift flex flex-col overflow-hidden rounded-[1.4rem] border border-border bg-white p-2.5"
                >
                  <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-[#f3ede3]">
                    {p.image ? (
                      // eslint-disable-next-line @next/next/no-img-element -- clean product photo
                      <img src={p.image} alt={p.name} loading="lazy" className="img-zoom h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-stone-400">
                        <Package className="size-8" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col px-1.5 pt-3 pb-1">
                    <p className="truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8a6f3f]">{p.storeName}</p>
                    <p className="mt-0.5 line-clamp-1 font-serif text-base text-[#0c0a09]">{p.name}</p>
                    <p className="mt-2 text-sm font-semibold tabular-nums text-stone-700">{formatPrice(p.price, p.currency)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <SiteFooter
        appName={appName}
        logoUrl={brand?.logoUrl ?? null}
        supportEmail={brand?.supportEmail ?? null}
        cities={dir.cities}
        categories={dir.categories}
        hi={hi}
      />
    </div>
  );
}

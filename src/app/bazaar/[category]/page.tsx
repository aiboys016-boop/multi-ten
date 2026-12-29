import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { Package } from "lucide-react";
import { ShopCard } from "@/components/shop-card";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { env } from "@/lib/env";
import { getBranding } from "@/lib/settings";
import { getBazaarDirectory, safeJsonLd } from "@/lib/store/directory";
import { formatPrice, productHref } from "@/lib/store/format";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ city?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const [brand, dir] = await Promise.all([
    getBranding().catch(() => null),
    getBazaarDirectory().catch(() => ({ stores: [], products: [], categories: [] })),
  ]);
  const cat = dir.categories.find((c) => c.slug === category);
  if (!cat) return {};
  const appName = brand?.appName ?? "Dukzy";
  const baseUrl = env().APP_URL.replace(/\/$/, "");
  return {
    title: `${cat.name} — Local Shops & Products`,
    description: `Explore ${cat.shopCount} local shops and ${cat.productCount} ${cat.name.toLowerCase()} items on ${appName}. Order directly on WhatsApp.`,
    metadataBase: new URL(baseUrl),
    alternates: { canonical: `/bazaar/${cat.slug}` },
    openGraph: {
      title: `${cat.name} | ${appName}`,
      description: `Browse ${cat.name.toLowerCase()} from local sellers and order on WhatsApp.`,
      type: "website",
      url: `${baseUrl}/bazaar/${cat.slug}`,
      ...(cat.image ? { images: [cat.image] } : {}),
    },
  };
}

export default async function BazaarCategoryPage({ params, searchParams }: Props) {
  const [{ category }, sp, locale, brand, dir] = await Promise.all([
    params,
    searchParams,
    getLocale(),
    getBranding().catch(() => null),
    getBazaarDirectory().catch(() => ({ stores: [], products: [], categories: [], cities: [] })),
  ]);
  const hi = locale === "hi";
  const cat = dir.categories.find((c) => c.slug === category);
  if (!cat) notFound();

  const cityFilter = typeof sp.city === "string" && sp.city.trim() && sp.city.toUpperCase() !== "ALL" ? sp.city.trim() : "";
  const cityLower = cityFilter.toLowerCase();
  const appName = brand?.appName ?? "Dukzy";
  const baseUrl = env().APP_URL.replace(/\/$/, "");
  const catStores = dir.stores.filter(
    (s) => s.categories.some((c) => c.slug === cat.slug) && (!cityLower || (s.city ?? "").toLowerCase() === cityLower),
  );
  const storeSlugs = new Set(catStores.map((s) => s.slug));
  const catProducts = dir.products.filter(
    (p) => p.categorySlug === cat.slug && (!cityLower || storeSlugs.has(p.storeSlug)),
  );
  const siblingsByStore = new Map<string, { id: string; name: string }[]>();
  for (const p of dir.products) {
    const arr = siblingsByStore.get(p.storeSlug);
    if (arr) arr.push({ id: p.id, name: p.name });
    else siblingsByStore.set(p.storeSlug, [{ id: p.id, name: p.name }]);
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
          { "@type": "ListItem", position: 2, name: "Bazaar", item: `${baseUrl}/bazaar` },
          { "@type": "ListItem", position: 3, name: cat.name, item: `${baseUrl}/bazaar/${cat.slug}` },
        ],
      },
      {
        "@type": "CollectionPage",
        name: `${cat.name} — ${appName}`,
        url: `${baseUrl}/bazaar/${cat.slug}`,
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: catProducts.length,
          itemListElement: catProducts.slice(0, 30).map((p, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            name: p.name,
            url: `${baseUrl}${productHref(p.storeSlug, { id: p.id, name: p.name }, siblingsByStore.get(p.storeSlug))}`,
          })),
        },
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#fafaf9] text-[#0c0a09]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />

      <SiteHeader
        appName={appName}
        logoUrl={brand?.logoUrl ?? null}
        hi={hi}
        cities={dir.cities}
        active="bazaar"
      />

      <section className="atelier-wash border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-11">
          <nav className="mb-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-stone-400" aria-label="Breadcrumb">
            <Link prefetch={false} href="/" className="hover:text-foreground">{hi ? "होम" : "Home"}</Link>
            <span className="mx-2 text-stone-300">/</span>
            <Link prefetch={false} href="/bazaar" className="hover:text-foreground">{hi ? "बाज़ार" : "Bazaar"}</Link>
            <span className="mx-2 text-stone-300">/</span>
            <strong className="text-[#8a6f3f]">{cat.name}</strong>
          </nav>
          <h1 className="font-serif text-4xl leading-[1.06] font-normal tracking-[-0.02em] sm:text-5xl">
            {cat.name}<span className="text-[#b49b67]">.</span>
          </h1>
          <p className="mt-2.5 text-sm font-light text-stone-600 tabular-nums sm:text-base">
            {catStores.length} {catStores.length === 1 ? "shop" : "shops"} · {catProducts.length} {catProducts.length === 1 ? "piece" : "pieces"} — direct WhatsApp & UPI orders, 0% commission.
          </p>
          <div className="mt-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            <Link prefetch={false} href="/bazaar" className="shrink-0 rounded-full border border-[#d6cec2] bg-white px-3.5 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:border-[#b49b67] hover:text-[#8a6f3f]">
              All Categories
            </Link>
            {dir.categories.map((other) => (
              <Link prefetch={false}
                key={other.slug}
                href={`/bazaar/${other.slug}`}
                className={
                  other.slug === cat.slug
                    ? "shrink-0 rounded-full border border-[#0c0a09] bg-[#0c0a09] px-3.5 py-1.5 text-xs font-semibold text-[#fafaf9]"
                    : "shrink-0 rounded-full border border-[#d6cec2] bg-white px-3.5 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:border-[#b49b67] hover:text-[#8a6f3f]"
                }
              >
                {other.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6">
        <section>
          <div className="mb-6 flex items-end justify-between gap-4 border-b border-border pb-3">
            <h2 className="font-serif text-2xl font-normal sm:text-3xl">Pieces ({catProducts.length})</h2>
          </div>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            {catProducts.map((p) => {
              const off = p.compareAtPrice && p.compareAtPrice > p.price ? Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100) : 0;
              return (
                <Link prefetch={false}
                  key={p.id}
                  href={productHref(p.storeSlug, { id: p.id, name: p.name }, siblingsByStore.get(p.storeSlug))}
                  className="group card-lift flex flex-col overflow-hidden rounded-[1.4rem] border border-border bg-white p-2.5"
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-[#f3ede3]">
                    {p.image ? (
                      // eslint-disable-next-line @next/next/no-img-element -- product photo or Drive proxy
                      <img src={p.image} alt={p.name} loading="lazy" className="img-zoom h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-stone-400"><Package className="size-8" /></div>
                    )}
                    {off > 0 && (
                      <span className="absolute start-2.5 top-2.5 rounded-full bg-[#0c0a09]/85 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#fafaf9] backdrop-blur-md">
                        −{off}%
                      </span>
                    )}
                    {p.stock !== null && p.stock <= 5 && (
                      <span className="absolute end-2.5 top-2.5 rounded-full bg-[#faf7f0]/95 px-2 py-0.5 text-[10px] font-semibold text-[#8a6f3f] backdrop-blur-md">
                        Only {p.stock} left
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col px-1.5 pt-3 pb-1">
                    <p className="truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8a6f3f]">{p.storeName}</p>
                    <p className="mt-0.5 line-clamp-2 font-serif text-[15px] leading-snug text-[#0c0a09] group-hover:text-[#8a6f3f] sm:text-base">{p.name}</p>
                    <div className="mt-auto flex items-baseline gap-1.5 pt-2 tabular-nums">
                      <span className="font-serif text-base font-semibold text-[#0c0a09]">{formatPrice(p.price, p.currency)}</span>
                      {p.compareAtPrice && p.compareAtPrice > p.price && (
                        <span className="text-[11px] text-stone-400 line-through">{formatPrice(p.compareAtPrice, p.currency)}</span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section>
          <div className="mb-6 flex items-end justify-between gap-4 border-b border-border pb-3">
            <h2 className="font-serif text-2xl font-normal sm:text-3xl">{hi ? `${cat.name} बेचने वाली दुकानें` : `Shops selling ${cat.name}`}</h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {catStores.map((shop) => (
              <ShopCard key={shop.id} shop={shop} appName={appName} hi={hi} />
            ))}
          </div>
        </section>
      </main>
      <SiteFooter
        appName={appName}
        logoUrl={brand?.logoUrl ?? null}
        supportEmail={brand?.supportEmail}
        cities={dir.cities}
        categories={dir.categories}
        hi={hi}
      />
    </div>
  );
}

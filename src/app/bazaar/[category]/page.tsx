import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, MessageCircle, Package } from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { env } from "@/lib/env";
import { getBranding } from "@/lib/settings";
import { getBazaarDirectory, safeJsonLd } from "@/lib/store/directory";
import { formatPrice } from "@/lib/store/format";
import { boardOf } from "@/lib/store/theme";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const [brand, dir] = await Promise.all([
    getBranding().catch(() => null),
    getBazaarDirectory().catch(() => ({ stores: [], products: [], categories: [] })),
  ]);
  const cat = dir.categories.find((c) => c.slug === category);
  if (!cat) return {};
  const appName = brand?.appName ?? "DigiDukaan";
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

export default async function BazaarCategoryPage({ params }: Props) {
  const { category } = await params;
  const [brand, dir] = await Promise.all([
    getBranding().catch(() => null),
    getBazaarDirectory().catch(() => ({ stores: [], products: [], categories: [], cities: [] })),
  ]);
  const cat = dir.categories.find((c) => c.slug === category);
  if (!cat) notFound();

  const appName = brand?.appName ?? "DigiDukaan";
  const baseUrl = env().APP_URL.replace(/\/$/, "");
  const catProducts = dir.products.filter((p) => p.categorySlug === cat.slug);
  const catStores = dir.stores.filter((s) => s.categories.some((c) => c.slug === cat.slug));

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
            url: `${baseUrl}/store/${p.storeSlug}?p=${encodeURIComponent(p.id)}`,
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
        cities={dir.cities}
        active="bazaar"
      />

      <section className="border-b bg-muted">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <nav className="mb-3 text-sm text-muted-foreground" aria-label="Breadcrumb">
            <Link href="/" className="hover:underline">Home</Link>
            <span className="mx-2">/</span>
            <Link href="/bazaar" className="hover:underline">Bazaar</Link>
            <span className="mx-2">/</span>
            <strong className="text-foreground">{cat.name}</strong>
          </nav>
          <h1 className="text-4xl leading-tight font-extrabold tracking-tight sm:text-5xl">{cat.name}</h1>
          <p className="mt-3 text-base text-muted-foreground tabular-nums">
            {catStores.length} {catStores.length === 1 ? "shop" : "shops"} · {catProducts.length} {catProducts.length === 1 ? "item" : "items"} available to order on WhatsApp.
          </p>
          <div className="mt-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            <Link href="/bazaar" className="shrink-0 rounded-md border bg-background px-3 py-1.5 text-sm font-semibold hover:border-primary">
              All Categories
            </Link>
            {dir.categories.map((other) => (
              <Link
                key={other.slug}
                href={`/bazaar/${other.slug}`}
                className={
                  other.slug === cat.slug
                    ? "shrink-0 rounded-md bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground"
                    : "shrink-0 rounded-md border bg-background px-3 py-1.5 text-sm font-semibold hover:border-primary"
                }
              >
                {other.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-12 sm:px-6">
        <section>
          <h2 className="mb-5 text-2xl font-extrabold tracking-tight">Products ({catProducts.length})</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {catProducts.map((p) => {
              const off = p.compareAtPrice && p.compareAtPrice > p.price ? Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100) : 0;
              return (
                <Link
                  key={p.id}
                  href={`/store/${p.storeSlug}?p=${encodeURIComponent(p.id)}`}
                  className="group flex flex-col overflow-hidden rounded-xl border bg-card transition-all hover:border-primary hover:shadow-md"
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-muted">
                    {p.image ? (
                      // eslint-disable-next-line @next/next/no-img-element -- product photo or Drive proxy
                      <img src={p.image} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-muted-foreground"><Package className="size-8" /></div>
                    )}
                    {off > 0 && (
                      <span className="absolute start-2 top-2 rounded-md bg-emerald-700 px-2 py-0.5 text-[11px] font-bold text-white">
                        {off}% OFF
                      </span>
                    )}
                    {p.stock !== null && p.stock <= 5 && (
                      <span className="absolute end-2 top-2 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                        Only {p.stock} left
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-3">
                    <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{p.storeName}</p>
                    <p className="mt-0.5 line-clamp-1 text-sm font-bold">{p.name}</p>
                    <div className="mt-auto flex items-baseline gap-1.5 pt-1.5 tabular-nums">
                      <span className="text-base font-extrabold">{formatPrice(p.price, p.currency)}</span>
                      {p.compareAtPrice && p.compareAtPrice > p.price && (
                        <span className="text-xs text-muted-foreground line-through">{formatPrice(p.compareAtPrice, p.currency)}</span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className="mb-5 text-2xl font-extrabold tracking-tight">Shops selling {cat.name}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {catStores.map((shop) => {
              const board = boardOf(shop.boardColor);
              return (
                <div key={shop.id} className="overflow-hidden rounded-xl border bg-card">
                  <div className="flex items-center justify-between px-4 py-3" style={{ background: board.board }}>
                    <span className="truncate text-xl font-extrabold" style={{ color: board.ink, textShadow: `1px 1px 0 ${board.shade}` }}>
                      {shop.name}
                    </span>
                    {shop.takesUpi && <span className="rounded bg-white px-2 py-0.5 text-[11px] font-bold text-[#0c7a43]">UPI</span>}
                  </div>
                  <div className="flex items-center gap-2 p-4">
                    <Link href={`/store/${shop.slug}`} className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-bold text-primary-foreground hover:opacity-90">
                      Visit Shop <ArrowRight className="size-4" />
                    </Link>
                    <a
                      href={`https://wa.me/${shop.whatsappNumber}?text=${encodeURIComponent(`Hi ${shop.name}, I found your ${cat.name} items on ${appName}.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Chat with ${shop.name} on WhatsApp`}
                      className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#0c7a43] text-white hover:bg-[#0a6637]"
                    >
                      <MessageCircle className="size-5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
      <SiteFooter
        appName={appName}
        logoUrl={brand?.logoUrl ?? null}
        supportEmail={brand?.supportEmail}
        cities={dir.cities}
        categories={dir.categories}
      />
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, MapPin, MessageCircle } from "lucide-react";
import { Brand } from "@/components/brand";
import type { BazaarCategory, BazaarProduct, BazaarStore } from "@/lib/store/directory";
import { DealsStrip } from "./deals-strip";
import { HeroBanners } from "./hero-banners";
import { SiteHeader, readSavedCity, saveCity } from "@/components/site-header";

export { CITY_STORAGE_KEY } from "@/components/site-header";

interface HomeClientProps {
  appName: string;
  logoUrl: string | null;
  hi: boolean;
  signedIn: boolean;
  stores: BazaarStore[];
  categories: BazaarCategory[];
  products: BazaarProduct[];
  cities: string[];
}

export function HomeClient({ appName, logoUrl, hi, signedIn, stores, categories, products, cities }: HomeClientProps) {
  // Default stays stable for SSR, then restores persisted city (URL > localStorage)
  const [city, setCity] = useState("ALL");

  useEffect(() => {
    setCity(readSavedCity(cities));
  }, [cities]);

  function handleCityChange(next: string) {
    setCity(next);
    saveCity(next, true);
  }

  const visibleStores = useMemo(
    () => (city === "ALL" ? stores : stores.filter((s) => (s.city ?? "").toLowerCase() === city.toLowerCase())),
    [stores, city],
  );

  const storeSlugs = useMemo(() => new Set(visibleStores.map((s) => s.slug)), [visibleStores]);

  const visibleProducts = useMemo(
    () => (city === "ALL" ? products : products.filter((p) => storeSlugs.has(p.storeSlug))),
    [products, city, storeSlugs],
  );

  const rankedDeals = useMemo(() => {
    const disc = (p: BazaarProduct) => (p.compareAtPrice && p.compareAtPrice > p.price ? (p.compareAtPrice - p.price) / p.compareAtPrice : 0);
    return [...visibleProducts].sort((a, b) => disc(b) - disc(a));
  }, [visibleProducts]);

  const maxDiscount = useMemo(() => {
    const top = rankedDeals[0];
    if (!top?.compareAtPrice || top.compareAtPrice <= top.price) return 0;
    return Math.round(((top.compareAtPrice - top.price) / top.compareAtPrice) * 100);
  }, [rankedDeals]);

  const heroProduct = visibleProducts.find((p) => p.image) ?? products.find((p) => p.image);
  const secondaryProduct =
    visibleProducts.find((p) => p.image && p.id !== heroProduct?.id) ??
    products.find((p) => p.image && p.id !== heroProduct?.id);

  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <SiteHeader appName={appName} logoUrl={logoUrl} hi={hi} signedIn={signedIn} cities={cities} city={city} onCityChange={handleCityChange} active="home" />

      <main>
        <HeroBanners
          hi={hi}
          city={city}
          shopCount={visibleStores.length}
          productCount={visibleProducts.length}
          maxDiscount={maxDiscount}
          heroImage={heroProduct?.image ?? "/demo/black-runner.jpg"}
          secondaryImage={secondaryProduct?.image ?? "/demo/kolhapuri.jpg"}
          primaryCaption={heroProduct?.name ?? "Local Storefront"}
          secondaryCaption={secondaryProduct?.name ?? "Featured Item"}
        />

        {/* Clean Category Strip */}
        {categories.length > 0 && (
          <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
            <div className="mb-5 flex items-end justify-between gap-4 border-b border-border pb-3">
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                {hi ? "कैटेगरी" : "Categories"}
              </h2>
              <Link href={city !== "ALL" ? `/bazaar?city=${encodeURIComponent(city)}` : "/bazaar"} className="text-sm font-semibold text-foreground hover:text-primary">
                {hi ? "सभी देखें →" : "All categories →"}
              </Link>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none] sm:grid sm:grid-cols-5 sm:gap-4 sm:overflow-visible">
              {categories.slice(0, 10).map((cat) => (
                <Link key={cat.slug} href={`/bazaar/${cat.slug}`} className="group w-28 shrink-0 sm:w-auto">
                  <div className="card-lift aspect-square w-full overflow-hidden rounded-2xl border border-border bg-muted">
                    {cat.image ? (
                      // eslint-disable-next-line @next/next/no-img-element -- clean category photo
                      <img src={cat.image} alt={cat.name} loading="lazy" className="img-zoom h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-base font-bold text-muted-foreground">
                        {cat.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <p className="mt-2 line-clamp-1 text-xs font-semibold text-foreground">{cat.name}</p>
                  <p className="text-[11px] tabular-nums text-muted-foreground">{cat.productCount} {cat.productCount === 1 ? "item" : "items"}</p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Featured Products */}
        <DealsStrip hi={hi} products={rankedDeals} city={city} />

        {/* Local Shops Grid (Clean Unfiltered Cover Photos) */}
        <section id="local-shops" className="border-y border-border bg-white">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-3">
              <div>
                <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                  {city === "ALL"
                    ? (hi ? "लोकल दुकानें" : "Local Shops")
                    : (hi ? `${city} की दुकानें` : `Shops in ${city}`)}
                  <span className="ms-2 text-base font-normal tabular-nums text-muted-foreground">({visibleStores.length})</span>
                </h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {hi ? "हर दुकान का अपना अलग वेब पेज, सीधा WhatsApp ऑर्डर।" : "Each shop gets its own standalone storefront link."}
                </p>
              </div>
              {city !== "ALL" && (
                <button type="button" onClick={() => handleCityChange("ALL")} className="text-sm font-semibold text-primary hover:underline">
                  {hi ? "सभी शहर दिखाएँ" : "View all cities"}
                </button>
              )}
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleStores.map((shop) => (
                <article key={shop.id} className="group card-lift flex flex-col overflow-hidden rounded-2xl border border-border bg-white">
                  <Link href={`/store/${shop.slug}`} className="block aspect-[16/10] w-full overflow-hidden bg-muted">
                    {shop.coverImage ? (
                      // eslint-disable-next-line @next/next/no-img-element -- clean unfiltered store photo
                      <img src={shop.coverImage} alt={shop.name} loading="lazy" className="img-zoom h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-2xl font-extrabold text-muted-foreground">
                        {shop.name}
                      </div>
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/store/${shop.slug}`} className="min-w-0 text-base font-bold text-foreground hover:underline">
                        {shop.name}
                      </Link>
                      {shop.takesUpi && (
                        <span className="tag-pop shrink-0 rounded-md bg-accent px-2 py-0.5 text-[11px] font-bold text-primary">
                          UPI
                        </span>
                      )}
                    </div>

                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums text-muted-foreground">
                      {shop.city && (
                        <>
                          <span className="inline-flex items-center gap-1 text-foreground">
                            <MapPin className="size-3" /> {shop.city}
                          </span>
                          <span aria-hidden>·</span>
                        </>
                      )}
                      <span>{shop.productCount} {shop.productCount === 1 ? "item" : "items"}</span>
                      {shop.ordersCount > 0 && (
                        <>
                          <span aria-hidden>·</span>
                          <span>{shop.ordersCount} {shop.ordersCount === 1 ? "order" : "orders"}</span>
                        </>
                      )}
                    </p>

                    {shop.description && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{shop.description}</p>}

                    <div className="mt-auto flex items-center gap-2 pt-4">
                      <Link
                        href={`/store/${shop.slug}`}
                        className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                      >
                        {hi ? "वेबसाइट खोलें" : "Visit Website"} <ArrowRight className="size-4" />
                      </Link>
                      <a
                        href={`https://wa.me/${shop.whatsappNumber}?text=${encodeURIComponent(`Hi ${shop.name}, I found your shop on ${appName}.`)}`}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Message ${shop.name} on WhatsApp`}
                        className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-border text-[#0c7a43] transition-colors hover:border-[#0c7a43]"
                      >
                        <MessageCircle className="size-4" />
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Grounded 2-Column Editorial Section (Replaces generic 3-icon AI strip) */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-border bg-white p-7">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {hi ? "ग्राहकों के लिए" : "For Buyers"}
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight">
                {hi ? "शहर की असली दुकानों से सीधा ऑर्डर" : "Order directly from trusted shops"}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {hi
                  ? "कोई ऐप डाउनलोड नहीं, कोई छिपा हुआ शुल्क नहीं। सामान चुनें, सीधा WhatsApp पर भेजें और UPI QR या कैश से पे करें।"
                  : "No app installs, no platform markup. Browse live stock, send your order on WhatsApp, and pay the shop directly via UPI or cash."}
              </p>
              <Link href={city !== "ALL" ? `/bazaar?city=${encodeURIComponent(city)}` : "/bazaar"} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
                {hi ? "बाज़ार देखें" : "Explore full directory"} <ArrowRight className="size-4" />
              </Link>
            </div>

            <div className="rounded-xl border border-border bg-white p-7">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                {hi ? "दुकानदारों के लिए" : "For Shopkeepers"}
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight">
                {hi ? "अपनी दुकान की आसान वेबसाइट पाएँ" : "Get your own easy shop website"}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {hi
                  ? "अपना अलग लिंक (/store/aapki-dukaan) Instagram बायो और Google Maps पर लगाएँ — ऑर्डर, स्टॉक और UPI हिसाब एक डैशबोर्ड में।"
                  : "Share your own storefront URL on Instagram bio & Google Maps. Manage products, stock, orders, and UPI verification in one dashboard."}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/sell" className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90">
                  {hi ? "अपनी दुकान जोड़ें" : "Create your shop"}
                </Link>
                {signedIn && (
                  <Link href="/onboarding?new=1" className="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-semibold hover:border-foreground/40">
                    {hi ? "नई दुकान बनाएँ" : "Add another shop"}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="space-y-2">
            <Brand appName={appName} logoUrl={logoUrl} className="text-base font-extrabold" />
            <p className="text-muted-foreground">
              {hi ? "लोकल दुकानों के लिए आसान ऑनलाइन स्टोर और WhatsApp ऑर्डरिंग।" : "Simple online websites & WhatsApp ordering for local shops."}
            </p>
          </div>
          <div>
            <p className="mb-2.5 font-bold">{hi ? "शहर" : "Cities"}</p>
            <ul className="space-y-1.5 text-muted-foreground">
              {cities.map((c) => (
                <li key={c}><Link href={`/bazaar?city=${encodeURIComponent(c)}`} className="hover:text-foreground hover:underline">{c}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-2.5 font-bold">{hi ? "कैटेगरी" : "Categories"}</p>
            <ul className="space-y-1.5 text-muted-foreground">
              {categories.slice(0, 5).map((cat) => (
                <li key={cat.slug}><Link href={`/bazaar/${cat.slug}`} className="hover:text-foreground hover:underline">{cat.name}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-2.5 font-bold">{hi ? "प्लेटफ़ॉर्म" : "Platform"}</p>
            <ul className="space-y-1.5 text-muted-foreground">
              <li><Link href="/bazaar" className="hover:text-foreground hover:underline">{hi ? "बाज़ार" : "Bazaar"}</Link></li>
              <li><Link href="/sell" className="hover:text-foreground hover:underline">{hi ? "दुकान जोड़ें" : "For Sellers"}</Link></li>
              <li><Link href="/login" className="hover:text-foreground hover:underline">{hi ? "लॉगिन" : "Sign in"}</Link></li>
              <li><Link href="/app/store" className="hover:text-foreground hover:underline">{hi ? "डैशबोर्ड" : "Dashboard"}</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-border px-4 py-4 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} {appName}
        </div>
      </footer>
    </div>
  );
}

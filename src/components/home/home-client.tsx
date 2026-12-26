"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, MapPin } from "lucide-react";
import { Brand } from "@/components/brand";
import { ShopCard } from "@/components/shop-card";
import type { BazaarCategory, BazaarProduct, BazaarStore } from "@/lib/store/directory";
import { DealsStrip } from "./deals-strip";
import { HeroBanners } from "./hero-banners";
import { SiteHeader, readSavedCity, saveCity } from "@/components/site-header";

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

  const visibleCategories = useMemo(() => {
    if (city === "ALL") return categories;
    const bySlug = new Map<string, BazaarCategory>();
    for (const p of visibleProducts) {
      const prev = bySlug.get(p.categorySlug);
      if (prev) {
        prev.productCount += 1;
        if (!prev.image && p.image) prev.image = p.image;
      } else {
        bySlug.set(p.categorySlug, { name: p.categoryName, slug: p.categorySlug, shopCount: 1, productCount: 1, image: p.image });
      }
    }
    return [...bySlug.values()].sort((a, b) => b.productCount - a.productCount);
  }, [categories, city, visibleProducts]);

  const showcase = useMemo(() => {
    const picked: BazaarProduct[] = [];
    const seenStores = new Set<string>();
    for (const p of rankedDeals) {
      if (!p.image || seenStores.has(p.storeSlug)) continue;
      seenStores.add(p.storeSlug);
      picked.push(p);
      if (picked.length === 3) break;
    }
    if (picked.length < 3) {
      for (const p of rankedDeals) {
        if (!p.image || picked.some((x) => x.id === p.id)) continue;
        picked.push(p);
        if (picked.length === 3) break;
      }
    }
    return picked;
  }, [rankedDeals]);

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
          showcase={showcase}
        />

        {/* Clean Category Strip (City-Scoped) */}
        {visibleCategories.length > 0 && (
          <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
            <div className="mb-5 flex items-end justify-between gap-4 border-b border-border pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
                  {city === "ALL" ? (hi ? "ब्राउज़ करें" : "Explore") : city}
                </p>
                <h2 className="mt-0.5 text-xl font-bold tracking-tight sm:text-2xl">
                  {hi ? "कैटेगरी" : "Shop by Category"}
                </h2>
              </div>
              <Link href={city !== "ALL" ? `/bazaar?city=${encodeURIComponent(city)}` : "/bazaar"} className="shrink-0 text-sm font-semibold text-foreground hover:text-primary">
                {hi ? "सभी देखें →" : "All categories →"}
              </Link>
            </div>
            <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-5 sm:gap-4 sm:overflow-visible sm:px-0">
              {visibleCategories.slice(0, 10).map((cat) => (
                <Link key={cat.slug} href={city !== "ALL" ? `/bazaar/${cat.slug}?city=${encodeURIComponent(city)}` : `/bazaar/${cat.slug}`} className="group w-28 shrink-0 snap-start sm:w-auto">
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
                  <p className="mt-2 line-clamp-1 text-xs font-semibold text-foreground group-hover:text-primary">{cat.name}</p>
                  <p className="text-[11px] tabular-nums text-muted-foreground">{cat.productCount} {cat.productCount === 1 ? "item" : "items"}</p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Featured Products */}
        <DealsStrip hi={hi} products={rankedDeals} city={city} />

        {/* Local Shops Grid (Soft Slate Band makes white cards pop) */}
        <section id="local-shops" className="border-y border-border bg-[#f8fafc]">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
                  {city === "ALL" ? (hi ? "सभी शहर" : "Verified Local Stores") : city}
                </p>
                <h2 className="mt-0.5 text-xl font-bold tracking-tight sm:text-2xl">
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
                <ShopCard key={shop.id} shop={shop} appName={appName} hi={hi} />
              ))}
            </div>
          </div>
        </section>

        {/* Asymmetric Flagship Split: Buyers (Light) + Shopkeepers (Deep Navy Authority) */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="flex flex-col justify-between rounded-2xl border border-border bg-white p-6 sm:p-8 lg:col-span-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {hi ? "ग्राहकों के लिए" : "For Buyers"}
                </p>
                <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight">
                  {hi ? "शहर की असली दुकानों से सीधा ऑर्डर" : "Order directly from trusted local shops"}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {hi
                    ? "कोई ऐप डाउनलोड नहीं, कोई छिपा हुआ शुल्क नहीं। सामान चुनें, सीधा WhatsApp पर भेजें और UPI QR या कैश से पे करें।"
                    : "No app installs, no platform markup. Browse live stock, send your order on WhatsApp, and pay the shop directly via UPI or cash."}
                </p>
              </div>
              <Link
                href={city !== "ALL" ? `/bazaar?city=${encodeURIComponent(city)}` : "/bazaar"}
                className="mt-6 inline-flex h-11 w-fit items-center gap-2 rounded-lg border border-border px-4 text-sm font-semibold text-foreground transition-colors hover:border-foreground/40 hover:bg-muted/50"
              >
                {hi ? "बाज़ार देखें" : "Explore full directory"} <ArrowRight className="size-4" />
              </Link>
            </div>

            <div className="relative overflow-hidden rounded-2xl bg-[#0f172a] p-6 text-white sm:p-8 lg:col-span-7">
              <div className="flex h-full flex-col justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-300">
                    {hi ? "दुकानदारों के लिए" : "For Shopkeepers & Boutiques"}
                  </p>
                  <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
                    {hi ? "5 मिनट में अपनी दुकान की वेबसाइट लाइव करें" : "Launch your own shop website in minutes"}
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300">
                    {hi
                      ? "अपना अलग लिंक Instagram बायो और Google Maps पर लगाएँ। प्रोडक्ट्स, बुटीक सर्विसेज़, स्टॉक, WhatsApp ऑर्डर और UPI हिसाब एक डैशबोर्ड में।"
                      : "Put your own storefront link on Instagram bio & Google Maps. Manage products or boutique services, stock, WhatsApp orders, and UPI in one dashboard."}
                  </p>

                  {/* Tactile Mini URL Preview */}
                  <div className="mt-5 inline-flex max-w-full items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-3.5 py-2 font-mono text-xs text-blue-100 backdrop-blur-sm">
                    <span className="size-2 shrink-0 rounded-full bg-emerald-400" aria-hidden />
                    <span className="truncate">yourcity.shop/store/your-shop-name</span>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/sell"
                    className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                  >
                    {hi ? "अपनी दुकान जोड़ें" : "Create your shop free"} <ArrowRight className="size-4" />
                  </Link>
                </div>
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

"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { ShopCard } from "@/components/shop-card";
import { SiteFooter } from "@/components/site-footer";
import type { BazaarCategory, BazaarProduct, BazaarStore } from "@/lib/store/directory";
import { DealsStrip } from "./deals-strip";
import { HeroBanners } from "./hero-banners";
import { SiteHeader, readSavedCity, saveCity } from "@/components/site-header";
import type { CampaignSettings } from "@/lib/settings";

interface HomeClientProps {
  appName: string;
  logoUrl: string | null;
  supportEmail?: string | null;
  displayHost: string;
  hi: boolean;
  signedIn?: boolean;
  campaign?: CampaignSettings | null;
  stores: BazaarStore[];
  categories: BazaarCategory[];
  products: BazaarProduct[];
  cities: string[];
}

export function HomeClient({ appName, logoUrl, supportEmail = null, displayHost, hi, signedIn, campaign = null, stores, categories, products, cities }: HomeClientProps) {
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
        {campaign?.enabled && campaign.title && (
          <section className="border-b border-[#b49b67]/30 bg-[#0c0a09] text-[#fafaf9]">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
              <div className="flex min-w-0 items-center gap-3.5">
                {campaign.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- admin-configured sponsored campaign thumbnail
                  <img src={campaign.imageUrl} alt="" className="hidden size-12 shrink-0 rounded-xl border border-white/15 object-cover sm:block" />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#b49b67] px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.2em] text-[#0c0a09]">
                      {campaign.badge || "Featured"}
                    </span>
                    <p className="truncate font-serif text-lg leading-tight text-[#fafaf9] sm:text-xl">{campaign.title}</p>
                  </div>
                  {campaign.subtitle && <p className="mt-0.5 line-clamp-1 text-xs text-stone-300">{campaign.subtitle}</p>}
                </div>
              </div>
              <Link
                href={campaign.ctaHref || "/bazaar"}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#b49b67]/60 bg-white/10 px-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#fafaf9] transition-colors hover:bg-[#b49b67] hover:text-[#0c0a09]"
              >
                {campaign.ctaLabel || "Explore"} <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </section>
        )}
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

        {/* Local Shops Grid (Warm Parchment Band makes white cards pop) */}
        <section id="local-shops" className="scroll-mt-20 border-y border-border bg-[#faf7f0]">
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

        {/* Real Platform Activity — Who Is Using It (Zero Fake Testimonials) */}
        {visibleStores.length > 0 && (
          <section className="border-b border-border bg-white">
            <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
              <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
                <div className="lg:col-span-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
                    {hi ? "असली लाइव डेटा" : "Live on the Platform"}
                  </p>
                  <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
                    {hi ? "कौन-कौन सी दुकानें जुड़ी हैं" : "Shops already running online"}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                    {hi
                      ? "कोई नकली रिव्यू नहीं — नीचे हर दुकान का असली कैटलॉग, शहर और लाइव ऑर्डर गिनती दिख रही है।"
                      : "Real storefronts powered by the platform right now — click any shop to test its live checkout flow."}
                  </p>
                  <div className="mt-6 grid grid-cols-3 gap-3 border-t border-border pt-5 tabular-nums">
                    <div>
                      <p className="font-serif text-3xl text-[#0c0a09]">{visibleStores.length}</p>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone-500">{hi ? "दुकानें" : "Shops"}</p>
                    </div>
                    <div>
                      <p className="font-serif text-3xl text-[#0c0a09]">{visibleProducts.length}</p>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone-500">{hi ? "आइटम" : "Items"}</p>
                    </div>
                    <div>
                      <p className="font-serif text-3xl text-[#8a6f3f]">{visibleStores.reduce((s, x) => s + x.ordersCount, 0)}</p>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone-500">{hi ? "ऑर्डर" : "Orders"}</p>
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
                  {visibleStores.slice(0, 4).map((shop) => (
                    <Link
                      key={shop.id}
                      href={`/store/${shop.slug}`}
                      className="group card-lift flex flex-col justify-between rounded-2xl border border-border bg-[#faf7f0] p-5 transition-colors hover:bg-white"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-base font-bold text-foreground group-hover:text-primary">{shop.name}</p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {shop.city || (hi ? "लोकल स्टोर" : "Local Store")} · {shop.businessType === "BOUTIQUE" ? (hi ? "बुटीक / सर्विस" : "Boutique / Services") : (hi ? "रिटेल शॉप" : "Retail Shop")}
                            </p>
                          </div>
                          <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
                        </div>
                        {shop.description && (
                          <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{shop.description}</p>
                        )}
                      </div>
                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/80 pt-3 text-[11px] font-semibold tabular-nums text-foreground">
                        <span>{shop.productCount} {hi ? "आइटम" : "items"}</span>
                        <span className="text-border">•</span>
                        <span>{shop.ordersCount} {hi ? "ऑर्डर" : "orders"}</span>
                        {shop.takesUpi && (
                          <span className="ms-auto inline-flex items-center gap-1 rounded-full border border-[#b49b67]/30 bg-white px-2 py-0.5 text-[#8a6f3f]">
                            <CheckCircle2 className="size-3" /> UPI
                          </span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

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

            <div
              className="relative overflow-hidden rounded-2xl bg-[#0c0a09] p-6 text-[#fafaf9] sm:p-8 lg:col-span-7"
              style={{ backgroundImage: "radial-gradient(circle at 88% 18%, rgba(180,155,103,0.28), transparent 54%)" }}
            >
              <div className="flex h-full flex-col justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#b49b67]">
                    {hi ? "दुकानदारों के लिए" : "For Shopkeepers & Boutiques"}
                  </p>
                  <h2 className="mt-2.5 font-serif text-3xl font-normal tracking-tight sm:text-4xl">
                    {hi ? "5 मिनट में अपनी दुकान की वेबसाइट लाइव करें" : "Launch your own shop website in minutes"}
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-stone-300">
                    {hi
                      ? "अपना अलग लिंक Instagram बायो और Google Maps पर लगाएँ। प्रोडक्ट्स, बुटीक सर्विसेज़, स्टॉक, WhatsApp ऑर्डर और UPI हिसाब एक डैशबोर्ड में।"
                      : "Put your own storefront link on Instagram bio & Google Maps. Manage products or boutique services, stock, WhatsApp orders, and UPI in one dashboard."}
                  </p>

                  {/* Tactile Mini URL Preview */}
                  <div className="mt-5 inline-flex max-w-full items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 font-mono text-xs text-[#d8c49a] backdrop-blur-sm">
                    <span className="size-2 shrink-0 rounded-full bg-[#b49b67]" aria-hidden />
                    <span className="truncate">{displayHost}/store/your-shop-name</span>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-200">
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1"><ShieldCheck className="size-3 text-[#b49b67]" /> {hi ? "0% कमीशन" : "0% Commission"}</span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1"><CheckCircle2 className="size-3 text-[#b49b67]" /> {hi ? "सीधा UPI QR" : "Direct UPI QR"}</span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1"><CheckCircle2 className="size-3 text-[#b49b67]" /> {hi ? "पूरा कंट्रोल" : "Seller + Admin Control"}</span>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/sell"
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-[#b49b67] px-6 text-[11px] font-bold uppercase tracking-[0.2em] text-[#0c0a09] transition-colors hover:bg-[#d8c49a]"
                  >
                    {hi ? "अपनी दुकान जोड़ें" : "Create your shop free"} <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter
        appName={appName}
        logoUrl={logoUrl}
        supportEmail={supportEmail}
        cities={cities}
        categories={categories}
        hi={hi}
      />
    </div>
  );
}

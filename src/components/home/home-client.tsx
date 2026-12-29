"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight, ArrowUpRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { ShopCard } from "@/components/shop-card";
import { SiteFooter } from "@/components/site-footer";
import type { BazaarCategory, BazaarProduct, BazaarStore } from "@/lib/store/directory";
import { DealsStrip } from "./deals-strip";
import { HeroBanners } from "./hero-banners";
import { SiteHeader, readSavedCity, saveCity } from "@/components/site-header";
import type { CampaignSettings } from "@/lib/settings";

gsap.registerPlugin(useGSAP, ScrollTrigger);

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
  const mainRef = useRef<HTMLElement>(null);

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

  const totalOrders = useMemo(
    () => visibleStores.reduce((s, x) => s + x.ordersCount, 0),
    [visibleStores],
  );

  // Scoped GSAP ScrollTrigger choreography for all below-the-fold sections
  useGSAP(
    () => {
      if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
      }

      gsap.utils.toArray<HTMLElement>("[data-reveal-rule]").forEach((el) => {
        gsap.fromTo(
          el,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.85,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 92%", once: true },
          },
        );
      });

      gsap.utils.toArray<HTMLElement>("[data-reveal-head]").forEach((el) => {
        gsap.from(el, {
          y: 22,
          opacity: 0,
          duration: 0.8,
          ease: "power4.out",
          clearProps: "transform",
          scrollTrigger: { trigger: el, start: "top 92%", once: true },
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-reveal-group]").forEach((group) => {
        const items = group.querySelectorAll<HTMLElement>("[data-reveal-item]");
        if (!items.length) return;
        gsap.from(items, {
          y: 24,
          opacity: 0,
          duration: 0.72,
          ease: "power3.out",
          stagger: 0.055,
          clearProps: "transform",
          scrollTrigger: { trigger: group, start: "top 90%", once: true },
        });
      });
    },
    { scope: mainRef },
  );

  // Animated editorial numerals on scroll or city filter switch
  useGSAP(
    () => {
      const reduced =
        typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.utils.toArray<HTMLElement>("[data-countup]").forEach((el) => {
        const target = Number(el.dataset.countup ?? "0");
        if (reduced || !Number.isFinite(target)) {
          el.textContent = String(target);
          return;
        }
        const counter = { val: 0 };
        gsap.to(counter, {
          val: target,
          duration: 1.05,
          ease: "power3.out",
          snap: { val: 1 },
          scrollTrigger: { trigger: el, start: "top 92%", once: true },
          onUpdate: () => {
            el.textContent = String(Math.round(counter.val));
          },
        });
      });
    },
    { scope: mainRef, dependencies: [city, visibleStores.length, visibleProducts.length, totalOrders] },
  );

  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <SiteHeader appName={appName} logoUrl={logoUrl} hi={hi} signedIn={signedIn} cities={cities} city={city} onCityChange={handleCityChange} active="home" />

      <main ref={mainRef}>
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
              <Link prefetch={false}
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

        {/* Clean Category Strip (Atelier Locked + City-Scoped) */}
        {visibleCategories.length > 0 && (
          <section className="mx-auto max-w-6xl px-4 pt-11 sm:px-6 sm:pt-14">
            <div data-reveal-head className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#8a6f3f]">
                  {city === "ALL" ? (hi ? "ब्राउज़ करें" : "Explore") : city}
                </p>
                <h2 className="mt-1 font-serif text-2xl font-normal tracking-tight sm:text-4xl">
                  {hi ? "कैटेगरी" : "Shop by Category"}
                </h2>
              </div>
              <Link prefetch={false} href={city !== "ALL" ? `/bazaar?city=${encodeURIComponent(city)}` : "/bazaar"} className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground transition-colors hover:text-[#8a6f3f]">
                {hi ? "सभी देखें" : "All categories"} <ArrowRight className="size-3.5" />
              </Link>
            </div>
            <div data-reveal-rule className="mb-6 h-px w-full origin-left bg-border" />
            <div data-reveal-group className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-5 sm:gap-4 sm:overflow-visible sm:px-0">
              {visibleCategories.slice(0, 10).map((cat) => (
                <Link prefetch={false} key={cat.slug} data-reveal-item href={city !== "ALL" ? `/bazaar/${cat.slug}?city=${encodeURIComponent(city)}` : `/bazaar/${cat.slug}`} className="group w-28 shrink-0 snap-start sm:w-auto">
                  <div className="card-lift aspect-square w-full overflow-hidden rounded-2xl border border-border bg-[#f3ede3]">
                    {cat.image ? (
                      // eslint-disable-next-line @next/next/no-img-element -- clean category photo
                      <img src={cat.image} alt={cat.name} loading="lazy" className="img-zoom h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center font-serif text-lg text-stone-500">
                        {cat.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <p className="mt-2 line-clamp-1 font-serif text-[14.5px] leading-snug text-foreground transition-colors group-hover:text-[#8a6f3f]">{cat.name}</p>
                  <p className="text-[10.5px] tabular-nums tracking-wide text-stone-500">{cat.productCount} {cat.productCount === 1 ? "item" : "items"}</p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Featured Products */}
        <DealsStrip hi={hi} products={rankedDeals} city={city} />

        {/* Local Shops — Mobile Horizontal Snap-Peek Carousel (compact scroll) + Desktop 3-Col Grid */}
        <section id="local-shops" className="scroll-mt-20 border-y border-border bg-[#faf7f0]">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <div data-reveal-head className="mb-5 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#8a6f3f]">
                  {city === "ALL" ? (hi ? "सभी शहर" : "Verified Local Stores") : city}
                </p>
                <h2 className="mt-1 font-serif text-2xl font-normal tracking-tight sm:text-4xl">
                  {city === "ALL"
                    ? (hi ? "लोकल दुकानें" : "Local Shops")
                    : (hi ? `${city} की दुकानें` : `Shops in ${city}`)}
                  <span className="ms-2 font-sans text-sm font-medium tabular-nums text-stone-500">({visibleStores.length})</span>
                </h2>
                <p className="mt-1 text-xs text-stone-600 sm:text-sm">
                  {hi ? "हर दुकान का अपना अलग वेब पेज, सीधा WhatsApp ऑर्डर।" : "Each shop gets its own standalone storefront link."}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {city !== "ALL" && (
                  <button type="button" onClick={() => handleCityChange("ALL")} className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8a6f3f] hover:underline">
                    {hi ? "सभी शहर" : "All cities"}
                  </button>
                )}
                <Link prefetch={false}
                  href={city !== "ALL" ? `/bazaar?city=${encodeURIComponent(city)}` : "/bazaar"}
                  className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground transition-colors hover:text-[#8a6f3f]"
                >
                  {hi ? "सभी देखें" : "View all"} <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>
            <div data-reveal-rule className="mb-7 h-px w-full origin-left bg-border" />

            <div
              data-reveal-group
              className="-mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 lg:grid-cols-3"
            >
              {visibleStores.map((shop) => (
                <div key={shop.id} data-reveal-item className="flex w-[82vw] max-w-[330px] shrink-0 snap-start sm:w-auto sm:max-w-none [&>article]:w-full">
                  <ShopCard shop={shop} appName={appName} hi={hi} />
                </div>
              ))}
            </div>
            {visibleStores.length > 1 && (
              <p className="mt-2.5 flex items-center justify-end gap-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-400 sm:hidden">
                {hi ? "और दुकानें देखें" : "Swipe to browse"} <ArrowRight className="size-3" />
              </p>
            )}
          </div>
        </section>

        {/* Live Platform Ledger — Zero Duplicate Cards, Animated GSAP Numerals */}
        {visibleStores.length > 0 && (
          <section className="border-b border-border bg-white">
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
              <div data-reveal-head className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-md">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#8a6f3f]">
                    {hi ? "असली लाइव डेटा" : "Live on the Platform"}
                  </p>
                  <h2 className="mt-1.5 font-serif text-2xl font-normal tracking-tight sm:text-4xl">
                    {hi ? "असली दुकानें, असली ऑर्डर" : "Real stores, real orders"}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-stone-600 sm:text-sm">
                    {hi
                      ? "कोई नकली रिव्यू नहीं — नीचे का हर नंबर लाइव डेटाबेस से आ रहा है।"
                      : "No stock testimonials — every number below comes straight from live storefronts."}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-6 border-t border-border pt-5 tabular-nums sm:gap-10 lg:border-t-0 lg:pt-0">
                  <div>
                    <p data-countup={visibleStores.length} className="font-serif text-4xl leading-none text-[#0c0a09] sm:text-5xl">
                      {visibleStores.length}
                    </p>
                    <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-stone-500">
                      {hi ? "दुकानें" : "Shops"}
                    </p>
                  </div>
                  <div>
                    <p data-countup={visibleProducts.length} className="font-serif text-4xl leading-none text-[#0c0a09] sm:text-5xl">
                      {visibleProducts.length}
                    </p>
                    <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-stone-500">
                      {hi ? "आइटम" : "Items"}
                    </p>
                  </div>
                  <div>
                    <p data-countup={totalOrders} className="font-serif text-4xl leading-none text-[#8a6f3f] sm:text-5xl">
                      {totalOrders}
                    </p>
                    <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-stone-500">
                      {hi ? "ऑर्डर" : "Orders"}
                    </p>
                  </div>
                </div>
              </div>

              <div data-reveal-rule className="my-6 h-px w-full origin-left bg-border" />

              <div className="flex flex-wrap items-center gap-2">
                <span className="me-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-400">
                  {hi ? "लाइव लिंक:" : "Explore live:"}
                </span>
                {visibleStores.slice(0, 4).map((shop) => (
                  <Link prefetch={false}
                    key={shop.id}
                    href={`/store/${shop.slug}`}
                    className="group inline-flex items-center gap-1.5 rounded-full border border-border bg-[#faf7f0] px-3.5 py-1.5 text-xs font-medium text-[#0c0a09] transition-colors hover:border-[#b49b67] hover:bg-white hover:text-[#8a6f3f]"
                  >
                    <span className="max-w-[160px] truncate">{shop.name}</span>
                    <ArrowUpRight className="size-3 text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#8a6f3f]" />
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Asymmetric Flagship Split: Buyers (Cream Atelier) + Shopkeepers (Obsidian & Gold) */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div data-reveal-group className="grid gap-5 lg:grid-cols-12">
            <div data-reveal-item className="flex flex-col justify-between rounded-[1.5rem] border border-border bg-white p-6 sm:p-8 lg:col-span-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#8a6f3f]">
                  {hi ? "ग्राहकों के लिए" : "For Buyers"}
                </p>
                <h2 className="mt-2 font-serif text-2xl font-normal tracking-tight sm:text-3xl">
                  {hi ? "शहर की असली दुकानों से सीधा ऑर्डर" : "Order directly from trusted local shops"}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-stone-600">
                  {hi
                    ? "कोई ऐप डाउनलोड नहीं, कोई छिपा हुआ शुल्क नहीं। सामान चुनें, सीधा WhatsApp पर भेजें और UPI QR या कैश से पे करें।"
                    : "No app installs, no platform markup. Browse live stock, send your order on WhatsApp, and pay the shop directly via UPI or cash."}
                </p>
              </div>
              <Link prefetch={false}
                href={city !== "ALL" ? `/bazaar?city=${encodeURIComponent(city)}` : "/bazaar"}
                className="mt-6 inline-flex h-11 w-fit items-center gap-2 rounded-full border border-[#d6cec2] bg-[#faf7f0] px-5 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#0c0a09] transition-colors hover:border-[#b49b67] hover:bg-white hover:text-[#8a6f3f]"
              >
                {hi ? "बाज़ार देखें" : "Explore directory"} <ArrowRight className="size-3.5" />
              </Link>
            </div>

            <div
              data-reveal-item
              className="relative overflow-hidden rounded-[1.5rem] bg-[#0c0a09] p-6 text-[#fafaf9] sm:p-8 lg:col-span-7"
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
                  <Link prefetch={false}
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

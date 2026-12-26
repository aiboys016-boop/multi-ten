"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BadgeCheck, MapPin, MessageCircle, Package, Search, Wallet, X } from "lucide-react";
import type { BazaarCategory, BazaarProduct, BazaarStore } from "@/lib/store/directory";
import { CITY_CHANGE_EVENT, readSavedCity, saveCity } from "@/components/site-header";
import { formatPrice } from "@/lib/store/format";
import { boardOf } from "@/lib/store/theme";
import { cn } from "@/lib/utils";

/** Client search + filter shell inside the native signboard/CRM `/bazaar` directory */
export function BazaarBrowser({
  appName,
  stores,
  categories,
  products,
  cities = [],
}: {
  appName: string;
  stores: BazaarStore[];
  categories: BazaarCategory[];
  products: BazaarProduct[];
  cities?: string[];
}) {
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("ALL");
  const [upiOnly, setUpiOnly] = useState(false);
  const [dealsOnly, setDealsOnly] = useState(false);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const syncCity = () => setCity(readSavedCity(cities));
    syncCity();
    if (sp.get("q")) setQuery(sp.get("q")!);
    if (sp.get("upi") === "1") setUpiOnly(true);
    if (sp.get("deal") === "1") setDealsOnly(true);
    window.addEventListener(CITY_CHANGE_EVENT, syncCity);
    return () => window.removeEventListener(CITY_CHANGE_EVENT, syncCity);
  }, [cities]);

  function changeCity(next: string) {
    setCity(next);
    saveCity(next, true);
  }

  const q = query.trim().toLowerCase();

  const matchingStores = useMemo(
    () =>
      stores.filter((s) => {
        if (city !== "ALL" && (s.city ?? "").toLowerCase() !== city.toLowerCase()) return false;
        if (upiOnly && !s.takesUpi) return false;
        if (!q) return true;
        return `${s.name} ${s.city ?? ""} ${s.description ?? ""} ${s.categories.map((c) => c.name).join(" ")}`.toLowerCase().includes(q);
      }),
    [stores, city, q, upiOnly],
  );

  const cityStoreSlugs = useMemo(
    () => (city === "ALL" ? null : new Set(matchingStores.map((s) => s.slug))),
    [city, matchingStores],
  );

  const matchingProducts = useMemo(() => {
    if (!q && !upiOnly && !dealsOnly && city === "ALL") return [];
    return products
      .filter((p) => {
        if (cityStoreSlugs && !cityStoreSlugs.has(p.storeSlug)) return false;
        if (upiOnly && !p.takesUpi) return false;
        if (dealsOnly && !(p.compareAtPrice && p.compareAtPrice > p.price)) return false;
        if (!q) return true;
        return `${p.name} ${p.description ?? ""} ${p.storeName} ${p.categoryName}`.toLowerCase().includes(q);
      })
      .slice(0, 20);
  }, [products, city, cityStoreSlugs, q, upiOnly, dealsOnly]);

  return (
    <div className="space-y-12">
      {/* Search + UPI Filter */}
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-xs sm:flex-row sm:items-center sm:p-4">
        <div className="flex flex-1 items-center gap-2.5 px-2">
          <Search className="size-5 shrink-0 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search shops, categories, kurtas, rice, shoes..."
            aria-label="Search local shops and products"
            className="h-10 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="flex size-8 items-center justify-center rounded-md hover:bg-muted">
              <X className="size-4" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t pt-2.5 sm:border-s sm:border-t-0 sm:ps-3 sm:pt-0">
          {cities.length > 0 && (
            <label className="inline-flex h-10 items-center gap-1.5 rounded-lg border-2 border-border bg-background px-2.5 text-sm font-semibold">
              <MapPin className="size-4 shrink-0 text-muted-foreground" />
              <select
                value={city}
                onChange={(e) => changeCity(e.target.value)}
                aria-label="Filter by city"
                className="bg-transparent outline-none"
              >
                <option value="ALL">All Cities</option>
                {cities.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
          )}
          <button
            type="button"
            aria-pressed={dealsOnly}
            onClick={() => setDealsOnly((v) => !v)}
            className={cn(
              "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border-2 px-3 text-sm font-semibold transition-colors",
              dealsOnly ? "border-amber-600 bg-amber-600 text-white" : "border-border bg-background hover:border-foreground/50",
            )}
          >
            Deals
          </button>
          <button
            type="button"
            aria-pressed={upiOnly}
            onClick={() => setUpiOnly((v) => !v)}
            className={cn(
              "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border-2 px-3.5 text-sm font-semibold transition-colors",
              upiOnly ? "border-[#0c7a43] bg-[#0c7a43] text-white" : "border-border bg-background hover:border-foreground/50",
            )}
          >
            <Wallet className="size-4" /> UPI Ready
          </button>
        </div>
      </div>

      {/* Category Directory Cards (links to SEO /bazaar/[category]) */}
      {!q && categories.length > 0 && (
        <section>
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Browse by category</h2>
              <p className="mt-1 text-sm text-muted-foreground">Tap any category to explore local shops and products.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/bazaar/${cat.slug}`}
                className="group flex flex-col overflow-hidden rounded-xl border bg-card transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-md"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-muted">
                  {cat.image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- store product photo or Drive proxy
                    <img src={cat.image} alt={cat.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-2xl font-extrabold text-muted-foreground">
                      {cat.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-3">
                  <p className="truncate text-sm font-bold text-foreground">{cat.name}</p>
                  <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                    {cat.shopCount} {cat.shopCount === 1 ? "shop" : "shops"} · {cat.productCount} {cat.productCount === 1 ? "item" : "items"}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Matching Products when searching / filtering */}
      {matchingProducts.length > 0 && (
        <section>
          <h2 className="mb-4 text-2xl font-extrabold tracking-tight">Matching items ({matchingProducts.length})</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {matchingProducts.map((p) => {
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
      )}

      {/* Local Shops Directory */}
      <section>
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Local shops ({matchingStores.length})
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">Painted signboards, real stock, and direct WhatsApp ordering.</p>
          </div>
        </div>

        {matchingStores.length === 0 ? (
          <div className="rounded-xl border bg-muted/40 px-6 py-14 text-center">
            <p className="text-lg font-bold">No shops match right now</p>
            <p className="mt-1 text-sm text-muted-foreground">Try clearing your search or UPI filter.</p>
            <button type="button" onClick={() => { setQuery(""); changeCity("ALL"); setUpiOnly(false); setDealsOnly(false); }} className="mt-4 rounded-md border-2 border-foreground/70 px-4 py-2 text-sm font-semibold hover:bg-foreground hover:text-background">
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {matchingStores.map((shop) => {
              const board = boardOf(shop.boardColor);
              return (
                <article key={shop.id} className="group flex flex-col overflow-hidden rounded-xl border bg-card transition-all hover:-translate-y-0.5 hover:shadow-lg">
                  <div className="relative h-24 overflow-hidden" style={{ background: board.board }}>
                    {shop.coverImage && (
                      // eslint-disable-next-line @next/next/no-img-element -- store cover or Drive proxy
                      <img src={shop.coverImage} alt="" className="h-full w-full object-cover opacity-35 transition-transform duration-500 group-hover:scale-105" />
                    )}
                    <div className="absolute inset-0 flex items-end justify-between p-4">
                      <span
                        className="truncate text-2xl font-extrabold tracking-tight"
                        style={{ color: board.ink, textShadow: `2px 2px 0 ${board.shade}` }}
                      >
                        {shop.name}
                      </span>
                      {shop.takesUpi && (
                        <span className="shrink-0 rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-[#0c7a43] shadow-xs">
                          UPI
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="shutter h-2" aria-hidden />

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-muted-foreground tabular-nums">
                      <BadgeCheck className="size-4 shrink-0 text-[#0c7a43]" />
                      {shop.city && (
                        <>
                          <span className="inline-flex items-center gap-0.5 text-foreground">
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
                    </div>
                    {shop.description && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{shop.description}</p>}
                    {shop.categories.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {shop.categories.slice(0, 3).map((cat) => (
                          <Link key={cat.slug} href={`/bazaar/${cat.slug}`} className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-semibold text-foreground hover:bg-primary hover:text-primary-foreground">
                            {cat.name}
                          </Link>
                        ))}
                      </div>
                    )}
                    <div className="mt-auto flex items-center gap-2 pt-4">
                      <Link
                        href={`/store/${shop.slug}`}
                        className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90"
                      >
                        Open Shop <ArrowRight className="size-4" />
                      </Link>
                      <a
                        href={`https://wa.me/${shop.whatsappNumber}?text=${encodeURIComponent(`Hi ${shop.name}, I found your shop on ${appName}.`)}`}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Chat with ${shop.name} on WhatsApp`}
                        className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#0c7a43] text-white hover:bg-[#0a6637]"
                      >
                        <MessageCircle className="size-5" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, MapPin, MessageCircle, QrCode, Search, ShieldCheck, Store } from "lucide-react";
import type { BazaarProduct } from "@/lib/store/directory";
import { formatPrice } from "@/lib/store/format";

interface HeroBannersProps {
  hi: boolean;
  city: string;
  shopCount: number;
  productCount: number;
  maxDiscount: number;
  showcase: BazaarProduct[];
}

/**
 * Editorial lookbook hero:
 * 1) High-craft masthead with hairline metadata, tight display headline & unified search row.
 * 2) Full-width 3-panel real-photo showcase (mobile snap-peek carousel) above the fold.
 */
export function HeroBanners({
  hi,
  city,
  shopCount,
  productCount,
  maxDiscount,
  showcase,
}: HeroBannersProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const cityText = city === "ALL" ? (hi ? "आपके शहर" : "your city") : city;
  const cityQs = city !== "ALL" ? `&city=${encodeURIComponent(city)}` : "";

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const sp = new URLSearchParams();
    if (query.trim()) sp.set("q", query.trim());
    if (city !== "ALL") sp.set("city", city);
    const qs = sp.toString();
    router.push(qs ? `/bazaar?${qs}` : "/bazaar");
  }

  const cards = showcase.slice(0, 3);
  const metaParts = [
    city === "ALL" ? (hi ? "सभी शहर" : "All Cities") : city,
    `${shopCount} ${hi ? "दुकानें" : shopCount === 1 ? "shop" : "shops"}`,
    `${productCount} ${hi ? "आइटम" : productCount === 1 ? "item" : "items"}`,
  ];

  return (
    <section className="relative overflow-hidden border-b border-border bg-[#faf7f0]">
      {/* Subtle Himalayan mountain photo from user's SHELF. site */}
      {/* eslint-disable-next-line @next/next/no-img-element -- static immutable hero backdrop */}
      <img
        src="/demo/himalaya-day.jpg"
        alt=""
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[50%_30%] opacity-55"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#fafaf9]/55 via-[#faf7f0]/62 to-[#fafaf9]"
        aria-hidden
      />
      <div className="relative mx-auto max-w-6xl px-4 pt-6 pb-8 sm:px-6 md:pt-8 md:pb-9">
        {/* Minimal Editorial Eyebrow */}
        <div className="reveal flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-3 text-[10px] font-semibold uppercase tracking-[0.26em] text-stone-500">
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-white/90 px-3 py-0.5 text-foreground backdrop-blur-sm">
            <span className="size-1.5 rounded-full bg-[#b49b67]" aria-hidden />
            <span>{metaParts.join(" · ")}</span>
          </p>
          <Link href="/sell" className="hidden items-center gap-1 text-[#8a6f3f] transition-colors hover:text-[#0c0a09] sm:inline-flex">
            {hi ? "अपनी दुकान ऑनलाइन लाएँ" : "Partner with us · Free"}
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>

        {/* Compact Bodoni Moda Editorial Hero */}
        <div className="reveal mt-5 grid gap-6 lg:mt-6 lg:grid-cols-12 lg:items-end lg:gap-10">
          <div className="lg:col-span-7">
            <h1 className="font-serif text-[2.2rem] leading-[1.04] font-normal tracking-[-0.02em] text-[#0c0a09] text-balance sm:text-5xl lg:text-[3.5rem]">
              {hi ? (
                <>
                  {cityText} की असली दुकानें,{" "}
                  <span className="text-[#8a6f3f] italic">अब एक टैप दूर।</span>
                </>
              ) : (
                <>
                  Real local shops,{" "}
                  <span className="text-[#8a6f3f] italic">curated in one place.</span>
                </>
              )}
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed font-light text-stone-600 sm:text-base">
              {hi
                ? "हर दुकान का अपना अलग वेब पेज। लाइव दाम देखें, WhatsApp पर ऑर्डर भेजें और सीधा UPI से पे करें।"
                : `Every independent store in ${cityText} gets its own refined website. Direct WhatsApp orders and instant UPI — zero commission.`}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#local-shops"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0c0a09] px-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#fafaf9] shadow-float transition-colors hover:bg-[#8a6f3f]"
              >
                {hi ? `${shopCount} दुकानें देखें` : `Explore ${shopCount} Shops`}
                <ArrowRight className="size-3.5" />
              </a>
              <Link
                href={`/bazaar?deal=1${cityQs}`}
                className="inline-flex h-11 items-center rounded-full border border-[#d6cec2] bg-white px-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#0c0a09] transition-colors hover:border-[#b49b67] hover:text-[#8a6f3f]"
              >
                {hi ? "टॉप ऑफ़र" : "View Deals"}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <form
              onSubmit={submit}
              className="flex items-center gap-1.5 rounded-full border border-[#d6cec2] bg-white p-1.5 shadow-float transition-all focus-within:border-[#b49b67] focus-within:ring-2 focus-within:ring-[#b49b67]/20"
            >
              <Search className="ms-3 size-4 shrink-0 text-stone-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={hi ? "दुकान या सामान खोजें..." : "Search shops or pieces..."}
                aria-label="Search products or shops"
                className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-stone-400"
              />
              <button
                type="submit"
                className="inline-flex h-10 shrink-0 items-center rounded-full bg-[#0c0a09] px-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#fafaf9] transition-colors hover:bg-[#8a6f3f]"
              >
                {hi ? "खोजें" : "Search"}
              </button>
            </form>
            <div className="mt-4 flex flex-wrap gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500 tabular-nums">
              <span className="rounded-full border border-border bg-white px-3 py-1">{shopCount} Shops</span>
              <span className="rounded-full border border-border bg-white px-3 py-1">0% Fee</span>
              <span className="rounded-full border border-border bg-white px-3 py-1">{productCount} Items</span>
              {maxDiscount > 0 && (
                <span className="rounded-full border border-[#b49b67]/40 bg-[#f3ede3] px-3 py-1 text-[#8a6f3f]">
                  Up to {maxDiscount}% off
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Full-Width Real-Photo Editorial Lookbook (Mobile Snap Peek) */}
        {cards.length > 0 && (
          <div
            className="reveal -mx-4 mt-7 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 lg:mt-9"
            style={{ animationDelay: "90ms" }}
          >
            {cards.map((item, idx) => {
              const off =
                item.compareAtPrice && item.compareAtPrice > item.price
                  ? Math.round(((item.compareAtPrice - item.price) / item.compareAtPrice) * 100)
                  : 0;
              return (
                <Link
                  key={item.id}
                  href={`/store/${item.storeSlug}/item/${item.id}`}
                  className="group card-lift relative block w-[82vw] max-w-[340px] shrink-0 snap-start overflow-hidden rounded-[1.4rem] border border-border bg-white sm:w-auto sm:max-w-none"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden sm:aspect-[4/3.6]">
                    {/* eslint-disable-next-line @next/next/no-img-element -- clean unfiltered product photo */}
                    <img
                      src={item.image ?? "/demo/black-runner.jpg"}
                      alt={item.name}
                      loading={idx === 0 ? "eager" : "lazy"}
                      className="img-zoom h-full w-full object-cover"
                    />
                  </div>
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0c0a09]/85 via-[#0c0a09]/35 to-transparent p-4 pt-12 text-[#fafaf9]">
                    <div className="flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[10px] font-medium uppercase tracking-[0.18em] text-[#d8c49a]">{item.storeName}</p>
                        <p className="truncate font-serif text-lg leading-snug">{item.name}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#fafaf9] px-3 py-1 text-xs font-semibold text-[#0c0a09] tabular-nums shadow-sm">
                        {formatPrice(item.price, item.currency)}
                      </span>
                    </div>
                  </div>
                  {off > 0 && (
                    <span className="tag-pop absolute start-3 top-3 rounded-full bg-[#0c0a09]/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#fafaf9] backdrop-blur-md">
                      −{off}%
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}

        {/* Quiet Single-Row Trust Line */}
        <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border pt-4 text-[11px] font-medium text-stone-600 sm:flex sm:flex-wrap sm:items-center sm:justify-between">
          <span className="inline-flex items-center gap-1.5"><MessageCircle className="size-3.5 text-[#8a6f3f]" /> {hi ? "सीधा WhatsApp ऑर्डर" : "Direct WhatsApp Orders"}</span>
          <span className="inline-flex items-center gap-1.5"><QrCode className="size-3.5 text-[#8a6f3f]" /> {hi ? "0% कमीशन · UPI QR" : "0% Commission · Direct UPI"}</span>
          <span className="inline-flex items-center gap-1.5"><Store className="size-3.5 text-[#8a6f3f]" /> {hi ? "हर दुकान का अलग लिंक" : "Standalone Shop URLs"}</span>
          <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-3.5 text-[#8a6f3f]" /> {hi ? "कोई ऐप डाउनलोड नहीं" : "No App Download Needed"}</span>
        </div>
      </div>

      {/* Editorial Obsidian & Gold Strip */}
      <div className="relative bg-[#0c0a09] text-[#fafaf9]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <p className="flex items-center gap-2.5 text-xs font-medium tracking-wide text-stone-200 sm:text-sm">
            <span className="size-1.5 rounded-full bg-[#b49b67]" aria-hidden />
            {hi
              ? "अपनी दुकान, बुटीक या ब्रांड को ऑनलाइन लाएँ — 0% कमीशन।"
              : "Launch your own refined storefront in 5 minutes — 0% commission."}
          </p>
          <Link
            href="/sell"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#b49b67] px-4 text-[10px] font-bold uppercase tracking-[0.2em] text-[#0c0a09] transition-colors hover:bg-[#d8c49a]"
          >
            {hi ? "अभी शुरू करें" : "Start Free"} <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}

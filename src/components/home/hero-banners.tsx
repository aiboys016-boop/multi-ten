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
    ...(maxDiscount > 0 ? [`${hi ? `${maxDiscount}% तक छूट` : `Up to ${maxDiscount}% off`}`] : []),
  ];

  return (
    <section className="border-b border-border bg-white">
      <div className="mx-auto max-w-6xl px-4 pt-6 pb-8 sm:px-6 md:pt-10 md:pb-10">
        {/* Editorial Metadata Hairline */}
        <div className="reveal flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          <p className="inline-flex items-center gap-2 text-foreground">
            <span className="size-1.5 rounded-full bg-primary" aria-hidden />
            <MapPin className="size-3.5 text-primary" />
            <span>{metaParts.join(" · ")}</span>
          </p>
          <Link href="/sell" className="hidden items-center gap-1 text-primary hover:underline sm:inline-flex">
            {hi ? "अपनी दुकान ऑनलाइन लाएँ" : "List your shop free"}
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>

        {/* Masthead Headline + Unified Search Row */}
        <div className="reveal mt-6 grid gap-6 lg:mt-8 lg:grid-cols-12 lg:items-end lg:gap-10">
          <div className="lg:col-span-7">
            <h1 className="text-[2.15rem] leading-[1.04] font-extrabold tracking-[-0.04em] text-foreground text-balance sm:text-5xl lg:text-[3.75rem]">
              {hi
                ? `${cityText} की असली दुकानें, अब एक टैप दूर।`
                : `Real shops in ${cityText}, one tap away.`}
            </h1>
            <p className="mt-3.5 max-w-xl text-[15px] leading-relaxed text-muted-foreground sm:text-base">
              {hi
                ? "हर दुकान का अपना अलग वेब पेज। लाइव दाम देखें, WhatsApp पर ऑर्डर भेजें और सीधा UPI से पे करें।"
                : "Every neighborhood store gets its own clean website. Live prices, WhatsApp orders, and direct UPI payments."}
            </p>
          </div>

          <div className="lg:col-span-5">
            <form
              onSubmit={submit}
              className="flex items-center gap-1.5 rounded-xl border border-input bg-[#f8fafc] p-1.5 transition-all focus-within:border-primary focus-within:bg-white focus-within:ring-3 focus-within:ring-primary/15"
            >
              <Search className="ms-2.5 size-4 shrink-0 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={hi ? "दुकान या सामान खोजें..." : "Search shops or items..."}
                aria-label="Search products or shops"
                className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                className="inline-flex h-10 shrink-0 items-center rounded-lg bg-[#0f172a] px-4 text-sm font-semibold text-white transition-colors hover:bg-primary active:scale-[0.98]"
              >
                {hi ? "खोजें" : "Search"}
              </button>
            </form>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold sm:text-sm">
              <a href="#local-shops" className="inline-flex items-center gap-1 text-foreground hover:text-primary">
                {hi ? `${shopCount} दुकानें देखें` : `Browse ${shopCount} shops`}
                <ArrowRight className="size-3.5" />
              </a>
              <Link href={`/bazaar?deal=1${cityQs}`} className="text-muted-foreground hover:text-foreground">
                {hi ? "टॉप ऑफ़र" : "Top offers"}
              </Link>
              <Link href="/sell" className="text-primary hover:underline sm:hidden">
                {hi ? "दुकान जोड़ें →" : "Create shop →"}
              </Link>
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
                  href={`/store/${item.storeSlug}?p=${encodeURIComponent(item.id)}`}
                  className="group card-lift relative block w-[82vw] max-w-[340px] shrink-0 snap-start overflow-hidden rounded-2xl border border-border bg-muted sm:w-auto sm:max-w-none"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden sm:aspect-[4/4.2]">
                    {/* eslint-disable-next-line @next/next/no-img-element -- clean unfiltered product photo */}
                    <img
                      src={item.image ?? "/demo/black-runner.jpg"}
                      alt={item.name}
                      loading={idx === 0 ? "eager" : "lazy"}
                      className="img-zoom h-full w-full object-cover"
                    />
                  </div>
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0f172a]/85 via-[#0f172a]/35 to-transparent p-4 pt-12 text-white">
                    <div className="flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-medium text-white/80">{item.storeName}</p>
                        <p className="truncate text-sm font-bold leading-snug sm:text-[15px]">{item.name}</p>
                      </div>
                      <span className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-extrabold text-[#0f172a] tabular-nums">
                        {formatPrice(item.price, item.currency)}
                      </span>
                    </div>
                  </div>
                  {off > 0 && (
                    <span className="tag-pop absolute start-3 top-3 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold text-primary-foreground shadow-sm">
                      −{off}%
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}

        {/* Quiet Single-Row Trust Line */}
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border/80 pt-4 text-xs font-medium text-muted-foreground sm:flex sm:flex-wrap sm:items-center sm:justify-between">
          <span className="inline-flex items-center gap-1.5"><MessageCircle className="size-3.5 text-primary" /> {hi ? "सीधा WhatsApp ऑर्डर" : "Direct WhatsApp Orders"}</span>
          <span className="inline-flex items-center gap-1.5"><QrCode className="size-3.5 text-primary" /> {hi ? "0% कमीशन · UPI QR" : "0% Commission · Direct UPI"}</span>
          <span className="inline-flex items-center gap-1.5"><Store className="size-3.5 text-primary" /> {hi ? "हर दुकान का अलग लिंक" : "Standalone Shop URLs"}</span>
          <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-3.5 text-primary" /> {hi ? "कोई ऐप डाउनलोड नहीं" : "No App Download Needed"}</span>
        </div>
      </div>
    </section>
  );
}

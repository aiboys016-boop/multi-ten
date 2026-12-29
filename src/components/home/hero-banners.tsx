"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight, Search } from "lucide-react";
import type { BazaarProduct } from "@/lib/store/directory";
import { formatPrice, productHref } from "@/lib/store/format";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface HeroBannersProps {
  hi: boolean;
  city: string;
  shopCount: number;
  productCount: number;
  maxDiscount: number;
  showcase: BazaarProduct[];
}

const SLIDE_DURATION_S = 5.5;

const SLIDES = {
  en: [
    {
      lead: "Real local shops,",
      accent: "worth discovering.",
      sub: "Live prices, clean storefronts & direct WhatsApp orders from stores in your city.",
    },
    {
      lead: "Your own store,",
      accent: "zero commission.",
      sub: "Standalone link, catalog, and printable QR standee — ready in 5 minutes.",
    },
    {
      lead: "Counter to chat,",
      accent: "in a single tap.",
      sub: "No app download. Pick your item, add to bag, confirm straight with the owner.",
    },
  ],
  hi: [
    {
      lead: "आपके शहर की दुकानें,",
      accent: "अब एक टैप दूर।",
      sub: "लाइव दाम, साफ़ वेब पेज और सीधा WhatsApp ऑर्डर — 0% कमीशन।",
    },
    {
      lead: "आपका अपना स्टोर,",
      accent: "जीरो कमीशन।",
      sub: "अलग लिंक, कैटलॉग और प्रिंटेबल QR पोस्टर — सिर्फ़ 5 मिनट में तैयार।",
    },
    {
      lead: "काउंटर से WhatsApp,",
      accent: "बस एक क्लिक में।",
      sub: "कोई ऐप डाउनलोड नहीं — सीधे दुकानदार से ऑर्डर कन्फ़र्म करें।",
    },
  ],
} as const;

/**
 * GSAP editorial spotlight hero:
 * - Masked Bodoni Moda line reveal across 3 rotating value slides with progress indicators.
 * - Interactive layered product gallery deck (hover/click brings card forward via expo.out).
 * - Subtle ScrollTrigger parallax on mountain backdrop; native snap-peek carousel on mobile.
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
  const rootRef = useRef<HTMLElement>(null);
  const bgRef = useRef<HTMLImageElement>(null);
  const deckRefs = useRef<(HTMLDivElement | null)[]>([]);
  const textRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState("");
  const [slide, setSlide] = useState(0);
  const [activeCard, setActiveCard] = useState(0);
  const [paused, setPaused] = useState(false);

  const slides = hi ? SLIDES.hi : SLIDES.en;
  const deck = showcase.slice(0, 4);
  const cityQs = city !== "ALL" ? `&city=${encodeURIComponent(city)}` : "";
  const metaParts = [
    city === "ALL" ? (hi ? "सभी शहर" : "All Cities") : city,
    `${shopCount} ${hi ? "दुकानें" : shopCount === 1 ? "shop" : "shops"}`,
    `${productCount} ${hi ? "आइटम" : productCount === 1 ? "item" : "items"}`,
  ];

  const stepSlide = useCallback(
    (delta: number) => {
      setSlide((s) => (s + delta + slides.length) % slides.length);
      if (deck.length > 0) setActiveCard((c) => (c + delta + deck.length) % deck.length);
    },
    [slides.length, deck.length],
  );

  // Respect user motion preference
  const prefersReduced = () =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Initial mount entrance + subtle ScrollTrigger backdrop parallax
  useGSAP(
    () => {
      if (prefersReduced()) return;
      if (bgRef.current) {
        gsap.to(bgRef.current, {
          yPercent: 12,
          ease: "none",
          scrollTrigger: {
            trigger: rootRef.current,
            start: "top top",
            end: "bottom top",
            scrub: 1.2,
          },
        });
      }
      gsap.from(".hero-stagger", {
        y: 26,
        opacity: 0,
        duration: 0.9,
        ease: "expo.out",
        stagger: 0.08,
        clearProps: "transform",
      });
    },
    { scope: rootRef },
  );

  // Masked editorial text swap whenever slide changes
  useGSAP(
    () => {
      if (!textRef.current || prefersReduced()) return;
      const lines = textRef.current.querySelectorAll(".hero-line");
      gsap.fromTo(
        lines,
        { yPercent: 108, opacity: 0.2 },
        { yPercent: 0, opacity: 1, duration: 0.85, ease: "power4.out", stagger: 0.09 },
      );
      const sub = textRef.current.querySelector(".hero-sub");
      if (sub) {
        gsap.fromTo(sub, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "power3.out", delay: 0.14 });
      }
    },
    { scope: rootRef, dependencies: [slide] },
  );

  // Quiet auto-cycle timer (pauses cleanly on hover or reduced motion)
  useEffect(() => {
    if (paused || prefersReduced()) return;
    const timer = setTimeout(() => stepSlide(1), SLIDE_DURATION_S * 1000);
    return () => clearTimeout(timer);
  }, [slide, paused, stepSlide]);

  // Layered desktop deck fan animation (expo.out — heavy, unhurried, non-bouncy)
  useGSAP(
    () => {
      const n = deck.length;
      if (!n) return;
      const reduced = prefersReduced();
      deckRefs.current.forEach((el, idx) => {
        if (!el) return;
        let offset = idx - activeCard;
        if (offset > n / 2) offset -= n;
        if (offset < -n / 2) offset += n;

        const isFront = offset === 0;
        const clamped = Math.max(-2, Math.min(2, offset));
        const abs = Math.abs(clamped);

        const target = {
          x: clamped * 88,
          y: abs * 16,
          scale: isFront ? 1 : Math.max(0.8, 1 - abs * 0.095),
          rotation: clamped * 4.5,
          opacity: isFront ? 1 : abs === 1 ? 0.82 : 0.42,
          zIndex: 30 - abs * 5,
        };
        if (reduced) gsap.set(el, target);
        else gsap.to(el, { ...target, duration: 0.78, ease: "expo.out", overwrite: "auto" });
      });
    },
    { scope: rootRef, dependencies: [activeCard, deck.length] },
  );

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const sp = new URLSearchParams();
    if (query.trim()) sp.set("q", query.trim());
    if (city !== "ALL") sp.set("city", city);
    const qs = sp.toString();
    router.push(qs ? `/bazaar?${qs}` : "/bazaar");
  }

  const currentSlide = slides[slide] ?? slides[0];

  return (
    <section
      ref={rootRef}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden border-b border-border bg-[#faf7f0]"
    >
      {/* Parallax Himalayan backdrop */}
      {/* eslint-disable-next-line @next/next/no-img-element -- static immutable hero backdrop */}
      <img
        ref={bgRef}
        src="/demo/himalaya-day.jpg"
        alt=""
        aria-hidden
        loading="eager"
        fetchPriority="high"
        decoding="async"
        className="pointer-events-none absolute inset-0 -top-[6%] h-[116%] w-full object-cover object-[50%_28%] opacity-48 will-change-transform"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#fafaf9]/62 via-[#faf7f0]/68 to-[#fafaf9]"
        aria-hidden
      />

      <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-12 lg:py-14">
        {/* Main Split Editorial Hero — Apple/Zara Quiet Restraint */}
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left: Quiet Location Eyebrow + Masked Rotating Headline + Search + Actions */}
          <div className="lg:col-span-6">
            <p className="hero-stagger mb-3.5 text-[10.5px] font-semibold uppercase tracking-[0.26em] text-[#8a6f3f] tabular-nums">
              {metaParts.slice(0, 2).join(" · ")}
            </p>
            <div ref={textRef} className="min-h-[144px] sm:min-h-[168px] lg:min-h-[196px]">
              <h1 className="font-serif text-[2.3rem] leading-[1.03] font-normal tracking-[-0.025em] text-[#0c0a09] sm:text-5xl lg:text-[3.65rem]">
                <span className="block overflow-hidden pb-0.5">
                  <span className="hero-line block">{currentSlide.lead}</span>
                </span>
                <span className="block overflow-hidden pb-1">
                  <span className="hero-line block italic text-[#8a6f3f]">{currentSlide.accent}</span>
                </span>
              </h1>
              <p className="hero-sub mt-3.5 max-w-lg text-[14.5px] leading-relaxed font-normal text-stone-700 sm:mt-4 sm:text-[15.5px] sm:font-light sm:text-stone-600">
                {currentSlide.sub}
              </p>
            </div>

            {/* Unified Search Pill */}
            <form
              onSubmit={submit}
              className="hero-stagger mt-4 flex items-center gap-1.5 rounded-full border border-[#d6cec2] bg-white/95 p-1.5 shadow-float backdrop-blur-sm transition-all focus-within:border-[#b49b67] focus-within:ring-2 focus-within:ring-[#b49b67]/20"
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

            {/* Primary CTAs */}
            <div className="hero-stagger mt-4 flex flex-wrap items-center gap-2.5">
              <a
                href="#local-shops"
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0c0a09] px-5 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#fafaf9] shadow-float transition-colors hover:bg-[#8a6f3f]"
              >
                {hi ? `${shopCount} दुकानें देखें` : `Explore ${shopCount} Shops`}
                <ArrowRight className="size-3.5" />
              </a>
              <Link prefetch={false}
                href={`/bazaar?deal=1${cityQs}`}
                className="inline-flex h-10 items-center rounded-full border border-[#d6cec2] bg-white/95 px-4 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#0c0a09] transition-colors hover:border-[#b49b67] hover:text-[#8a6f3f]"
              >
                {hi ? "टॉप ऑफ़र" : "View Deals"}
              </Link>
              {maxDiscount > 0 && (
                <span className="hidden rounded-full border border-[#b49b67]/40 bg-[#f3ede3]/95 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8a6f3f] tabular-nums sm:inline-flex">
                  Up to {maxDiscount}% off
                </span>
              )}
            </div>
          </div>

          {/* Right: Interactive GSAP Layered Product Showcase Deck (Desktop) */}
          {deck.length > 0 && (
            <div className="hero-stagger hidden lg:col-span-6 lg:block">
              <div className="relative mx-auto flex h-[390px] max-w-[460px] items-center justify-center">
                {deck.map((item, idx) => {
                  const isFront = idx === activeCard;
                  const off =
                    item.compareAtPrice && item.compareAtPrice > item.price
                      ? Math.round(((item.compareAtPrice - item.price) / item.compareAtPrice) * 100)
                      : 0;
                  const href = productHref(item.storeSlug, { id: item.id, name: item.name });
                  return (
                    <div
                      key={item.id}
                      ref={(el) => {
                        deckRefs.current[idx] = el;
                      }}
                      onMouseEnter={() => {
                        if (!isFront) setActiveCard(idx);
                      }}
                      onClick={(e) => {
                        if (!isFront) {
                          e.preventDefault();
                          setActiveCard(idx);
                        }
                      }}
                      className="absolute w-[285px] cursor-pointer select-none will-change-transform"
                    >
                      <Link prefetch={false}
                        href={href}
                        tabIndex={isFront ? 0 : -1}
                        className="group relative block overflow-hidden rounded-[1.5rem] border border-[#d6cec2]/90 bg-white shadow-[0_28px_60px_-24px_rgba(12,10,9,0.42)]"
                      >
                        <div className="aspect-[4/4.6] w-full overflow-hidden bg-[#f3ede3]">
                          {/* eslint-disable-next-line @next/next/no-img-element -- clean unfiltered product photo */}
                          <img
                            src={item.image ?? "/demo/black-runner.jpg"}
                            alt={item.name}
                            loading={idx === 0 ? "eager" : "lazy"}
                            className="img-zoom h-full w-full object-cover"
                          />
                        </div>
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0c0a09]/88 via-[#0c0a09]/38 to-transparent p-4 pt-14 text-[#fafaf9]">
                          <div className="flex items-end justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-[10px] font-medium uppercase tracking-[0.2em] text-[#d8c49a]">
                                {item.storeName}
                              </p>
                              <p className="truncate font-serif text-[19px] leading-snug">{item.name}</p>
                            </div>
                            <span className="shrink-0 rounded-full bg-[#fafaf9] px-3 py-1 text-xs font-semibold tabular-nums text-[#0c0a09] shadow-sm">
                              {formatPrice(item.price, item.currency)}
                            </span>
                          </div>
                        </div>
                        {off > 0 && (
                          <span className="absolute start-3 top-3 rounded-full bg-[#0c0a09]/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#fafaf9] backdrop-blur-md">
                            −{off}%
                          </span>
                        )}
                      </Link>
                    </div>
                  );
                })}
              </div>

              {/* Minimal Apple-Style Indicator Dots (zero numeric counter chrome) */}
              {deck.length > 1 && (
                <div className="mt-3 flex items-center justify-center gap-2" role="tablist" aria-label="Featured showcase">
                  {deck.map((item, i) => {
                    const active = i === activeCard;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        aria-label={`Show ${item.name}`}
                        onClick={() => {
                          setActiveCard(i);
                          setSlide(i % slides.length);
                        }}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          active ? "w-6 bg-[#8a6f3f]" : "w-1.5 bg-stone-300 hover:bg-stone-400"
                        }`}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile / Tablet Snap-Peek Product Showcase */}
        {deck.length > 0 && (
          <div className="hero-stagger -mx-4 mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:hidden">
            {deck.slice(0, 3).map((item, idx) => {
              const off =
                item.compareAtPrice && item.compareAtPrice > item.price
                  ? Math.round(((item.compareAtPrice - item.price) / item.compareAtPrice) * 100)
                  : 0;
              return (
                <Link prefetch={false}
                  key={item.id}
                  href={productHref(item.storeSlug, { id: item.id, name: item.name })}
                  className="group relative block w-[78vw] max-w-[300px] shrink-0 snap-start overflow-hidden rounded-[1.35rem] border border-border bg-white sm:w-auto sm:max-w-none"
                >
                  <div className="aspect-[4/3.6] w-full overflow-hidden bg-[#f3ede3]">
                    {/* eslint-disable-next-line @next/next/no-img-element -- clean unfiltered product photo */}
                    <img
                      src={item.image ?? "/demo/black-runner.jpg"}
                      alt={item.name}
                      loading={idx === 0 ? "eager" : "lazy"}
                      className="img-zoom h-full w-full object-cover"
                    />
                  </div>
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0c0a09]/85 via-[#0c0a09]/35 to-transparent p-3.5 pt-10 text-[#fafaf9]">
                    <div className="flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[10px] font-medium uppercase tracking-[0.18em] text-[#d8c49a]">{item.storeName}</p>
                        <p className="truncate font-serif text-base leading-snug">{item.name}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#fafaf9] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#0c0a09]">
                        {formatPrice(item.price, item.currency)}
                      </span>
                    </div>
                  </div>
                  {off > 0 && (
                    <span className="absolute start-2.5 top-2.5 rounded-full bg-[#0c0a09]/85 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#fafaf9] backdrop-blur-md">
                      −{off}%
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}

      </div>

      {/* Editorial Obsidian & Gold Strip */}
      <div className="relative bg-[#0c0a09] text-[#fafaf9]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-3.5">
          <p className="flex min-w-0 items-center gap-2 text-[11.5px] font-medium tracking-wide text-stone-200 sm:gap-2.5 sm:text-sm">
            <span className="size-1.5 shrink-0 rounded-full bg-[#b49b67]" aria-hidden />
            <span className="truncate sm:hidden">
              {hi ? "5 मिनट में अपना स्टोर · 0% फ़ीस" : "Your store in 5 min · 0% commission"}
            </span>
            <span className="hidden sm:inline">
              {hi
                ? "अपनी दुकान, बुटीक या ब्रांड को ऑनलाइन लाएँ — 0% कमीशन।"
                : "Launch your own refined storefront in 5 minutes — 0% commission."}
            </span>
          </p>
          <Link prefetch={false}
            href="/sell"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-[#b49b67] px-3.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#0c0a09] transition-colors hover:bg-[#d8c49a] sm:h-9 sm:px-4 sm:tracking-[0.2em]"
          >
            {hi ? "शुरू करें" : "Start Free"} <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}

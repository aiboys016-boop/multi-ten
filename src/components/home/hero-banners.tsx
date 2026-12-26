"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, MapPin, Search } from "lucide-react";

interface HeroBannersProps {
  hi: boolean;
  city: string;
  shopCount: number;
  productCount: number;
  maxDiscount: number;
  heroImage: string;
  secondaryImage: string;
  primaryCaption: string;
  secondaryCaption: string;
}

/** Calm, editorial split hero with clean unfiltered photography — zero heavy overlays */
export function HeroBanners({
  hi,
  city,
  shopCount,
  productCount,
  maxDiscount,
  heroImage,
  secondaryImage,
  primaryCaption,
  secondaryCaption,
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

  return (
    <section className="border-b border-border bg-white">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 md:py-14 lg:grid-cols-12 lg:gap-12">
        {/* Clean Editorial Text Column */}
        <div className="reveal lg:col-span-6">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            <MapPin className="size-3.5 text-primary" />
            {city === "ALL" ? (hi ? "लोकल ऑनलाइन बाज़ार" : "Local Store Network") : `${city} · Uttarakhand`}
          </p>

          <h1 className="mt-4 text-3xl leading-[1.12] font-extrabold tracking-tight text-foreground text-balance sm:text-5xl">
            {hi
              ? `${cityText} की हर दुकान की अपनी आसान वेबसाइट।`
              : `Local shops in ${cityText}, each with its own simple website.`}
          </h1>

          <p className="mt-4 max-w-lg text-base leading-relaxed text-muted-foreground">
            {hi
              ? "असली दुकानों से सीधा सामान देखें — लाइव दाम, स्टॉक, WhatsApp ऑर्डर और सीधा दुकानदार को UPI पेमेंट।"
              : "Browse neighborhood catalogs with live prices and stock. Send orders on WhatsApp and pay directly to the shop via UPI."}
          </p>

          {/* Clean Inline Search Bar */}
          <form onSubmit={submit} className="mt-7 flex max-w-lg items-center gap-2 rounded-lg border border-border bg-background p-1.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
            <Search className="ms-2 size-4 shrink-0 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={hi ? "कुर्ता, राशन, ईयरबड्स या दुकान खोजें..." : "Search products or shops..."}
              aria-label="Search products or shops"
              className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <button
              type="submit"
              className="inline-flex h-10 shrink-0 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              {hi ? "खोजें" : "Search"}
            </button>
          </form>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <a href="#local-shops" className="inline-flex items-center gap-1.5 font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground">
              {hi ? `${shopCount} दुकानें देखें` : `Browse ${shopCount} shops`} <ArrowRight className="size-4" />
            </a>
            <Link href="/sell" className="font-semibold text-primary underline-offset-4 hover:underline">
              {hi ? "अपनी दुकान की वेबसाइट बनाएँ →" : "Create your shop website →"}
            </Link>
          </div>

          <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-3 border-t border-border pt-5 text-sm tabular-nums">
            <div>
              <dt className="text-xs text-muted-foreground">{hi ? "एक्टिव दुकानें" : "Active Shops"}</dt>
              <dd className="text-lg font-extrabold text-foreground">{shopCount}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{hi ? "लाइव आइटम" : "Live Items"}</dt>
              <dd className="text-lg font-extrabold text-foreground">{productCount}</dd>
            </div>
            {maxDiscount > 0 && (
              <div>
                <dt className="text-xs text-muted-foreground">{hi ? "टॉप ऑफ़र" : "Best Offer"}</dt>
                <dd className="text-lg font-extrabold text-primary">
                  <Link href={`/bazaar?deal=1${cityQs}`} className="hover:underline">
                    {hi ? `${maxDiscount}% तक छूट` : `Up to ${maxDiscount}% off`}
                  </Link>
                </dd>
              </div>
            )}
          </dl>
        </div>

        {/* Clean Unfiltered Real Photography Composition */}
        <div className="grid grid-cols-12 gap-3 lg:col-span-6">
          <figure className="group card-lift reveal col-span-7 overflow-hidden rounded-2xl border border-border bg-muted" style={{ animationDelay: "90ms" }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- clean unfiltered store photo */}
            <img
              src={heroImage}
              alt={primaryCaption}
              className="aspect-[4/5] h-full w-full object-cover"
            />
          </figure>
          <div className="col-span-5 flex flex-col gap-3">
            <figure className="flex-1 overflow-hidden rounded-xl border border-border bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element -- clean unfiltered store photo */}
              <img
                src={secondaryImage}
                alt={secondaryCaption}
                className="aspect-[4/5] h-full w-full object-cover"
              />
            </figure>
            <Link
              href={`/bazaar?deal=1${cityQs}`}
              className="flex flex-col justify-center rounded-xl border border-border bg-background px-4 py-4 transition-colors hover:border-foreground/40"
            >
              <span className="text-xs font-medium text-muted-foreground">{hi ? "आज के ऑफ़र" : "Featured"}</span>
              <span className="mt-0.5 text-sm font-bold text-foreground">
                {hi ? "सभी डील्स देखें →" : "Explore local deals →"}
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

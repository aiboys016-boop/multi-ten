"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  ArrowLeft,
  ChevronLeft,
  Copy,
  ExternalLink,
  Gift,
  MapPin,
  MessageCircle,
  Minus,
  Package,
  Plus,
  QrCode,
  RefreshCw,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { LanguageSwitch } from "@/components/language-switch";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { formatPrice } from "@/lib/store/format";
import type { PublicStore } from "@/lib/store/public";
import { boardVars } from "@/lib/store/theme";
import { cn } from "@/lib/utils";
import { OrderSlip } from "../../order-slip";
import type { StoreProduct } from "../../product-sheet";
import { savingOf, useCart } from "../../use-cart";

/** Full editorial Atelier Product Detail Page (inspired by SHELF. — zero heavy JS, honest reviews empty-state). */
export function ItemDetail({ store, product }: { store: PublicStore; product: StoreProduct }) {
  const t = useTranslations("shop");
  const router = useRouter();
  const cart = useCart(store);
  const price = (amount: number) => formatPrice(amount, store.currency);
  const [activeImg, setActiveImg] = useState(0);
  const [variant, setVariant] = useState<string | null>(product.variants.length === 1 ? product.variants[0]! : null);
  const [quantity, setQuantity] = useState(1);
  const [missed, setMissed] = useState(0);
  const [slipOpen, setSlipOpen] = useState(false);

  const catById = useMemo(() => new Map(store.categories.map((c) => [c.id, c])), [store.categories]);
  const categoryName = product.categoryId ? catById.get(product.categoryId)?.name ?? null : null;
  const saving = savingOf(product);
  const pct = product.compareAtPrice && product.compareAtPrice > product.price ? Math.round((saving / product.compareAtPrice) * 100) : 0;
  const needsSize = product.variants.length > 0 && !variant;

  const related = useMemo(() => {
    const sameCat = store.products.filter((p) => p.id !== product.id && p.categoryId === product.categoryId);
    const others = store.products.filter((p) => p.id !== product.id && p.categoryId !== product.categoryId);
    return [...sameCat, ...others].slice(0, 4);
  }, [store.products, product.id, product.categoryId]);

  const reviewWaUrl = `https://wa.me/${store.whatsappNumber}?text=${encodeURIComponent(
    `Hi ${store.name}, here is my review for ${product.name}: `,
  )}`;
  const askWaUrl = `https://wa.me/${store.whatsappNumber}?text=${encodeURIComponent(
    `Hi ${store.name}, I have a question about ${product.name}: `,
  )}`;

  function handleOrderNow() {
    if (needsSize) return setMissed((n) => n + 1);
    cart.add(product, variant, quantity);
    setSlipOpen(true);
  }

  function handleAddOnly() {
    if (needsSize) return setMissed((n) => n + 1);
    cart.add(product, variant, quantity);
    toast.success(`Added ${product.name} to bag`, {
      action: { label: "Checkout", onClick: () => setSlipOpen(true) },
    });
  }

  async function sharePage() {
    const url = window.location.href;
    if (navigator.share) return void navigator.share({ title: product.name, text: `${product.name} — ${price(product.price)} at ${store.name}`, url }).catch(() => {});
    await navigator.clipboard.writeText(url).then(() => toast.success(t("linkCopied")), () => toast.error(t("linkFailed")));
  }

  const faqs = [
    {
      q: "How do I place my order?",
      a: `Select your option and tap "Add to Bag" or "Order on WhatsApp". Your clean itemized slip goes directly to ${store.name} — zero app download or account signup.`,
    },
    {
      q: "How do I pay?",
      a: store.takesUpi
        ? `Right after placing your order slip, you can scan an exact-amount UPI QR straight to ${store.name}'s account (GPay, PhonePe, Paytm) or confirm cash/delivery on WhatsApp. Zero extra fees.`
        : `Payment and pickup/delivery are confirmed directly with ${store.name} on WhatsApp.`,
    },
    {
      q: "How do I pick my size or option?",
      a: product.variants.length
        ? `Available options for this piece: ${product.variants.join(", ")}. Message ${store.name} on WhatsApp anytime for measurements or custom requests.`
        : `This item comes in a standard ready option. Message ${store.name} on WhatsApp for custom notes or gift requests.`,
    },
    {
      q: "What about delivery, gifting, and exchange?",
      a: `Local pickup, shipping across India,${store.giftWrapEnabled && store.giftWrapFee > 0 ? ` optional +${price(store.giftWrapFee)} gift box & printed card,` : ""} and exchanges are handled directly by ${store.name}. Tap Chat on WhatsApp before confirming your order.`,
    },
  ];

  const mainSrc = product.images[activeImg] ?? product.images[0] ?? null;

  return (
    <div className="min-h-dvh bg-[#fafaf9] pb-24 text-[#0c0a09] sm:pb-0" style={boardVars(store.boardColor)}>
      {/* Minimal Announcement Marquee */}
      <div className="flex h-8 items-center overflow-hidden bg-[#0c0a09] text-[#fafaf9]/90">
        <div className="animate-marquee flex whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.26em]">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0">
              {[
                store.takesUpi ? "Direct UPI QR Accepted" : "Direct WhatsApp Ordering",
                "Zero Extra Platform Fee",
                store.city ? `Official Store · ${store.city}` : `Official Store · ${store.name}`,
                "Gift Box & Custom Card Optional",
              ].map((line) => (
                <span key={line} className="mx-8 inline-flex items-center gap-3">
                  <span className="size-1 rounded-full bg-[#b49b67]" aria-hidden />
                  {line}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Glass Store Navbar */}
      <header className="sticky top-0 z-30 border-b border-border bg-[#fafaf9]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href={`/store/${store.slug}`} className="inline-flex min-w-0 items-center gap-2">
            <ArrowLeft className="size-4 shrink-0 text-stone-500" />
            <span className="truncate font-serif text-xl font-semibold tracking-tight text-[#0c0a09] sm:text-2xl">
              {store.name}<span className="text-[#b49b67]">.</span>
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-1.5">
            <LanguageSwitch />
            <button type="button" onClick={sharePage} aria-label="Share product" className="flex size-10 items-center justify-center rounded-full text-stone-600 hover:bg-[#f3ede3] hover:text-[#0c0a09]">
              <Share2 className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setSlipOpen(true)}
              aria-label="Open bag"
              className={cn(
                "relative inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors",
                cart.count > 0 ? "bg-[#0c0a09] text-[#fafaf9]" : "border border-border bg-white text-[#0c0a09] hover:border-[#b49b67]",
              )}
            >
              <ShoppingBag className="size-4" />
              {cart.count > 0 && <span className="tabular-nums">{cart.count}</span>}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 pb-16 sm:px-6 sm:pt-9">
        {/* Back Breadcrumb */}
        <nav className="mb-6 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-stone-400" aria-label="Breadcrumb">
          <Link href={`/store/${store.slug}`} className="inline-flex items-center gap-1 hover:text-[#0c0a09]">
            <ChevronLeft className="size-3.5" /> {categoryName ?? store.name}
          </Link>
        </nav>

        {/* Two-Column Editorial PDP */}
        <section className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-14">
          {/* Left Sticky Gallery (1–2 photos) */}
          <div className="self-start lg:sticky lg:top-24">
            <div className="group relative aspect-[3/4] overflow-hidden rounded-[1.6rem] border border-border bg-[#f3ede3] shadow-float">
              {mainSrc ? (
                // eslint-disable-next-line @next/next/no-img-element -- merchant photos from any host
                <img
                  src={mainSrc}
                  alt={product.name}
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-stone-400">
                  <Package className="size-12" />
                </div>
              )}
              {pct > 0 && (
                <span className="absolute start-4 top-4 rounded-full bg-[#0c0a09]/85 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#fafaf9] backdrop-blur-md">
                  −{pct}%
                </span>
              )}
              {product.stock !== null && product.stock <= 5 && (
                <span className="absolute end-4 top-4 rounded-full border border-[#b49b67]/40 bg-white/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8a6f3f] backdrop-blur-md">
                  Only {product.stock} left
                </span>
              )}
              {product.images.length > 0 && (
                <span className="absolute end-4 bottom-4 rounded-full bg-[#0c0a09]/70 px-2.5 py-1 text-[10px] font-semibold tabular-nums text-[#fafaf9] backdrop-blur-md">
                  {activeImg + 1} / {product.images.length}
                </span>
              )}
            </div>

            {product.images.length > 1 && (
              <div className="mt-4 flex gap-3">
                {product.images.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setActiveImg(i)}
                    className={cn(
                      "size-20 overflow-hidden rounded-xl border-2 bg-white transition-all",
                      i === activeImg ? "border-[#0c0a09] shadow-sm" : "border-border opacity-70 hover:opacity-100",
                    )}
                    aria-label={`View photo ${i + 1}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- gallery thumbnail */}
                    <img src={src} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Product Details Column */}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#8a6f3f]">
              {categoryName ?? store.name}
            </p>
            <h1 className="mt-2 font-serif text-3xl leading-[1.1] font-normal text-[#0c0a09] sm:text-[42px]">
              {product.name}
            </h1>

            {/* Subtle Craft Pill Tags */}
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full border border-border bg-white px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-600">
                {store.businessType === "BOUTIQUE" ? "Custom Crafted" : "Live Stock"}
              </span>
              {store.takesUpi && (
                <span className="rounded-full border border-[#b49b67]/40 bg-[#faf7f0] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8a6f3f]">
                  UPI · GPay Ready
                </span>
              )}
              {store.city && (
                <span className="rounded-full border border-border bg-white px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-600">
                  {store.city}
                </span>
              )}
            </div>

            {/* Price */}
            <div className="mt-6 flex items-end gap-3 border-b border-border pb-5 tabular-nums">
              <span className="font-serif text-[38px] leading-none text-[#0c0a09]">{price(product.price)}</span>
              {saving > 0 && (
                <>
                  <span className="mb-1 text-base text-stone-400 line-through">{price(product.compareAtPrice!)}</span>
                  <span className="mb-1.5 text-xs font-semibold text-emerald-700">Save {price(saving)}</span>
                </>
              )}
            </div>

            {product.description && (
              <p className="mt-4 text-sm leading-relaxed font-light whitespace-pre-line text-stone-600 sm:text-[15px]">
                {product.description}
              </p>
            )}

            {/* Order Info Callout */}
            <div className="mt-5 flex items-center gap-2.5 rounded-2xl border border-border bg-white px-4 py-3 text-xs text-stone-600">
              <Sparkles className="size-4 shrink-0 text-[#8a6f3f]" />
              <span>
                {store.giftWrapEnabled && store.giftWrapFee > 0
                  ? `Optional +${price(store.giftWrapFee)} gift box & custom printed card available in your order bag.`
                  : store.businessType === "BOUTIQUE"
                    ? "Made / reserved to order — confirm timing directly on WhatsApp."
                    : "Direct order confirmation on WhatsApp — zero extra platform fees."}
              </span>
            </div>

            {/* Variant Selector */}
            {product.variants.length > 0 && (
              <div className="mt-6">
                <p className={cn("mb-2.5 text-[10px] font-semibold uppercase tracking-[0.22em]", missed > 0 && needsSize ? "text-destructive" : "text-stone-500")}>
                  {needsSize ? (missed ? "Please select an option first" : "Select Option / Size") : `Selected: ${variant}`}
                </p>
                <div className={cn("flex flex-wrap gap-2", missed > 0 && needsSize && "nudge")} role="group" aria-label="Variants">
                  {product.variants.map((v) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={variant === v}
                      onClick={() => setVariant(v)}
                      className={cn(
                        "min-h-11 min-w-14 rounded-full border px-4 text-xs font-semibold transition-all active:scale-95",
                        variant === v ? "border-[#0c0a09] bg-[#0c0a09] text-[#fafaf9] shadow-glow-gold" : "border-[#d6cec2] bg-white text-stone-700 hover:border-[#0c0a09]",
                      )}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Qty + Tracked Checkout CTA (records StoreOrder in dashboard before opening WhatsApp/UPI) */}
            <div className="mt-7 flex items-center gap-3">
              <div className="flex h-[52px] items-center rounded-full border border-[#d6cec2] bg-white">
                <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={quantity === 1} className="flex h-full w-11 items-center justify-center text-stone-600 disabled:opacity-30" aria-label="Decrease quantity"><Minus className="size-4" /></button>
                <span className="w-7 text-center text-sm font-bold tabular-nums">{quantity}</span>
                <button type="button" onClick={() => setQuantity((q) => Math.min(99, q + 1))} className="flex h-full w-11 items-center justify-center text-stone-600" aria-label="Increase quantity"><Plus className="size-4" /></button>
              </div>
              <button
                type="button"
                onClick={handleOrderNow}
                className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-[#0c0a09] px-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#fafaf9] transition-colors hover:bg-[#8a6f3f]"
              >
                <MessageCircle className="size-4" /> Order · {price(product.price * quantity)}
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddOnly}
              className="mt-3 flex h-[48px] w-full items-center justify-center gap-2 rounded-full border border-[#d6cec2] bg-white text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0c0a09] transition-colors hover:border-[#b49b67] hover:text-[#8a6f3f]"
            >
              <ShoppingBag className="size-4" /> Add to Bag &amp; Keep Browsing
            </button>

            <p className="mt-2.5 text-center text-[11px] text-stone-500">
              Creates a tracked Order # for {store.name}&apos;s dashboard, then opens WhatsApp
              {store.takesUpi ? " & exact UPI QR." : "."}{" "}
              <a href={askWaUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-[#8a6f3f] underline underline-offset-2 hover:text-[#0c0a09]">
                Just have a question?
              </a>
            </p>

            {/* 3 Trust Tiles */}
            <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
              {[
                { icon: RefreshCw, label: "Direct Exchange" },
                { icon: Truck, label: "Pickup / Delivery" },
                { icon: store.takesUpi ? QrCode : ShieldCheck, label: store.takesUpi ? "UPI · GPay Ready" : "0% Extra Fee" },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="flex flex-col items-center gap-1.5 rounded-2xl border border-border bg-white px-2 py-3.5">
                  <Icon className="size-4 text-[#8a6f3f]" />
                  <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-stone-600 sm:text-[10px]">{label}</span>
                </div>
              ))}
            </div>

            {/* 3-Step Horizontal Flow */}
            <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-border bg-white px-4 py-3.5 text-center">
              {[
                { icon: MessageCircle, label: "Order on WhatsApp" },
                { icon: Gift, label: "Packed fresh" },
                { icon: store.takesUpi ? QrCode : Truck, label: store.takesUpi ? "UPI QR / Delivery" : "Delivered to you" },
              ].map(({ icon: Icon, label }, idx) => (
                <div key={label} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex w-full items-center justify-center">
                    <Icon className="size-4 text-[#8a6f3f]" />
                  </div>
                  <span className="text-[9px] font-medium uppercase tracking-[0.12em] text-stone-500 sm:text-[10px]">
                    {idx + 1}. {label}
                  </span>
                </div>
              ))}
            </div>

            {/* Consistent Seller / Shopkeeper Card (identical structure across all shops) */}
            <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl border border-border bg-[#faf7f0] p-4">
              <div className="flex min-w-0 items-center gap-3">
                {store.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- shop logo
                  <img src={store.logoUrl} alt={store.name} className="size-11 shrink-0 rounded-xl border border-border bg-white object-cover" />
                ) : (
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#b49b67]/30 bg-white font-serif text-xl text-[#0c0a09]">
                    {store.name.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8a6f3f]">
                    Sold directly by{store.city ? ` · ${store.city}` : ""}
                  </p>
                  <p className="truncate font-serif text-lg leading-tight text-[#0c0a09]">{store.name}</p>
                  <p className="text-[11px] text-stone-500 tabular-nums">
                    {store.products.length} live {store.products.length === 1 ? "item" : "items"} · 0% platform markup
                  </p>
                </div>
              </div>
              <Link
                href={`/store/${store.slug}`}
                className="inline-flex h-9 shrink-0 items-center rounded-full border border-[#d6cec2] bg-white px-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0c0a09] transition-colors hover:border-[#b49b67] hover:text-[#8a6f3f]"
              >
                Visit Shop
              </Link>
            </div>
          </div>
        </section>

        {/* Good to know FAQ Accordions (zero JS bloat) */}
        <section className="mt-20">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-stone-400">Honest answers, no fine print</p>
          <h2 className="mt-1 font-serif text-3xl font-normal text-[#0c0a09] sm:text-4xl">Good to know</h2>
          <div className="mt-6 space-y-3">
            {faqs.map((f) => (
              <details key={f.q} className="group rounded-2xl border border-border bg-white px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-[#0c0a09]">
                  {f.q}
                  <span className="text-lg leading-none text-stone-400 transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed font-light text-stone-600">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Honest Reviews Section (zero fake reviews) */}
        <section className="mt-16">
          <h2 className="font-serif text-3xl font-normal text-[#0c0a09] sm:text-4xl">Reviews</h2>
          <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#d6cec2] bg-white px-6 py-12 text-center">
            <MessageCircle className="size-6 text-[#b49b67]" />
            <p className="mt-3 text-sm text-stone-600">No reviews yet — place an order and share your experience with {store.name}.</p>
            <a
              href={reviewWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-full border border-[#d6cec2] px-5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0c0a09] transition-colors hover:border-[#b49b67] hover:text-[#8a6f3f]"
            >
              Send feedback on WhatsApp
            </a>
          </div>
        </section>

        {/* You may also like */}
        {related.length > 0 && (
          <section className="mt-20">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-stone-400">More from {store.name}</p>
            <h2 className="mt-1 font-serif text-3xl font-normal text-[#0c0a09] sm:text-4xl">You may also like</h2>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
              {related.map((p) => (
                <Link
                  key={p.id}
                  href={`/store/${store.slug}/item/${p.id}`}
                  className="group card-lift flex flex-col overflow-hidden rounded-[1.4rem] border border-border bg-white p-2.5"
                >
                  <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-[#f3ede3]">
                    {p.images[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element -- merchant product photo
                      <img src={p.images[0]} alt={p.name} loading="lazy" className="img-zoom h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-stone-400"><Package className="size-8" /></div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col px-1.5 pt-3 pb-1">
                    <p className="line-clamp-1 font-serif text-base text-[#0c0a09] sm:text-lg">{p.name}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold tabular-nums text-stone-700">{price(p.price)}</span>
                      <span className="rounded-full bg-[#0c0a09] px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#fafaf9]">Order</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Dark Luxury Store Footer */}
      <footer className="bg-[#0c0a09] text-stone-300">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#b49b67]/60 to-transparent" aria-hidden />
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 text-sm sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="space-y-3 lg:col-span-2">
            <p className="font-serif text-3xl text-[#fafaf9]">{store.name}<span className="text-[#b49b67]">.</span></p>
            {store.description && <p className="max-w-sm text-xs leading-relaxed text-stone-400 sm:text-sm">{store.description}</p>}
            <div className="flex items-center gap-2.5 pt-2">
              <a href={`https://wa.me/${store.whatsappNumber}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="flex size-10 items-center justify-center rounded-full border border-stone-700 text-stone-300 hover:border-[#b49b67] hover:text-[#b49b67]">
                <MessageCircle className="size-4" />
              </a>
              {store.instagramUrl && (
                <a href={store.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="flex size-10 items-center justify-center rounded-full border border-stone-700 text-stone-300 hover:border-[#b49b67] hover:text-[#b49b67]">
                  <ExternalLink className="size-4" />
                </a>
              )}
              {store.mapsUrl && (
                <a href={store.mapsUrl} target="_blank" rel="noopener noreferrer" aria-label="Google Maps" className="flex size-10 items-center justify-center rounded-full border border-stone-700 text-stone-300 hover:border-[#b49b67] hover:text-[#b49b67]">
                  <MapPin className="size-4" />
                </a>
              )}
            </div>
          </div>
          <div>
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#b49b67]">Store</p>
            <ul className="space-y-2 text-xs text-stone-400 sm:text-sm">
              <li><Link href={`/store/${store.slug}`} className="hover:text-[#fafaf9]">All Items</Link></li>
              <li><button type="button" onClick={sharePage} className="inline-flex items-center gap-1.5 hover:text-[#fafaf9]"><Copy className="size-3.5" /> Share product</button></li>
            </ul>
          </div>
          <div>
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#b49b67]">Promise</p>
            <ul className="space-y-2 text-xs text-stone-400 sm:text-sm">
              <li>✦ Direct WhatsApp ordering</li>
              <li>✦ {store.takesUpi ? "Direct UPI QR (0% fee)" : "Pay on confirmation"}</li>
              <li>✦ Local independent shop</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-stone-800 px-4 py-5 text-center text-[11px] tracking-wider text-stone-500">
          © {new Date().getFullYear()} {store.name}{store.city ? ` · ${store.city}` : ""} ·{" "}
          <Link href={store.city ? `/bazaar?city=${encodeURIComponent(store.city)}` : "/bazaar"} className="text-[#d8c49a] hover:underline">
            DigiDukaan
          </Link>
        </div>
      </footer>

      {/* Sticky Mobile Bottom Order Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-border bg-[#fafaf9]/95 px-4 py-3 backdrop-blur-xl sm:hidden">
        {mainSrc && (
          // eslint-disable-next-line @next/next/no-img-element -- tiny product thumb
          <img src={mainSrc} alt="" className="size-11 shrink-0 rounded-xl border border-border object-cover" />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-[#0c0a09]">{product.name}</p>
          <p className="text-[11px] tabular-nums text-stone-500">{price(product.price * quantity)}</p>
        </div>
        <button
          type="button"
          onClick={handleOrderNow}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#0c0a09] px-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#fafaf9]"
        >
          <MessageCircle className="size-3.5" /> Order
        </button>
      </div>

      <Sheet open={slipOpen} onOpenChange={setSlipOpen}>
        <SheetContent side="bottom" style={boardVars(store.boardColor)} className="mx-auto gap-0 overflow-hidden rounded-t-xl data-[side=bottom]:h-[94dvh] sm:max-w-lg [&>[data-slot=sheet-close]]:top-7 [&>[data-slot=sheet-close]]:right-6 [&>[data-slot=sheet-close]]:size-10">
          <OrderSlip store={store} cart={cart} price={price} onClose={() => setSlipOpen(false)} onStale={() => router.refresh()} />
        </SheetContent>
      </Sheet>
    </div>
  );
}

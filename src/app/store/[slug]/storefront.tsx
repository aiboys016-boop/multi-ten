"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Copy,
  ExternalLink,
  Images,
  MapPin,
  MessageCircle,
  Minus,
  Package,
  Plus,
  QrCode,
  Search,
  Share2,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { LanguageSwitch } from "@/components/language-switch";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { descendantCategoryIds } from "@/lib/store/categories";
import { formatPrice } from "@/lib/store/format";
import type { PublicStore } from "@/lib/store/public";
import { boardVars } from "@/lib/store/theme";
import { cn } from "@/lib/utils";
import { OrderSlip } from "./order-slip";
import { ProductSheet, type StoreProduct } from "./product-sheet";
import { cartKey, savingOf, useCart } from "./use-cart";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function rearrange(update: () => void) {
  if (!document.startViewTransition || calm()) return update();
  document.startViewTransition(() => flushSync(update));
}

/**
 * Unified SHELF.-inspired luxury Atelier storefront for every shop on DigiDukaan
 * (hampers, jewellery, boutiques, clothing, shoes, electronics, kirana).
 */
export function Storefront({ store }: { store: PublicStore }) {
  const t = useTranslations("shop");
  const router = useRouter();
  const params = useSearchParams();
  const cart = useCart(store);
  const price = (amount: number) => formatPrice(amount, store.currency);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [category, setCategory] = useState<string | null>(null);
  const slipBar = useRef<HTMLButtonElement>(null);

  const slipOpen = params.get("order") === "1";
  const product = slipOpen ? undefined : store.products.find((p) => p.id === params.get("p"));
  const [shown, setShown] = useState<StoreProduct | undefined>(product);
  if (product && product !== shown) setShown(product);

  const open = (search: string) => window.history.pushState({ opened: true }, "", search);
  function close() {
    if (window.history.state?.opened) window.history.back();
    else window.history.replaceState(null, "", window.location.pathname);
  }

  const variantsLine = (v: string[]) => (v.length > 2 && /\d/.test(v[0]!) && /\d/.test(v.at(-1)!) ? t("range", { from: v[0]!, to: v.at(-1)! }) : v.join(", "));

  const catById = useMemo(() => new Map(store.categories.map((c) => [c.id, c])), [store.categories]);
  const populatedIds = useMemo(() => {
    const ids = new Set<string>();
    for (const p of store.products) {
      let curr = p.categoryId;
      const seen = new Set<string>();
      while (curr && !seen.has(curr)) {
        seen.add(curr);
        ids.add(curr);
        curr = catById.get(curr)?.parentId ?? null;
      }
    }
    return ids;
  }, [store.products, catById]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const allowed = category ? descendantCategoryIds(category, store.categories) : null;
    return store.products.filter(
      (p) => (!allowed || (p.categoryId !== null && allowed.has(p.categoryId))) && (!q || `${p.name} ${p.description ?? ""}`.toLowerCase().includes(q)),
    );
  }, [store.products, store.categories, category, query]);

  const rootCategories = useMemo(
    () => store.categories.filter((c) => (!c.parentId || !catById.has(c.parentId)) && populatedIds.has(c.id)),
    [store.categories, catById, populatedIds],
  );
  const activePath = useMemo(() => {
    const chain: PublicStore["categories"][number][] = [];
    let curr = category ? catById.get(category) : undefined;
    const seen = new Set<string>();
    while (curr && !seen.has(curr.id)) {
      seen.add(curr.id);
      chain.push(curr);
      curr = curr.parentId ? catById.get(curr.parentId) : undefined;
    }
    return chain.reverse();
  }, [category, catById]);
  const activeSubParent = useMemo(() => {
    const last = activePath.at(-1);
    if (!last) return null;
    if (store.categories.some((c) => c.parentId === last.id && populatedIds.has(c.id))) return last;
    return activePath.at(-2) ?? null;
  }, [activePath, store.categories, populatedIds]);
  const subCategories = useMemo(
    () => (activeSubParent ? store.categories.filter((c) => c.parentId === activeSubParent.id && populatedIds.has(c.id)) : []),
    [activeSubParent, store.categories, populatedIds],
  );

  const categorySections = useMemo(() => {
    const groups = rootCategories
      .map((root) => {
        const ids = descendantCategoryIds(root.id, store.categories);
        const items = store.products.filter((p) => p.categoryId !== null && ids.has(p.categoryId));
        return { id: root.id, name: root.name, items };
      })
      .filter((g) => g.items.length > 0);
    const categorized = new Set(groups.flatMap((g) => g.items.map((i) => i.id)));
    const uncategorized = store.products.filter((p) => !categorized.has(p.id));
    if (uncategorized.length > 0) groups.push({ id: "__other", name: "More Picks", items: uncategorized });
    return groups;
  }, [rootCategories, store.categories, store.products]);

  const showSectioned = !category && !query.trim() && categorySections.length >= 2;

  async function share(p?: StoreProduct) {
    const url = `${window.location.origin}/store/${store.slug}${p ? `/item/${p.id}` : ""}`;
    const text = p ? t("shareProductText", { name: p.name, price: price(p.price), shop: store.name }) : t("shareText", { shop: store.name });
    if (navigator.share) return void navigator.share({ title: p?.name ?? store.name, text, url }).catch(() => {});
    await navigator.clipboard.writeText(url).then(() => toast.success(t("linkCopied")), () => toast.error(t("linkFailed")));
  }

  async function copyShopLink() {
    await navigator.clipboard.writeText(`${window.location.origin}/store/${store.slug}`).then(() => toast.success(t("linkCopied")), () => toast.error(t("linkFailed")));
  }

  function add(p: StoreProduct, variant: string | null, quantity: number, from: Element | null) {
    cart.add(p, variant, quantity);
    toast.success(`Added ${p.name}`, {
      action: { label: "Checkout", onClick: () => open("?order=1") },
    });
    const src = p.images[0];
    const target = slipBar.current;
    if (!from || !src || !target || calm()) return;
    const a = from.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const ghost = Object.assign(document.createElement("img"), { src, alt: "" });
    Object.assign(ghost.style, {
      position: "fixed",
      zIndex: "60",
      left: `${a.left}px`,
      top: `${a.top}px`,
      width: `${a.width}px`,
      height: `${a.height}px`,
      objectFit: "cover",
      pointerEvents: "none",
      borderRadius: "16px",
      boxShadow: "0 16px 32px -12px rgba(12, 10, 9, 0.3)",
    });
    document.body.append(ghost);
    const x = b.left + b.width / 2 - (a.left + a.width / 2);
    const y = b.top + b.height / 2 - (a.top + a.height / 2);
    ghost
      .animate(
        [
          { transform: "translate(0, 0) scale(1)", opacity: 1 },
          { transform: `translate(${x * 0.55}px, ${y * 0.35 - 36}px) scale(0.45)`, opacity: 0.9, offset: 0.45 },
          { transform: `translate(${x}px, ${y}px) scale(${28 / a.width})`, opacity: 0.2 },
        ],
        { duration: 520, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      )
      .finished.finally(() => ghost.remove());
  }

  const renderProductCard = (p: StoreProduct, idx: number) => {
    const count = cart.items.filter((i) => i.productId === p.id).reduce((s, i) => s + i.quantity, 0);
    const saving = savingOf(p);
    const off = p.compareAtPrice && p.compareAtPrice > p.price ? Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100) : 0;
    return (
      <article
        key={p.id}
        className="group reveal card-lift flex flex-col overflow-hidden rounded-[1.4rem] border border-border bg-white p-2.5 sm:p-3"
        style={{ animationDelay: `${Math.min(idx, 7) * 40}ms` }}
      >
        <Link href={`/store/${store.slug}/item/${p.id}`} className="relative block aspect-[3/4] w-full overflow-hidden rounded-2xl bg-[#f3ede3]">
          {p.images[0] ? (
            // eslint-disable-next-line @next/next/no-img-element -- merchant photos from any host
            <img src={p.images[0]} alt={p.name} loading={idx < 4 ? "eager" : "lazy"} data-photo className="img-zoom h-full w-full object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center text-stone-400"><Package className="size-8" /></span>
          )}
          {off > 0 && (
            <span className="absolute start-3 top-3 rounded-full bg-[#0c0a09]/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#fafaf9] backdrop-blur-md">
              −{off}%
            </span>
          )}
          {p.images.length > 1 && (
            <span className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-[#0c0a09] backdrop-blur-md">
              <Images className="size-3" /> {p.images.length}
            </span>
          )}
        </Link>

        <div className="flex flex-1 flex-col px-1.5 pt-3.5 pb-1">
          <Link href={`/store/${store.slug}/item/${p.id}`} className="line-clamp-2 font-serif text-[15px] leading-snug text-[#0c0a09] transition-colors group-hover:text-[#8a6f3f] sm:text-lg">
            {p.name}
          </Link>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed font-light text-stone-500">
            {p.description || (p.variants.length ? variantsLine(p.variants) : "")}
          </p>
          {p.stock !== null && p.stock <= 5 && (
            <p className="mt-1 text-[11px] font-semibold text-[#8a6f3f]">Only {p.stock} left</p>
          )}

          <div className="mt-auto flex items-center justify-between gap-1.5 pt-3 sm:gap-2 sm:pt-3.5">
            <div className="flex items-baseline gap-1 tabular-nums sm:gap-1.5">
              <span className="font-serif text-base font-semibold text-[#0c0a09] sm:text-lg">{price(p.price)}</span>
              {saving > 0 && <s className="text-[11px] text-stone-400">{price(p.compareAtPrice!)}</s>}
            </div>
            {count > 0 && !p.variants.length ? (
              <div className="inline-flex h-8 items-center rounded-full bg-[#0c0a09] text-[#fafaf9] sm:h-9">
                <button type="button" onClick={() => cart.changeQty(cartKey(p.id, null), -1)} className="flex h-full w-7 items-center justify-center sm:w-8" aria-label={t("lessNamed", { name: p.name })}><Minus className="size-3.5" /></button>
                <span className="min-w-4 text-center text-xs font-bold tabular-nums sm:min-w-5">{count}</span>
                <button type="button" onClick={() => cart.changeQty(cartKey(p.id, null), 1)} className="flex h-full w-7 items-center justify-center sm:w-8" aria-label={t("moreNamed", { name: p.name })}><Plus className="size-3.5" /></button>
              </div>
            ) : p.variants.length ? (
              <Link
                href={`/store/${store.slug}/item/${p.id}`}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-[#0c0a09] px-2.5 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#fafaf9] transition-colors hover:bg-[#8a6f3f] sm:h-9 sm:gap-1.5 sm:px-3.5 sm:text-[10px] sm:tracking-[0.16em]"
              >
                <MessageCircle className="size-3" /> Order
              </Link>
            ) : (
              <button
                type="button"
                aria-label={t("addNamed", { name: p.name })}
                onClick={(e) => add(p, null, 1, e.currentTarget.closest("article")!.querySelector("[data-photo]"))}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-[#0c0a09] px-2.5 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#fafaf9] transition-colors hover:bg-[#8a6f3f] sm:h-9 sm:gap-1.5 sm:px-3.5 sm:text-[10px] sm:tracking-[0.16em]"
              >
                <MessageCircle className="size-3" /> {count ? `${count}+` : "Order"}
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-dvh bg-[#fafaf9] text-[#0c0a09]" style={boardVars(store.boardColor)}>
      {/* Announcement Marquee Strip */}
      <div className="flex h-8 items-center overflow-hidden bg-[#0c0a09] text-[#fafaf9]/90">
        <div className="animate-marquee flex whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.26em]">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0">
              {[
                store.takesUpi ? "Direct UPI QR Accepted" : "Direct WhatsApp Ordering",
                store.city ? `${store.city} · Official Online Store` : "Official Online Store",
                "Zero Extra Platform Fees",
                "Optional Gift Box & Custom Card",
              ].map((msg) => (
                <span key={msg} className="mx-8 inline-flex items-center gap-3">
                  <span className="size-1 rounded-full bg-[#b49b67]" aria-hidden />
                  {msg}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Glass Store Header */}
      <nav className="sticky top-0 z-30 border-b border-border bg-[#fafaf9]/85 backdrop-blur-xl" aria-label={t("shelves")}>
        <div className="mx-auto flex h-[70px] max-w-6xl items-center gap-3 px-4 sm:px-6">
          {searching ? (
            <div className="flex h-12 flex-1 items-center gap-2">
              <Search className="size-4 shrink-0 text-stone-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("searchPlaceholder")}
                aria-label={t("search")}
                className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none sm:text-base"
              />
              <button type="button" className="flex size-10 items-center justify-center" aria-label={t("closeSearch")} onClick={() => rearrange(() => { setQuery(""); setSearching(false); })}>
                <X className="size-4" />
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => rearrange(() => setCategory(null))}
                className="flex min-w-0 shrink-0 items-baseline gap-1 text-start"
              >
                {store.logoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- shop logo
                  <img src={store.logoUrl} alt="" className="me-1.5 size-8 self-center rounded-lg border border-border object-cover" />
                )}
                <span className="max-w-[42vw] truncate font-serif text-xl font-semibold tracking-tight text-[#0c0a09] sm:max-w-none sm:text-2xl">
                  {store.name}<span className="text-[#b49b67]">.</span>
                </span>
              </button>

              <div className="hidden min-w-0 flex-1 items-center justify-center gap-6 text-[11px] font-medium uppercase tracking-[0.2em] text-stone-500 md:flex">
                <button
                  type="button"
                  onClick={() => rearrange(() => setCategory(null))}
                  className={cn("relative py-1 whitespace-nowrap transition-colors hover:text-[#0c0a09]", !category && "font-semibold text-[#0c0a09]")}
                >
                  {t("all")}
                  {!category && <span className="absolute -bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-[#b49b67]" aria-hidden />}
                </button>
                {rootCategories.slice(0, 5).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => rearrange(() => setCategory(c.id))}
                    className={cn("relative py-1 whitespace-nowrap transition-colors hover:text-[#0c0a09]", activePath[0]?.id === c.id && "font-semibold text-[#0c0a09]")}
                  >
                    {c.name}
                    {activePath[0]?.id === c.id && <span className="absolute -bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-[#b49b67]" aria-hidden />}
                  </button>
                ))}
              </div>

              <div className="ms-auto flex shrink-0 items-center gap-1">
                <button type="button" className="flex size-9 items-center justify-center rounded-full text-stone-600 hover:bg-[#f3ede3] hover:text-[#0c0a09]" aria-label={t("search")} onClick={() => setSearching(true)}>
                  <Search className="size-4" />
                </button>
                <LanguageSwitch />
                <button type="button" className="hidden size-9 items-center justify-center rounded-full text-stone-600 hover:bg-[#f3ede3] hover:text-[#0c0a09] sm:flex" aria-label={t("share")} onClick={() => share()}>
                  <Share2 className="size-4" />
                </button>
                <button
                  ref={slipBar}
                  type="button"
                  onClick={() => open("?order=1")}
                  aria-label={t("openOrder", { items: t("items", { count: cart.count }), total: price(cart.total) })}
                  className={cn(
                    "relative ms-1 inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors",
                    cart.count > 0 ? "bg-[#0c0a09] text-[#fafaf9]" : "border border-border bg-white text-[#0c0a09] hover:border-[#b49b67]",
                  )}
                >
                  <ShoppingBag className="size-4" />
                  {cart.count > 0 && <span className="tabular-nums">{cart.count}</span>}
                </button>
              </div>
            </>
          )}
        </div>

        {/* Mobile Category Rail (clean fade mask, zero mid-word dead stop) */}
        {!searching && rootCategories.length > 0 && (
          <div className="relative border-t border-border/70 bg-[#fafaf9] md:hidden">
            <div className="flex items-center gap-4 overflow-x-auto px-4 py-2.5 pe-10 text-[11px] font-medium uppercase tracking-[0.18em] text-stone-500 [scrollbar-width:none]">
              <button type="button" onClick={() => rearrange(() => setCategory(null))} className={cn("shrink-0 whitespace-nowrap", !category && "font-bold text-[#0c0a09] underline decoration-[#b49b67] underline-offset-4")}>
                {t("all")}
              </button>
              {rootCategories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => rearrange(() => setCategory(c.id))}
                  className={cn("shrink-0 whitespace-nowrap", activePath[0]?.id === c.id && "font-bold text-[#0c0a09] underline decoration-[#b49b67] underline-offset-4")}
                >
                  {c.name}
                </button>
              ))}
            </div>
            <div className="pointer-events-none absolute inset-y-0 end-0 w-8 bg-gradient-to-l from-[#fafaf9] to-transparent" aria-hidden />
          </div>
        )}

        {/* Sub-categories */}
        {!searching && activeSubParent && subCategories.length > 0 && (
          <div className="border-t border-border/70 bg-[#faf7f0]">
            <div className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none] sm:px-6">
              {activePath.length >= 2 && activeSubParent.parentId && (
                <button type="button" onClick={() => rearrange(() => setCategory(activeSubParent.parentId))} className="shrink-0 px-2 py-1 text-[11px] font-medium text-stone-500 hover:text-[#0c0a09]">
                  ← {catById.get(activeSubParent.parentId)?.name}
                </button>
              )}
              <button
                type="button"
                aria-pressed={category === activeSubParent.id}
                onClick={() => rearrange(() => setCategory(activeSubParent.id))}
                className={cn("shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors", category === activeSubParent.id ? "border-[#0c0a09] bg-[#0c0a09] text-[#fafaf9]" : "border-border bg-white text-stone-700")}
              >
                All {activeSubParent.name}
              </button>
              {subCategories.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  aria-pressed={category === sc.id}
                  onClick={() => rearrange(() => setCategory(sc.id))}
                  className={cn("shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors", category === sc.id ? "border-[#0c0a09] bg-[#0c0a09] text-[#fafaf9]" : "border-border bg-white text-stone-700")}
                >
                  {sc.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </nav>

      {/* Compact Editorial Store Letterhead (products sit cleanly above the fold on laptop & mobile) */}
      <header className="relative overflow-hidden border-b border-border bg-[#faf7f0]">
        {store.coverUrl && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- store cover backdrop */}
            <img src={store.coverUrl} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#fafaf9]/94 via-[#faf7f0]/70 to-[#fafaf9]/35" aria-hidden />
          </>
        )}
        <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 py-5 text-center sm:flex-row sm:items-end sm:justify-between sm:gap-6 sm:px-6 sm:py-7 sm:text-start">
          <div className="flex min-w-0 flex-col items-center gap-3 sm:flex-row sm:items-center sm:gap-4">
            {store.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- shop logo emblem
              <img
                src={store.logoUrl}
                alt={`${store.name} logo`}
                className="size-16 shrink-0 rounded-full border border-[#b49b67]/50 bg-white object-cover shadow-sm sm:size-20"
              />
            )}
            <div className="min-w-0">
              <div className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-border bg-white/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8a6f3f] sm:justify-start">
                <span className="size-1.5 rounded-full bg-[#b49b67]" aria-hidden />
                <span>{store.businessType === "BOUTIQUE" ? "Boutique Atelier" : "Official Store"}</span>
                {store.city && <span>· {store.city}</span>}
                {store.takesUpi && <span>· UPI Ready</span>}
              </div>
              <h1 className="mt-2 font-serif text-3xl leading-[1.06] font-normal tracking-[-0.02em] text-[#0c0a09] sm:text-4xl">
                {store.name}
              </h1>
              {store.description && (
                <p className="mt-1 line-clamp-1 max-w-xl text-xs leading-relaxed font-normal text-stone-700 sm:text-sm">
                  {store.description}
                </p>
              )}
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-center gap-2 sm:justify-end">
            <a
              href="#catalog"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0c0a09] px-4 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#fafaf9] shadow-float transition-colors hover:bg-[#8a6f3f]"
            >
              <ShoppingBag className="size-3.5" /> Browse Collection
            </a>
            <a
              href={`https://wa.me/${store.whatsappNumber}?text=${encodeURIComponent(`Hi ${store.name}, I have a question before ordering.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#d6cec2] bg-white px-4 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0c0a09] transition-colors hover:border-[#b49b67] hover:text-[#8a6f3f]"
            >
              <MessageCircle className="size-3.5" /> Ask on WhatsApp
            </a>
          </div>
        </div>
      </header>

      <main id="catalog" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-5 sm:px-6 sm:py-6">
        {/* Slim Editorial Trust Line */}
        <p className="mb-5 flex items-center justify-center gap-1.5 border-b border-border/70 pb-3 text-center text-[11px] text-stone-500">
          <Sparkles className="size-3.5 shrink-0 text-[#b49b67]" />
          <span>
            {store.takesUpi
              ? "Direct WhatsApp & exact-amount UPI QR orders — 0% platform fee."
              : "Direct WhatsApp ordering — browse pieces, pick your option, and confirm directly with the shop."}
          </span>
        </p>

        {visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#d6cec2] bg-white px-6 py-20 text-center">
            <p className="font-serif text-2xl text-[#0c0a09]">{store.products.length ? t("noMatch") : t("empty")}</p>
            <p className="mt-2 text-sm text-stone-500">{store.products.length ? t("noMatchText") : t("emptyText")}</p>
            <a
              href={`https://wa.me/${store.whatsappNumber}${query.trim() ? `?text=${encodeURIComponent(t("askMessage", { query: query.trim() }))}` : ""}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-[#0c0a09] px-6 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#fafaf9]"
            >
              <MessageCircle className="size-4" /> {t("ask")}
            </a>
          </div>
        ) : showSectioned ? (
          <div className="space-y-12">
            {categorySections.map((sec) => (
              <section key={sec.id} id={`cat-${sec.id}`} className="scroll-mt-24">
                <div className="mb-5 flex items-end justify-between gap-4 border-b border-border/80 pb-2.5">
                  <h2 className="font-serif text-2xl font-normal tracking-tight text-[#0c0a09] sm:text-3xl">
                    {sec.name}
                  </h2>
                  <p className="shrink-0 text-[10px] font-medium uppercase tracking-[0.24em] text-stone-400 tabular-nums">
                    {sec.items.length} {sec.items.length === 1 ? "piece" : "pieces"} · {store.takesUpi ? "UPI & WhatsApp" : "WhatsApp"}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
                  {sec.items.map((p, idx) => renderProductCard(p, idx))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <section>
            <div className="mb-5 flex items-end justify-between gap-4 border-b border-border/80 pb-2.5">
              <h2 className="font-serif text-2xl font-normal tracking-tight text-[#0c0a09] sm:text-3xl">
                {query.trim() ? `“${query.trim()}”` : activePath.at(-1)?.name ?? "Collection"}
              </h2>
              <p className="shrink-0 text-[10px] font-medium uppercase tracking-[0.24em] text-stone-400 tabular-nums">
                {visible.length} {visible.length === 1 ? "piece" : "pieces"}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
              {visible.map((p, idx) => renderProductCard(p, idx))}
            </div>
          </section>
        )}
      </main>

      {/* Dark Luxury Store Footer (matches SHELF. Footer.astro) */}
      <footer className="relative mt-16 bg-[#0c0a09] text-stone-300">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#b49b67]/60 to-transparent" aria-hidden />
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 text-sm sm:grid-cols-2 sm:px-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <p className="font-serif text-3xl text-[#fafaf9]">{store.name}<span className="text-[#b49b67]">.</span></p>
            {store.description && (
              <p className="max-w-sm text-xs leading-relaxed font-light text-stone-400 sm:text-sm">
                {store.description}
              </p>
            )}
            <div className="flex items-center gap-2.5 pt-1">
              <a href={`https://wa.me/${store.whatsappNumber}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="flex size-10 items-center justify-center rounded-full border border-stone-700 text-stone-400 transition-colors hover:border-[#b49b67] hover:text-[#b49b67]">
                <MessageCircle className="size-4" />
              </a>
              {store.instagramUrl && (
                <a href={store.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="flex size-10 items-center justify-center rounded-full border border-stone-700 text-stone-400 transition-colors hover:border-[#b49b67] hover:text-[#b49b67]">
                  <ExternalLink className="size-4" />
                </a>
              )}
              {store.mapsUrl && (
                <a href={store.mapsUrl} target="_blank" rel="noopener noreferrer" aria-label="Google Maps" className="flex size-10 items-center justify-center rounded-full border border-stone-700 text-stone-400 transition-colors hover:border-[#b49b67] hover:text-[#b49b67]">
                  <MapPin className="size-4" />
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-2">
            <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#b49b67]">Shop</p>
            <ul className="space-y-2.5 text-stone-400">
              <li>
                <button type="button" onClick={() => { rearrange(() => setCategory(null)); window.scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" }); }} className="hover:text-[#fafaf9]">
                  All Pieces ({store.products.length})
                </button>
              </li>
              {rootCategories.slice(0, 5).map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => { rearrange(() => setCategory(c.id)); window.scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" }); }} className="hover:text-[#fafaf9]">
                    {c.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#b49b67]">Links</p>
            <ul className="space-y-2.5 text-stone-400">
              <li><button type="button" onClick={copyShopLink} className="inline-flex items-center gap-1.5 hover:text-[#fafaf9]"><Copy className="size-3.5" /> Copy link</button></li>
              <li><button type="button" onClick={() => share()} className="inline-flex items-center gap-1.5 hover:text-[#fafaf9]"><Share2 className="size-3.5" /> Share store</button></li>
              <li><Link href={store.city ? `/bazaar?city=${encodeURIComponent(store.city)}` : "/bazaar"} className="hover:text-[#fafaf9]">Local Bazaar</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#b49b67]">The Promise</p>
            <ul className="space-y-2.5 text-stone-400">
              <li className="flex gap-2.5"><span className="text-[#b49b67]">✦</span> Direct WhatsApp ordering</li>
              <li className="flex gap-2.5"><span className="text-[#b49b67]">✦</span> {store.takesUpi ? "Direct UPI QR (0% fee)" : "Confirm payment on chat"}</li>
              <li className="flex gap-2.5"><span className="text-[#b49b67]">✦</span> Local independent store</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-stone-800 px-4 py-6">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="me-1 text-[9px] font-semibold uppercase tracking-[0.24em] text-stone-500">Payments</span>
              {(store.takesUpi ? ["UPI", "GPay", "PhonePe", "Paytm", "COD"] : ["WhatsApp", "Cash / COD"]).map((m) => (
                <span key={m} className="rounded border border-stone-700 bg-white/[0.03] px-2.5 py-1 text-[10px] font-semibold tracking-wider text-stone-300">
                  {m}
                </span>
              ))}
            </div>
            <p className="text-[11px] tracking-wider text-stone-500">
              © {new Date().getFullYear()} {store.name}{store.city ? ` · ${store.city}` : ""} ·{" "}
              <Link href={store.city ? `/bazaar?city=${encodeURIComponent(store.city)}` : "/bazaar"} className="text-[#d8c49a] hover:underline">
                Powered by DigiDukaan
              </Link>
            </p>
          </div>
        </div>
      </footer>

      {/* Fallback Quick-View Sheet for legacy `?p=` links */}
      <Sheet open={!!product} onOpenChange={(o) => !o && close()}>
        <SheetContent side="bottom" style={boardVars(store.boardColor)} className="mx-auto max-h-[92dvh] gap-0 overflow-hidden rounded-t-2xl sm:mb-4 sm:max-w-4xl sm:rounded-2xl sm:border sm:border-border [&>[data-slot=sheet-close]]:size-10 [&>[data-slot=sheet-close]]:rounded-full [&>[data-slot=sheet-close]]:bg-white [&>[data-slot=sheet-close]]:shadow-sm">
          {shown && (
            <ProductSheet
              key={shown.id}
              product={shown}
              price={price}
              onShare={() => share(shown)}
              onAdd={(variant, quantity, photo) => {
                add(shown, variant, quantity, photo);
                close();
              }}
            />
          )}
        </SheetContent>
      </Sheet>

      <Sheet open={slipOpen} onOpenChange={(o) => !o && close()}>
        <SheetContent side="bottom" style={boardVars(store.boardColor)} className="mx-auto gap-0 overflow-hidden rounded-t-xl data-[side=bottom]:h-[94dvh] sm:max-w-lg [&>[data-slot=sheet-close]]:top-7 [&>[data-slot=sheet-close]]:right-6 [&>[data-slot=sheet-close]]:size-10">
          <OrderSlip store={store} cart={cart} price={price} onClose={close} onStale={() => router.refresh()} />
        </SheetContent>
      </Sheet>

      {/* Subtle Floating WhatsApp Button (desktop only so it never overlaps mobile 2-col product cards) */}
      <a
        href={`https://wa.me/${store.whatsappNumber}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`WhatsApp ${store.name}`}
        className="fixed end-5 bottom-5 z-20 hidden size-12 items-center justify-center rounded-full bg-[#0c0a09] text-[#fafaf9] shadow-lg ring-1 ring-[#b49b67]/40 transition-transform hover:scale-105 hover:bg-[#8a6f3f] sm:flex"
      >
        <MessageCircle className="size-5" />
      </a>
    </div>
  );
}

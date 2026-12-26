"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { ExternalLink, MapPin, MessageCircle, Minus, Package, Plus, Search, Share2, ShoppingBag, X } from "lucide-react";
import { toast } from "sonner";
import { LanguageSwitch } from "@/components/language-switch";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { formatPrice } from "@/lib/store/format";
import { descendantCategoryIds } from "@/lib/store/categories";
import type { PublicStore } from "@/lib/store/public";
import { boardVars } from "@/lib/store/theme";
import { cn } from "@/lib/utils";
import { OrderSlip } from "./order-slip";
import { ProductSheet, type StoreProduct } from "./product-sheet";
import { cartKey, savingOf, useCart } from "./use-cart";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Lets the shelf rearrange itself instead of jumping, where the browser can */
function rearrange(update: () => void) {
  if (!document.startViewTransition || calm()) return update();
  document.startViewTransition(() => flushSync(update));
}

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

  // What is open lives in the address, so the phone's back button closes it and a product can be shared
  const slipOpen = params.get("order") === "1";
  const product = slipOpen ? undefined : store.products.find((p) => p.id === params.get("p"));
  const [shown, setShown] = useState<StoreProduct | undefined>(product);
  // Stays while the sheet slides away
  if (product && product !== shown) setShown(product);

  const open = (search: string) => window.history.pushState({ opened: true }, "", search);
  function close() {
    if (window.history.state?.opened) window.history.back();
    else window.history.replaceState(null, "", window.location.pathname);
  }

  /** "UK 7 to UK 10" for sizes in numbers, a plain list for the rest */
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

  // Only shelves that have something on them (directly or inside a sub-category)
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
    const hasKids = store.categories.some((c) => c.parentId === last.id && populatedIds.has(c.id));
    if (hasKids) return last;
    const prev = activePath.at(-2);
    return prev ?? null;
  }, [activePath, store.categories, populatedIds]);
  const subCategories = useMemo(
    () => (activeSubParent ? store.categories.filter((c) => c.parentId === activeSubParent.id && populatedIds.has(c.id)) : []),
    [activeSubParent, store.categories, populatedIds],
  );

  async function share(p?: StoreProduct) {
    const url = `${window.location.origin}/store/${store.slug}${p ? `?p=${p.id}` : ""}`;
    const text = p ? t("shareProductText", { name: p.name, price: price(p.price), shop: store.name }) : t("shareText", { shop: store.name });
    if (navigator.share) return void navigator.share({ title: p?.name ?? store.name, text, url }).catch(() => {});
    await navigator.clipboard.writeText(url).then(() => toast.success(t("linkCopied")), () => toast.error(t("linkFailed")));
  }

  function add(p: StoreProduct, variant: string | null, quantity: number, from: Element | null) {
    cart.add(p, variant, quantity);
    // The product photo arcs smoothly into the top-right Shopping Bag button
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
      borderRadius: "14px",
      boxShadow: "0 16px 32px -12px rgba(15, 23, 42, 0.35)",
    });
    document.body.append(ghost);
    const x = b.left + b.width / 2 - (a.left + a.width / 2);
    const y = b.top + b.height / 2 - (a.top + a.height / 2);
    ghost
      .animate(
        [
          { transform: "translate(0, 0) scale(1) rotate(0deg)", opacity: 1 },
          { transform: `translate(${x * 0.55}px, ${y * 0.35 - 40}px) scale(0.45) rotate(8deg)`, opacity: 0.92, offset: 0.45 },
          { transform: `translate(${x}px, ${y}px) scale(${28 / a.width}) rotate(-10deg)`, opacity: 0.25 },
        ],
        { duration: 540, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      )
      .finished.finally(() => {
        ghost.remove();
        target.animate(
          [{ transform: "scale(1)" }, { transform: "scale(1.22) rotate(-6deg)" }, { transform: "scale(0.95) rotate(3deg)" }, { transform: "scale(1)" }],
          { duration: 360, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
        );
      });
  }

  const tab = (active: boolean) =>
    cn("h-11 shrink-0 border-b-[3px] px-1 text-base font-semibold transition-colors", active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground");

  return (
    <div className="min-h-dvh bg-[#f8fafc] pb-12" style={boardVars(store.boardColor)}>
      {/* Bold, Refined Full-Width Store Banner (uses the shop's chosen boardColor cleanly — no cartoon shadow or shutter) */}
      <header
        className="relative overflow-hidden text-white"
        style={{ background: "linear-gradient(135deg, var(--board) 0%, color-mix(in srgb, var(--board) 82%, #0f172a) 100%)" }}
      >
        {store.coverUrl && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- custom store banner background */}
            <img src={store.coverUrl} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0f172a]/85 via-[#0f172a]/60 to-[#0f172a]/35" aria-hidden />
          </>
        )}
        <div
          className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-white/10 blur-3xl"
          aria-hidden
        />
        <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-11">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex min-w-0 items-start gap-4 sm:items-center">
              {store.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- the shop's own logo, any host
                <img src={store.logoUrl} alt={store.name} className="size-16 shrink-0 rounded-2xl border-2 border-white/25 bg-white object-cover shadow-md sm:size-20" />
              ) : (
                <div
                  className="flex size-16 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 text-2xl font-extrabold text-white backdrop-blur-sm sm:size-20 sm:text-3xl"
                  aria-hidden
                >
                  {store.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-white/18 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
                    {store.businessType === "BOUTIQUE" ? "Boutique" : "Shop"}
                  </span>
                  {store.takesUpi && (
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#0f172a]">
                      UPI Ready
                    </span>
                  )}
                  {store.city && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/20 px-2.5 py-0.5 text-[11px] font-semibold text-white/95 backdrop-blur-sm">
                      <MapPin className="size-3" /> {store.city}
                    </span>
                  )}
                </div>
                <h1 className="mt-2 text-3xl leading-[1.08] font-extrabold tracking-[-0.03em] text-white sm:text-4xl lg:text-5xl">
                  {store.name}
                </h1>
                {store.description && (
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
                    {store.description}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {store.mapsUrl && (
                <a
                  href={store.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/25 bg-white/12 px-3.5 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/22"
                >
                  <MapPin className="size-3.5" /> Maps
                </a>
              )}
              {store.instagramUrl && (
                <a
                  href={store.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/25 bg-white/12 px-3.5 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/22"
                >
                  <ExternalLink className="size-3.5" /> Instagram
                </a>
              )}
              <a
                href={`https://wa.me/${store.whatsappNumber}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#0c7a43] px-4 text-xs font-bold text-white shadow-sm transition-opacity hover:opacity-95"
              >
                <MessageCircle className="size-4" /> WhatsApp
              </a>
            </div>
          </div>
        </div>
        {/* Signature creative shutter strip under the refined banner */}
        <div className="shutter h-2.5" aria-hidden />
        <div className="shutter-foot" aria-hidden />
      </header>

      <div className="relative overflow-clip">
        <div className="pointer-events-none absolute inset-x-0 top-0 z-30 h-dvh shutter-up" aria-hidden>
          <div className="shutter h-[calc(100%-16px)]" />
          <div className="shutter-foot" />
        </div>
        <nav className="sticky top-0 z-20 border-b border-border bg-white/95 backdrop-blur-md" aria-label={t("shelves")}>
          <div className="mx-auto flex max-w-6xl items-center gap-1 px-4 sm:px-6">
            {searching ? (
              <div className="flex h-12 flex-1 items-center gap-2">
                <Search className="size-5 shrink-0 text-muted-foreground" />
                <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchPlaceholder")} aria-label={t("search")} className="h-full min-w-0 flex-1 bg-transparent text-base outline-none" />
                <button type="button" className="flex size-10 items-center justify-center" aria-label={t("closeSearch")} onClick={() => rearrange(() => { setQuery(""); setSearching(false); })}><X className="size-5" /></button>
              </div>
            ) : (
              <>
                <div className="flex h-12 min-w-0 flex-1 items-end gap-5 overflow-x-auto [scrollbar-width:none]">
                  <button type="button" aria-pressed={!category} className={tab(!category)} onClick={() => rearrange(() => setCategory(null))}>{t("all")}</button>
                  {rootCategories.map((c) => (
                    <button key={c.id} type="button" aria-pressed={activePath[0]?.id === c.id} className={tab(activePath[0]?.id === c.id)} onClick={() => rearrange(() => setCategory(c.id))}>{c.name}</button>
                  ))}
                </div>
                <button type="button" className="flex size-10 shrink-0 items-center justify-center rounded-lg transition-transform hover:bg-muted active:scale-95" aria-label={t("search")} onClick={() => setSearching(true)}><Search className="size-4" /></button>
                <LanguageSwitch />
                <button type="button" className="flex size-10 shrink-0 items-center justify-center rounded-lg transition-transform hover:bg-muted active:scale-95" aria-label={t("share")} onClick={() => share()}><Share2 className="size-4" /></button>
                <button
                  ref={slipBar}
                  type="button"
                  onClick={() => open("?order=1")}
                  aria-label={t("openOrder", { items: t("items", { count: cart.count }), total: price(cart.total) })}
                  className={cn(
                    "relative ms-1 inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-all active:scale-95",
                    cart.count > 0 ? "bg-primary text-primary-foreground shadow-sm" : "border border-border bg-white text-foreground hover:border-foreground/40",
                  )}
                >
                  <ShoppingBag className="size-4" />
                  <span className="hidden sm:inline">{store.businessType === "BOUTIQUE" ? "Slot" : "Bag"}</span>
                  {cart.count > 0 && (
                    <span key={cart.count} className="slip-bump inline-flex min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-[11px] leading-5 font-extrabold text-primary tabular-nums">
                      {cart.count}
                    </span>
                  )}
                </button>
              </>
            )}
          </div>
          {!searching && activeSubParent && subCategories.length > 0 && (
            <div className="border-t border-border/70 bg-[#f8fafc]/90">
              <div className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none] sm:px-6">
                {activePath.length >= 2 && activeSubParent.parentId && (
                  <button
                    type="button"
                    onClick={() => rearrange(() => setCategory(activeSubParent.parentId))}
                    className="shrink-0 rounded-full px-2 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
                  >
                    ← {catById.get(activeSubParent.parentId)?.name}
                  </button>
                )}
                <button
                  type="button"
                  aria-pressed={category === activeSubParent.id}
                  onClick={() => rearrange(() => setCategory(activeSubParent.id))}
                  className={cn(
                    "shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                    category === activeSubParent.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-white text-foreground hover:border-primary/50",
                  )}
                >
                  All {activeSubParent.name}
                </button>
                {subCategories.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    aria-pressed={category === sc.id}
                    onClick={() => rearrange(() => setCategory(sc.id))}
                    className={cn(
                      "shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                      category === sc.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-white text-foreground hover:border-primary/50",
                    )}
                  >
                    {sc.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </nav>

        <main className="mx-auto max-w-6xl px-3 pt-4 sm:px-6 sm:pt-6">
          {visible.length === 0 ? (
            <div className="rounded-2xl border border-border bg-white px-6 py-20 text-center">
              <p className="text-xl font-bold">{store.products.length ? t("noMatch") : t("empty")}</p>
              <p className="mt-1 text-base text-muted-foreground">{store.products.length ? t("noMatchText") : t("emptyText")}</p>
              <a href={`https://wa.me/${store.whatsappNumber}${query.trim() ? `?text=${encodeURIComponent(t("askMessage", { query: query.trim() }))}` : ""}`} target="_blank" rel="noreferrer" className="mt-5 inline-flex h-11 items-center gap-2 rounded-lg bg-[#0c7a43] px-5 text-sm font-bold text-white"><MessageCircle className="size-4" /> {t("ask")}</a>
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
              {visible.map((p, idx) => {
                const count = cart.items.filter((i) => i.productId === p.id).reduce((s, i) => s + i.quantity, 0);
                const saving = savingOf(p);
                const off = p.compareAtPrice && p.compareAtPrice > p.price ? Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100) : 0;
                return (
                  <li
                    key={p.id}
                    className="group reveal card-lift flex flex-col overflow-hidden rounded-2xl border border-border bg-white"
                    style={{ viewTransitionName: `p-${p.id}`, animationDelay: `${Math.min(idx, 7) * 45}ms` }}
                  >
                    <button type="button" onClick={() => open(`?p=${p.id}`)} className="flex flex-1 flex-col text-start focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring">
                      <span className="relative block aspect-[4/5] w-full overflow-hidden bg-muted">
                        {p.images[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element -- photos come from any host the shop uses
                          <img src={p.images[0]} alt="" loading={idx < 4 ? "eager" : "lazy"} data-photo className="img-zoom h-full w-full object-cover group-active:scale-[0.98]" />
                        ) : (
                          <span className="flex h-full items-center justify-center text-muted-foreground"><Package className="size-8" /></span>
                        )}
                        {off > 0 && (
                          <span className="tag-pop absolute start-2.5 top-2.5 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold text-primary-foreground shadow-sm">
                            −{off}%
                          </span>
                        )}
                        <span className="tag-pop absolute start-2.5 bottom-2.5 drop-shadow-md">
                          <span className="price-tag flex items-baseline gap-1.5 text-foreground tabular-nums">
                            <span className="narrow text-lg leading-6 font-extrabold sm:text-xl sm:leading-7">{price(p.price)}</span>
                            {saving > 0 && <s className="narrow text-xs text-muted-foreground sm:text-sm">{price(p.compareAtPrice!)}</s>}
                          </span>
                        </span>
                      </span>
                      <span className="block px-3 pt-3">
                        <span className="line-clamp-2 text-sm leading-snug font-semibold sm:text-base">{p.name}</span>
                        <span className="block truncate text-xs text-muted-foreground sm:text-sm">
                          {p.variants.length ? variantsLine(p.variants) : p.description}
                        </span>
                        {p.stock !== null && p.stock <= 5 && (
                          <span className="mt-0.5 block text-xs font-semibold text-destructive sm:text-sm">{t("stockLeft", { count: p.stock })}</span>
                        )}
                      </span>
                    </button>
                    <div className="p-3">
                      {count > 0 && !p.variants.length ? (
                        <div className="flex h-11 items-center justify-between rounded-md bg-primary text-primary-foreground">
                          <button type="button" onClick={() => cart.changeQty(cartKey(p.id, null), -1)} className="flex h-full w-12 items-center justify-center" aria-label={t("lessNamed", { name: p.name })}><Minus className="size-4" /></button>
                          <span className="text-lg font-bold tabular-nums" aria-live="polite">{count}</span>
                          <button type="button" onClick={() => cart.changeQty(cartKey(p.id, null), 1)} className="flex h-full w-12 items-center justify-center" aria-label={t("moreNamed", { name: p.name })}><Plus className="size-4" /></button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          aria-label={t("addNamed", { name: p.name })}
                          onClick={(e) => (p.variants.length ? open(`?p=${p.id}`) : add(p, null, 1, e.currentTarget.closest("li")!.querySelector("[data-photo]")))}
                          className={cn("h-11 w-full rounded-xl border border-primary text-sm font-bold transition-all duration-200 active:scale-[0.96]", count ? "bg-primary text-primary-foreground shadow-sm" : "bg-white text-primary hover:bg-primary hover:text-primary-foreground")}
                        >
                          {count ? t("addedMore", { count }) : store.businessType === "BOUTIQUE" ? "Book" : t("add")}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </main>
      </div>

      <footer className="space-y-3 border-t border-border/70 px-4 py-6 text-center text-xs text-muted-foreground">
        {(store.mapsUrl || store.instagramUrl) && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {store.mapsUrl && (
              <a
                href={store.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-white px-3.5 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <MapPin className="size-3.5 text-primary" /> Google Maps
              </a>
            )}
            {store.instagramUrl && (
              <a
                href={store.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-white px-3.5 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <ExternalLink className="size-3.5 text-primary" /> Instagram
              </a>
            )}
          </div>
        )}
        <Link
          href={store.city ? `/bazaar?city=${encodeURIComponent(store.city)}` : "/bazaar"}
          className="inline-block font-medium transition-colors hover:text-foreground hover:underline"
        >
          ← Browse {store.city ? `${store.city} ` : "more local "}shops on DigiDukaan
        </Link>
      </footer>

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
    </div>
  );
}

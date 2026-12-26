"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { MessageCircle, Minus, Package, Plus, Search, Share2, X } from "lucide-react";
import { toast } from "sonner";
import { LanguageSwitch } from "@/components/language-switch";
import { Signboard } from "@/components/store/signboard";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { formatPrice } from "@/lib/store/format";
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

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return store.products.filter((p) => (!category || p.categoryId === category) && (!q || `${p.name} ${p.description ?? ""}`.toLowerCase().includes(q)));
  }, [store.products, category, query]);
  // Only shelves that have something on them
  const categories = useMemo(() => store.categories.filter((c) => store.products.some((p) => p.categoryId === c.id)), [store]);

  async function share(p?: StoreProduct) {
    const url = `${window.location.origin}/store/${store.slug}${p ? `?p=${p.id}` : ""}`;
    const text = p ? t("shareProductText", { name: p.name, price: price(p.price), shop: store.name }) : t("shareText", { shop: store.name });
    if (navigator.share) return void navigator.share({ title: p?.name ?? store.name, text, url }).catch(() => {});
    await navigator.clipboard.writeText(url).then(() => toast.success(t("linkCopied")), () => toast.error(t("linkFailed")));
  }

  function add(p: StoreProduct, variant: string | null, quantity: number, from: Element | null) {
    cart.add(p, variant, quantity);
    // The photo drops onto the slip at the bottom
    const src = p.images[0];
    if (!from || !src || calm()) return;
    const a = from.getBoundingClientRect();
    const ghost = Object.assign(document.createElement("img"), { src, alt: "" });
    Object.assign(ghost.style, { position: "fixed", zIndex: "60", left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, objectFit: "cover", pointerEvents: "none", borderRadius: "6px" });
    document.body.append(ghost);
    const x = window.innerWidth / 2 - (a.left + a.width / 2);
    const y = window.innerHeight - 40 - (a.top + a.height / 2);
    ghost
      .animate([{ transform: "none", opacity: 1 }, { transform: `translate(${x}px, ${y}px) scale(${44 / a.width}) rotate(-8deg)`, opacity: 0.6 }], { duration: 480, easing: "cubic-bezier(0.5, -0.1, 0.7, 1)" })
      .finished.finally(() => {
        ghost.remove();
        slipBar.current?.animate([{ transform: "none" }, { transform: "translateY(-8px)" }, { transform: "none" }], { duration: 300, easing: "ease-out" });
      });
  }

  const tab = (active: boolean) =>
    cn("h-11 shrink-0 border-b-[3px] px-1 text-base font-semibold transition-colors", active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground");

  return (
    <div className="min-h-dvh bg-background pb-32" style={boardVars(store.boardColor)}>
      <header>
        <Signboard name={store.name} color={store.boardColor} as="h1" className="sm:px-10">
          <div className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 pb-1">
            {store.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- the shop's own logo, any host
              <img src={store.logoUrl} alt="" className="size-9 rounded-full bg-white object-cover" />
            )}
            {store.description && <p className="text-lg leading-snug font-medium text-balance">{store.description}</p>}
          </div>
        </Signboard>
        {/* The shutter, rolled up under the board */}
        <div className="shutter h-4" aria-hidden />
        <div className="shutter-foot" aria-hidden />
      </header>

      <div className="relative overflow-clip">
        <div className="absolute inset-x-0 top-0 z-30 h-dvh shutter-up" aria-hidden>
          <div className="shutter h-[calc(100%-16px)]" />
          <div className="shutter-foot" />
        </div>

        <nav className="sticky top-0 z-20 border-b bg-background" aria-label={t("shelves")}>
          <div className="mx-auto flex max-w-6xl items-center gap-1 px-4">
            {searching ? (
              <div className="flex h-12 flex-1 items-center gap-2">
                <Search className="size-5 shrink-0 text-muted-foreground" />
                <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchPlaceholder")} aria-label={t("search")} className="h-full min-w-0 flex-1 bg-transparent text-lg outline-none" />
                <button type="button" className="flex size-11 items-center justify-center" aria-label={t("closeSearch")} onClick={() => rearrange(() => { setQuery(""); setSearching(false); })}><X className="size-5" /></button>
              </div>
            ) : (
              <>
                <div className="flex h-12 min-w-0 flex-1 items-end gap-5 overflow-x-auto [scrollbar-width:none]">
                  <button type="button" aria-pressed={!category} className={tab(!category)} onClick={() => rearrange(() => setCategory(null))}>{t("all")}</button>
                  {categories.map((c) => (
                    <button key={c.id} type="button" aria-pressed={category === c.id} className={tab(category === c.id)} onClick={() => rearrange(() => setCategory(c.id))}>{c.name}</button>
                  ))}
                </div>
                <button type="button" className="flex size-11 shrink-0 items-center justify-center" aria-label={t("search")} onClick={() => setSearching(true)}><Search className="size-5" /></button>
                <LanguageSwitch />
                <button type="button" className="flex size-11 shrink-0 items-center justify-center" aria-label={t("share")} onClick={() => share()}><Share2 className="size-5" /></button>
                <a href={`https://wa.me/${store.whatsappNumber}`} target="_blank" rel="noreferrer" className="-me-2 flex size-11 shrink-0 items-center justify-center text-[#0c7a43]" aria-label={t("chat", { shop: store.name })}><MessageCircle className="size-6" /></a>
              </>
            )}
          </div>
        </nav>

        <main className="mx-auto max-w-6xl sm:px-4 sm:pt-4">
          {visible.length === 0 ? (
            <div className="px-6 py-20 text-center">
              <p className="text-xl font-bold">{store.products.length ? t("noMatch") : t("empty")}</p>
              <p className="mt-1 text-base text-muted-foreground">{store.products.length ? t("noMatchText") : t("emptyText")}</p>
              <a href={`https://wa.me/${store.whatsappNumber}${query.trim() ? `?text=${encodeURIComponent(t("askMessage", { query: query.trim() }))}` : ""}`} target="_blank" rel="noreferrer" className="mt-5 inline-flex h-12 items-center gap-2 rounded-md bg-[#0c7a43] px-5 text-base font-bold text-white"><MessageCircle className="size-5" /> {t("ask")}</a>
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-px bg-border sm:grid-cols-3 sm:gap-x-4 sm:gap-y-8 sm:bg-transparent lg:grid-cols-4">
              {visible.map((p) => {
                const count = cart.items.filter((i) => i.productId === p.id).reduce((s, i) => s + i.quantity, 0);
                const saving = savingOf(p);
                return (
                  <li key={p.id} className="flex flex-col bg-background" style={{ viewTransitionName: `p-${p.id}` }}>
                    <button type="button" onClick={() => open(`?p=${p.id}`)} className="group flex flex-1 flex-col text-start focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring">
                      <span className="relative block aspect-[4/5] w-full overflow-hidden bg-muted">
                        {p.images[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element -- photos come from any host the shop uses
                          <img src={p.images[0]} alt="" loading="lazy" data-photo className="h-full w-full object-cover transition-transform duration-150 group-active:scale-[0.98]" />
                        ) : (
                          <span className="flex h-full items-center justify-center text-muted-foreground"><Package className="size-8" /></span>
                        )}
                        <span className="absolute start-2 bottom-2 drop-shadow-md">
                          <span className="price-tag flex items-baseline gap-1.5 text-foreground tabular-nums">
                            <span className="narrow text-xl leading-7 font-extrabold">{price(p.price)}</span>
                            {saving > 0 && <s className="narrow text-sm text-muted-foreground">{price(p.compareAtPrice!)}</s>}
                          </span>
                        </span>
                      </span>
                      <span className="block px-3 pt-3 sm:px-0">
                        <span className="line-clamp-2 text-base leading-snug font-semibold">{p.name}</span>
                        <span className="block truncate text-sm text-muted-foreground">
                          {p.variants.length ? variantsLine(p.variants) : p.description}
                        </span>
                        {p.stock !== null && p.stock <= 5 && (
                          <span className="mt-0.5 block text-sm font-semibold text-destructive">{t("stockLeft", { count: p.stock })}</span>
                        )}
                      </span>
                    </button>
                    <div className="p-3 sm:px-0">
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
                          className={cn("h-11 w-full rounded-md border-2 border-primary text-base font-bold transition-[background-color,color,transform] active:scale-[0.97]", count ? "bg-primary text-primary-foreground" : "text-primary hover:bg-primary hover:text-primary-foreground")}
                        >
                          {count ? t("addedMore", { count }) : t("add")}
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

      <footer className="border-t border-border/70 px-4 py-6 text-center text-xs text-muted-foreground">
        <Link
          href={store.city ? `/bazaar?city=${encodeURIComponent(store.city)}` : "/bazaar"}
          className="font-medium transition-colors hover:text-foreground hover:underline"
        >
          ← Browse {store.city ? `${store.city} ` : "more local "}shops on DigiDukaan
        </Link>
      </footer>

      {cart.count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30">
          <button ref={slipBar} type="button" onClick={() => open("?order=1")} className="slip-shadow slip-in mx-auto block w-full max-w-lg bg-white text-start" aria-label={t("openOrder", { items: t("items", { count: cart.count }), total: price(cart.total) })}>
            <span className="slip-torn-top block -translate-y-[6px]" />
            <span className="flex items-center gap-3 px-4 pt-1 pb-[max(0.9rem,env(safe-area-inset-bottom))]">
              <span className="flex -space-x-4">
                {cart.items.slice(-3).map((i) => (
                  <span key={i.key} className="slip-in size-11 overflow-hidden rounded-md border-2 border-white bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element -- photos come from any host the shop uses */}
                    {i.image && <img src={i.image} alt="" className="h-full w-full object-cover" />}
                  </span>
                ))}
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block text-sm text-muted-foreground">{t("items", { count: cart.count })}</span>
                <span key={cart.total} className="slip-bump narrow inline-block text-2xl font-extrabold tabular-nums">{price(cart.total)}</span>
              </span>
              <span className="rounded-md bg-primary px-4 py-3 text-base font-bold text-primary-foreground">{t("seeOrder")}</span>
            </span>
          </button>
        </div>
      )}

      <Sheet open={!!product} onOpenChange={(o) => !o && close()}>
        <SheetContent side="bottom" style={boardVars(store.boardColor)} className="mx-auto max-h-[94dvh] gap-0 overflow-hidden rounded-t-xl sm:max-w-3xl [&>[data-slot=sheet-close]]:size-10 [&>[data-slot=sheet-close]]:rounded-full [&>[data-slot=sheet-close]]:bg-background">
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

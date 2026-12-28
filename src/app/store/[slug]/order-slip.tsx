"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Gift, MessageCircle, Minus, Plus, Smartphone } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import type { PublicStore } from "@/lib/store/public";
import { payPath } from "@/lib/store/upi";
import { cn } from "@/lib/utils";
import type { Cart, CartItem } from "./use-cart";

interface Placed {
  orderId: string;
  orderNumber: number;
  totalAmount: number;
  whatsappUrl: string;
  items: CartItem[];
}

const ATELIER_CTA = "rounded-full bg-[#0c0a09] text-[#fafaf9] shadow-float transition-all duration-200 hover:bg-[#8a6f3f] active:scale-[0.98]";
const TURNSTILE_SITE_KEY = (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "").trim();

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      action: string;
      theme?: "light" | "dark" | "auto";
      callback: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: () => void;
    },
  ) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

/** The order as a paper slip: what is on it, who it is for, and the stamp once it is placed */
export function OrderSlip({ store, cart, price, onClose, onStale }: { store: PublicStore; cart: Cart; price: (n: number) => string; onClose: () => void; onStale: () => void }) {
  const t = useTranslations("shop");
  const locale = useLocale();
  const { buyer, setBuyer } = cart;
  const [consent, setConsent] = useState(false);
  const [giftWrap, setGiftWrap] = useState(false);
  const [giftMessage, setGiftMessage] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [placing, setPlacing] = useState(false);
  const turnstileRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetId = useRef<string | null>(null);
  const unitGiftFee = store.giftWrapEnabled ? store.giftWrapFee : 0;
  // What the buyer has to know before ordering again: an error, or what changed on the slip
  const [notice, setNotice] = useState<string[]>([]);
  const [placed, setPlaced] = useState<Placed | null>(null);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || placed || cart.items.length === 0) return;
    let cancelled = false;
    const mount = () => {
      if (cancelled || !turnstileRef.current || !window.turnstile || turnstileWidgetId.current) return;
      turnstileWidgetId.current = window.turnstile.render(turnstileRef.current, {
        sitekey: TURNSTILE_SITE_KEY,
        action: "store_order",
        theme: "light",
        callback: (token) => setTurnstileToken(token),
        "expired-callback": () => setTurnstileToken(""),
        "error-callback": () => setTurnstileToken(""),
      });
    };
    if (window.turnstile) {
      mount();
    } else {
      const existing = document.querySelector<HTMLScriptElement>('script[data-cf-turnstile="1"]');
      const script = existing ?? Object.assign(document.createElement("script"), {
        src: "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit",
        async: true,
        defer: true,
      });
      if (!existing) {
        script.dataset.cfTurnstile = "1";
        document.head.appendChild(script);
      }
      script.addEventListener("load", mount);
      return () => {
        cancelled = true;
        script.removeEventListener("load", mount);
        if (turnstileWidgetId.current && window.turnstile) {
          window.turnstile.remove(turnstileWidgetId.current);
          turnstileWidgetId.current = null;
        }
      };
    }
    return () => {
      cancelled = true;
      if (turnstileWidgetId.current && window.turnstile) {
        window.turnstile.remove(turnstileWidgetId.current);
        turnstileWidgetId.current = null;
      }
    };
  }, [placed, cart.items.length]);

  async function checkout(e: React.FormEvent) {
    e.preventDefault();
    if (!cart.items.length) return;
    if (!buyer.name.trim()) return setNotice([t("error.name")]);
    if (TURNSTILE_SITE_KEY && !turnstileToken) return setNotice(["Please complete the quick security check and try again."]);
    setPlacing(true);
    setNotice([]);
    try {
      const res = await fetch(`/api/public/store/${encodeURIComponent(store.slug)}/order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: buyer.name.trim(),
          customerPhone: buyer.phone.trim(),
          customerNote: buyer.note.trim() || undefined,
          giftWrap: unitGiftFee > 0 && giftWrap,
          giftMessage: unitGiftFee > 0 && giftWrap ? giftMessage.trim() || undefined : undefined,
          marketingConsent: consent,
          couponCode: couponCode.trim() || undefined,
          turnstileToken: TURNSTILE_SITE_KEY ? turnstileToken : undefined,
          language: locale,
          items: cart.items.map((i) => ({ productId: i.productId, variant: i.variant, quantity: i.quantity, price: i.price })),
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.status === 409 && json?.issues) {
        setNotice(cart.applyIssues(json.issues, price));
        return onStale();
      }
      if (!res.ok) return setNotice([json?.error ?? t("error.failed")]);
      setPlaced({ ...json, items: cart.items });
      cart.clear();
      // Phones may block a window opened after a request; the slip has a button for that
      window.open(json.whatsappUrl, "_blank", "noopener,noreferrer");
    } catch {
      setNotice([t("error.offline")]);
    } finally {
      // Turnstile tokens are single-use; reset after every submission attempt
      if (TURNSTILE_SITE_KEY && turnstileWidgetId.current && window.turnstile) {
        window.turnstile.reset(turnstileWidgetId.current);
        setTurnstileToken("");
      }
      setPlacing(false);
    }
  }

  const lines = placed?.items ?? cart.items;
  const activeGiftFee = !placed && giftWrap ? unitGiftFee : 0;
  const total = placed?.totalAmount ?? cart.total + activeGiftFee;

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#faf7f0] text-[#0c0a09]">
      <div className="flex-1 overflow-y-auto px-4 pt-5 pb-6">
        <div className="reveal relative mx-auto max-w-md overflow-hidden rounded-[1.5rem] border border-[#d6cec2] bg-white shadow-float">
          <div className="h-px w-full bg-gradient-to-r from-transparent via-[#b49b67]/70 to-transparent" aria-hidden />
          <div className="px-5 pt-5 pb-5">
            <div className="flex items-baseline justify-between gap-3 border-b border-border pe-8 pb-3">
              <SheetTitle className="truncate font-serif text-2xl font-normal tracking-tight text-[#0c0a09]">{store.name}<span className="text-[#b49b67]">.</span></SheetTitle>
              <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#8a6f3f]">{placed ? t("order") : t("yourOrder")}</span>
            </div>

            {lines.length === 0 ? (
              <p className="py-12 text-center text-sm text-stone-500">{t("orderEmpty")}</p>
            ) : (
              <ul className="divide-y divide-border/70">
                {lines.map((item) => (
                  <li key={item.key} className="flex items-start gap-3.5 py-4 transition-opacity duration-200">
                    {item.image && (
                      // eslint-disable-next-line @next/next/no-img-element -- reuses the exact cached product image URL from cart
                      <img
                        src={item.image}
                        alt={item.name}
                        className="size-16 shrink-0 rounded-xl border border-border bg-[#f3ede3] object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="line-clamp-2 font-serif text-base leading-snug text-[#0c0a09]">
                          {item.name}
                          {item.variant && <span className="mt-0.5 block font-sans text-xs font-normal text-stone-500">{item.variant}</span>}
                        </span>
                        <span className="shrink-0 font-serif text-base font-semibold tabular-nums text-[#0c0a09]">{price(item.price * item.quantity)}</span>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-stone-500 tabular-nums">
                        <span>{item.quantity} × {price(item.price)}</span>
                        {!placed && (
                          <span className="inline-flex items-center rounded-full border border-[#d6cec2] bg-[#fafaf9] text-[#0c0a09]">
                            <button type="button" onClick={() => cart.changeQty(item.key, -1)} className="flex size-8 items-center justify-center rounded-s-full transition-transform hover:bg-[#f3ede3] active:scale-90" aria-label={item.quantity === 1 ? t("removeNamed", { name: item.name }) : t("lessNamed", { name: item.name })}><Minus className="size-3.5" /></button>
                            <span className="min-w-6 text-center text-xs font-bold">{item.quantity}</span>
                            <button type="button" onClick={() => cart.changeQty(item.key, 1)} className="flex size-8 items-center justify-center rounded-e-full transition-transform hover:bg-[#f3ede3] active:scale-90" aria-label={t("moreNamed", { name: item.name })}><Plus className="size-3.5" /></button>
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {lines.length > 0 && (
              <div className="border-t border-[#0c0a09]/15 pt-3.5">
                {activeGiftFee > 0 && (
                  <div className="mb-2 flex items-baseline justify-between text-xs text-stone-600">
                    <span className="flex items-center gap-1.5"><Gift className="size-3.5 text-[#8a6f3f]" /> Gift box &amp; card</span>
                    <span className="font-semibold text-[#0c0a09] tabular-nums">+{price(activeGiftFee)}</span>
                  </div>
                )}
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-stone-500">{t("total")}</span>
                  <span className="font-serif text-3xl font-normal tabular-nums text-[#0c0a09]">{price(total)}</span>
                </div>
                {!placed && cart.saving > 0 && (
                  <p className="mt-1 text-end text-xs font-semibold text-emerald-700">
                    {t("lessThanMrp", { amount: price(cart.saving) })}
                  </p>
                )}
              </div>
            )}

            {placed && (
              <div className="flex justify-center pt-6 pb-2 text-[#8a6f3f]">
                <p className="tag-pop rounded-full border-2 border-[#b49b67] bg-[#faf7f0] px-6 py-2 text-center font-serif text-2xl leading-none font-normal tracking-wide uppercase">
                  {t("orderStamp", { number: placed.orderNumber })}
                </p>
              </div>
            )}
          </div>
        </div>

        {!placed && cart.items.length > 0 && (
          <form id="order-form" onSubmit={checkout} className="mx-auto mt-6 grid max-w-md gap-3.5 rounded-[1.4rem] border border-border bg-white p-4 sm:p-5">
            <div className="grid gap-1.5"><Label htmlFor="c-name" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-500">{t("name")}</Label><Input id="c-name" value={buyer.name} onChange={(e) => setBuyer({ ...buyer, name: e.target.value })} placeholder={t("namePlaceholder")} autoComplete="name" maxLength={80} className="h-11 rounded-xl border-[#d6cec2] bg-[#fafaf9] text-sm" required /></div>
            <div className="grid gap-1.5"><Label htmlFor="c-phone" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-500">{t("phone")}</Label><Input id="c-phone" type="tel" value={buyer.phone} onChange={(e) => setBuyer({ ...buyer, phone: e.target.value })} placeholder="98765 43210" autoComplete="tel" maxLength={25} className="h-11 rounded-xl border-[#d6cec2] bg-[#fafaf9] text-sm" required /></div>
            <div className="grid gap-1.5"><Label htmlFor="c-note" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-500">{t("note")}</Label><Textarea id="c-note" value={buyer.note} onChange={(e) => setBuyer({ ...buyer, note: e.target.value })} rows={2} maxLength={300} autoComplete="street-address" placeholder={t("notePlaceholder")} className="rounded-xl border-[#d6cec2] bg-[#fafaf9] text-sm" /></div>
            {unitGiftFee > 0 && (
              <div className="grid gap-2.5 rounded-xl border border-[#b49b67]/40 bg-[#faf7f0] p-3.5">
                <label className="flex cursor-pointer items-start gap-3">
                  <Checkbox checked={giftWrap} onCheckedChange={(v) => setGiftWrap(v === true)} className="mt-0.5 bg-white" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2 text-xs font-semibold text-[#0c0a09]">
                      <span className="flex items-center gap-1.5"><Gift className="size-3.5 text-[#8a6f3f]" /> Gift box &amp; printed card</span>
                      <span className="shrink-0 tabular-nums text-[#8a6f3f]">+{price(unitGiftFee)}</span>
                    </span>
                    <span className="mt-0.5 block text-[11px] text-stone-500">Festive wrapping and a custom note for gifting.</span>
                  </span>
                </label>
                {giftWrap && (
                  <Input
                    value={giftMessage}
                    onChange={(e) => setGiftMessage(e.target.value)}
                    placeholder="Card message (optional), e.g. Happy Anniversary!"
                    aria-label="Gift card message"
                    maxLength={120}
                    className="h-10 rounded-xl border-[#d6cec2] bg-white text-xs"
                  />
                )}
              </div>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="c-coupon" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-500">Coupon code (optional)</Label>
              <Input id="c-coupon" value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))} placeholder="DIWALI10" maxLength={20} className="h-11 rounded-xl border-[#d6cec2] bg-[#fafaf9] font-mono text-sm uppercase" />
            </div>
            <label className="flex items-start gap-2.5 pt-1 text-xs leading-relaxed text-stone-500">
              <Checkbox checked={consent} onCheckedChange={(v) => setConsent(v === true)} className="mt-0.5 bg-white" />
              {t("consent", { shop: store.name })}
            </label>
            {TURNSTILE_SITE_KEY && <div ref={turnstileRef} className="flex min-h-[65px] items-center justify-center" />}
          </form>
        )}

        {placed && (
          <p className="mx-auto mt-6 max-w-sm text-center text-sm text-stone-600">
            {t.rich("lastStep", { shop: store.name, b: (c) => <strong className="text-[#0c0a09]">{c}</strong> })}
          </p>
        )}
      </div>

      <div className="border-t border-border bg-[#fafaf9]/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl">
        <div className="mx-auto grid max-w-md gap-2">
          {notice.length > 0 && (
            <div role="alert" className="grid gap-1 rounded-xl border border-amber-500/40 bg-amber-50 px-3 py-2 text-xs text-amber-950">
              {notice.map((n) => <p key={n}>{n}</p>)}
            </div>
          )}
          {placed ? (
            <>
              <a href={placed.whatsappUrl} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants(), "h-12 text-xs font-semibold uppercase tracking-[0.18em]", ATELIER_CTA)}><MessageCircle className="size-4" /> {t("openWhatsapp")}</a>
              {store.takesUpi && <a href={payPath(store.slug, placed.orderId)} className={cn(buttonVariants({ variant: "outline" }), "h-12 rounded-full border-[#d6cec2] bg-white text-xs font-semibold uppercase tracking-[0.16em] text-[#0c0a09] hover:border-[#b49b67]")}><Smartphone className="size-4 text-[#8a6f3f]" /> {t("pay.button", { amount: price(placed.totalAmount) })}</a>}
              <Button variant="ghost" className="h-10 rounded-full text-xs text-stone-600 hover:bg-[#f3ede3]" onClick={onClose}>{t("back")}</Button>
            </>
          ) : cart.items.length > 0 ? (
            <>
              {store.takesUpi && (
                <p className="flex items-center justify-center gap-1.5 rounded-full border border-[#b49b67]/35 bg-[#faf7f0] px-3 py-1.5 text-center text-[11px] font-semibold text-[#8a6f3f]">
                  <Smartphone className="size-3.5 shrink-0" /> Next step: Pay exact {price(total)} via UPI QR or WhatsApp
                </p>
              )}
              <Button form="order-form" type="submit" disabled={placing} className={cn("h-12 text-xs font-semibold uppercase tracking-[0.2em]", ATELIER_CTA)}>
                <MessageCircle className="size-4" /> {placing ? t("sending") : t("send")}
              </Button>
            </>
          ) : (
            <Button variant="outline" className="h-11 rounded-full border-[#d6cec2] text-xs font-semibold uppercase tracking-[0.16em]" onClick={onClose}>{t("back")}</Button>
          )}
        </div>
      </div>
    </div>
  );
}

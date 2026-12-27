"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Gift, MessageCircle, Minus, Plus, Smartphone } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import type { PublicStore } from "@/lib/store/public";
import { giftWrapFee } from "@/lib/store/schema";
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

const WHATSAPP = "bg-[#0c7a43] text-white hover:bg-[#0a6637]";

/** The order as a paper slip: what is on it, who it is for, and the stamp once it is placed */
export function OrderSlip({ store, cart, price, onClose, onStale }: { store: PublicStore; cart: Cart; price: (n: number) => string; onClose: () => void; onStale: () => void }) {
  const t = useTranslations("shop");
  const locale = useLocale();
  const { buyer, setBuyer } = cart;
  const [consent, setConsent] = useState(false);
  const [giftWrap, setGiftWrap] = useState(false);
  const [giftMessage, setGiftMessage] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [placing, setPlacing] = useState(false);
  const unitGiftFee = giftWrapFee(store.currency);
  // What the buyer has to know before ordering again: an error, or what changed on the slip
  const [notice, setNotice] = useState<string[]>([]);
  const [placed, setPlaced] = useState<Placed | null>(null);

  async function checkout(e: React.FormEvent) {
    e.preventDefault();
    if (!cart.items.length) return;
    if (!buyer.name.trim()) return setNotice([t("error.name")]);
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
      setPlacing(false);
    }
  }

  const lines = placed?.items ?? cart.items;
  const activeGiftFee = !placed && giftWrap ? unitGiftFee : 0;
  const total = placed?.totalAmount ?? cart.total + activeGiftFee;

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-muted">
      <div className="flex-1 overflow-y-auto px-4 pt-5 pb-6">
        <div className="slip-shadow relative mx-auto max-w-md">
          <div className="bg-white">
            <div className="slip-torn-top -mt-[6px]" />
          </div>
          <div className="bg-white px-5 pt-3 pb-4">
            <div className="flex items-baseline justify-between gap-3 border-b-2 border-foreground pe-7 pb-2">
              <SheetTitle className="truncate text-xl font-extrabold">{store.name}</SheetTitle>
              <span className="shrink-0 text-sm text-muted-foreground">{placed ? t("order") : t("yourOrder")}</span>
            </div>

            {lines.length === 0 ? (
              <p className="py-10 text-center text-base text-muted-foreground">{t("orderEmpty")}</p>
            ) : (
              <ul className="divide-y divide-border/70">
                {lines.map((item) => (
                  <li key={item.key} className="flex items-start gap-3 py-3.5">
                    {item.image && (
                      // eslint-disable-next-line @next/next/no-img-element -- reuses the exact cached product image URL from cart
                      <img
                        src={item.image}
                        alt={item.name}
                        className="size-14 shrink-0 rounded-xl border border-border bg-muted object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2 text-sm sm:text-base">
                        <span className="line-clamp-2 font-semibold leading-snug text-foreground">
                          {item.name}
                          {item.variant && <span className="font-normal text-muted-foreground"> · {item.variant}</span>}
                        </span>
                        <span className="shrink-0 font-extrabold tabular-nums text-foreground">{price(item.price * item.quantity)}</span>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums sm:text-sm">
                        <span>{item.quantity} × {price(item.price)}</span>
                        {!placed && (
                          <span className="inline-flex items-center rounded-lg border border-border bg-[#f8fafc] text-foreground">
                            <button type="button" onClick={() => cart.changeQty(item.key, -1)} className="flex size-8 items-center justify-center rounded-s-lg transition-colors hover:bg-muted active:scale-95" aria-label={item.quantity === 1 ? t("removeNamed", { name: item.name }) : t("lessNamed", { name: item.name })}><Minus className="size-3.5" /></button>
                            <span className="min-w-6 text-center text-sm font-bold">{item.quantity}</span>
                            <button type="button" onClick={() => cart.changeQty(item.key, 1)} className="flex size-8 items-center justify-center rounded-e-lg transition-colors hover:bg-muted active:scale-95" aria-label={t("moreNamed", { name: item.name })}><Plus className="size-3.5" /></button>
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {lines.length > 0 && (
              <div className="border-t-2 border-foreground pt-3">
                {activeGiftFee > 0 && (
                  <div className="mb-1.5 flex items-baseline justify-between text-sm text-muted-foreground">
                    <span className="flex items-center gap-1.5"><Gift className="size-3.5 text-primary" /> Gift box &amp; card</span>
                    <span className="font-semibold text-foreground tabular-nums">+{price(activeGiftFee)}</span>
                  </div>
                )}
                <div className="flex items-baseline justify-between">
                  <span className="text-base font-bold sm:text-lg">{t("total")}</span>
                  <span className="text-2xl font-extrabold tabular-nums sm:text-3xl">{price(total)}</span>
                </div>
                {!placed && cart.saving > 0 && (
                  <p className="mt-1 text-end text-xs font-semibold text-emerald-700 sm:text-sm">
                    {t("lessThanMrp", { amount: price(cart.saving) })}
                  </p>
                )}
              </div>
            )}

            {placed && (
              <div className="flex justify-center pt-7 pb-3 text-[#c4202f]">
                <p className="stamp px-5 py-1.5 text-center text-3xl leading-none font-extrabold tracking-wide uppercase">
                  {t("orderStamp", { number: placed.orderNumber })}
                </p>
              </div>
            )}
          </div>
          <div className="bg-white"><div className="slip-torn-bottom translate-y-[6px]" /></div>
        </div>

        {!placed && cart.items.length > 0 && (
          <form id="order-form" onSubmit={checkout} className="mx-auto mt-8 grid max-w-md gap-4">
            <div className="grid gap-2"><Label htmlFor="c-name" className="text-base">{t("name")}</Label><Input id="c-name" value={buyer.name} onChange={(e) => setBuyer({ ...buyer, name: e.target.value })} placeholder={t("namePlaceholder")} autoComplete="name" maxLength={80} className="h-12 bg-white text-base" required /></div>
            <div className="grid gap-2"><Label htmlFor="c-phone" className="text-base">{t("phone")}</Label><Input id="c-phone" type="tel" value={buyer.phone} onChange={(e) => setBuyer({ ...buyer, phone: e.target.value })} placeholder="98765 43210" autoComplete="tel" maxLength={25} className="h-12 bg-white text-base" required /></div>
            <div className="grid gap-2"><Label htmlFor="c-note" className="text-base">{t("note")}</Label><Textarea id="c-note" value={buyer.note} onChange={(e) => setBuyer({ ...buyer, note: e.target.value })} rows={2} maxLength={300} autoComplete="street-address" placeholder={t("notePlaceholder")} className="bg-white text-base" /></div>
            {unitGiftFee > 0 && (
              <div className="grid gap-2.5 rounded-xl border border-primary/25 bg-accent/60 p-3.5">
                <label className="flex cursor-pointer items-start gap-3">
                  <Checkbox checked={giftWrap} onCheckedChange={(v) => setGiftWrap(v === true)} className="mt-0.5 bg-white" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2 text-sm font-bold text-foreground">
                      <span className="flex items-center gap-1.5"><Gift className="size-4 text-primary" /> Gift box &amp; printed card</span>
                      <span className="shrink-0 tabular-nums text-primary">+{price(unitGiftFee)}</span>
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">Add festive wrapping and a custom note for birthdays or anniversaries.</span>
                  </span>
                </label>
                {giftWrap && (
                  <Input
                    value={giftMessage}
                    onChange={(e) => setGiftMessage(e.target.value)}
                    placeholder="Card message (optional), e.g. Happy Anniversary!"
                    aria-label="Gift card message"
                    maxLength={120}
                    className="h-11 bg-white text-sm"
                  />
                )}
              </div>
            )}
            <div className="grid gap-2">
              <Label htmlFor="c-coupon" className="text-base">Coupon code (optional)</Label>
              <Input id="c-coupon" value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))} placeholder="DIWALI10" maxLength={20} className="h-12 bg-white font-mono text-base uppercase" />
            </div>
            <label className="flex items-start gap-3 py-1 text-base text-muted-foreground">
              <Checkbox checked={consent} onCheckedChange={(v) => setConsent(v === true)} className="mt-0.5 bg-white" />
              {t("consent", { shop: store.name })}
            </label>
          </form>
        )}

        {placed && (
          <p className="mx-auto mt-7 max-w-sm text-center text-base">
            {t.rich("lastStep", { shop: store.name, b: (c) => <strong>{c}</strong> })}
          </p>
        )}
      </div>

      <div className="border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto grid max-w-md gap-2">
          {notice.length > 0 && (
            <div role="alert" className="grid gap-1 rounded-md border border-amber-500/60 bg-amber-100 px-3 py-2 text-base text-amber-950">
              {notice.map((n) => <p key={n}>{n}</p>)}
            </div>
          )}
          {placed ? (
            <>
              <a href={placed.whatsappUrl} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants(), "h-13 text-lg font-bold", WHATSAPP)}><MessageCircle className="size-5" /> {t("openWhatsapp")}</a>
              {store.takesUpi && <a href={payPath(store.slug, placed.orderId)} className={cn(buttonVariants({ variant: "outline" }), "h-13 border-2 text-lg font-bold")}><Smartphone className="size-5" /> {t("pay.button", { amount: price(placed.totalAmount) })}</a>}
              <Button variant="ghost" className="h-11 text-base" onClick={onClose}>{t("back")}</Button>
            </>
          ) : cart.items.length > 0 ? (
            <Button form="order-form" type="submit" disabled={placing} className={cn("h-13 text-lg font-bold", WHATSAPP)}>
              <MessageCircle className="size-5" /> {placing ? t("sending") : t("send")}
            </Button>
          ) : (
            <Button variant="outline" className="h-12 text-base" onClick={onClose}>{t("back")}</Button>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { MessageCircle, PackageCheck, Plus, Star, Truck } from "lucide-react";
import { OrderAge } from "@/components/store/order-age";
import { PaymentCheck } from "@/components/store/order-payment";
import { Button } from "@/components/ui/button";
import { useOrigin } from "@/lib/client/copy";
import { chatLink, NEXT_STEP, orderStatusLink, pileOf, type Pile, type ShopVoice } from "@/lib/store/order-text";
import { cn } from "@/lib/utils";
import type { Order, OrderPayment, OrderStatus } from "./types";

const PILES: Pile[] = ["new", "confirmed", "done"];

export function OrdersCounter({ orders, orderCount, shop, price, onMove, onPay, onAddManual }: { orders: Order[]; orderCount: number; shop: ShopVoice; price: (n: number) => string; onMove: (o: Order, status: OrderStatus) => Promise<void>; onPay: (o: Order, payment: OrderPayment) => Promise<void>; onAddManual?: () => void }) {
  const t = useTranslations("counter");
  const origin = useOrigin();
  const [pile, setPile] = useState<Pile>("new");
  const [moving, setMoving] = useState<string | null>(null);
  const cancelled = orders.filter((o) => pileOf(o.status) === "cancelled");
  const piles = cancelled.length ? [...PILES, "cancelled" as const] : PILES;

  async function change(o: Order, save: () => Promise<void>) {
    setMoving(o.id);
    await save();
    setMoving(null);
  }
  const move = (o: Order, status: OrderStatus) => change(o, () => onMove(o, status));
  // One payment can't settle two orders
  const sameRef = (o: Order) => (o.paymentRef ? orders.find((x) => x.id !== o.id && x.paymentRef === o.paymentRef)?.orderNumber : undefined);

  return (
    <div>
      {onAddManual && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/30 px-4 py-2.5">
          <p className="text-xs text-muted-foreground sm:text-sm">
            Took an order directly on WhatsApp or at the counter? Record it here to keep today&apos;s sales &amp; stock accurate.
          </p>
          <Button type="button" onClick={onAddManual} className="h-9 shrink-0 text-xs font-semibold sm:text-sm">
            <Plus className="size-4" /> Add WhatsApp / Counter Order
          </Button>
        </div>
      )}
      {/* Phone: one pile at a time */}
      <div className="mb-4 flex gap-1 overflow-x-auto rounded-md bg-muted p-1 lg:hidden" role="group" aria-label={t("piles")}>
        {piles.map((p) => (
          <button key={p} type="button" aria-pressed={pile === p} onClick={() => setPile(p)} className={cn("h-10 flex-1 rounded px-3 text-[15px] font-semibold whitespace-nowrap transition-colors", pile === p ? "bg-background shadow-sm" : "text-muted-foreground")}>
            {t(`pile.${p}`)} <span className="tabular-nums">{orders.filter((o) => pileOf(o.status) === p).length}</span>
          </button>
        ))}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        {piles.map((p) => {
          const slips = orders.filter((o) => pileOf(o.status) === p);
          const next = NEXT_STEP[p];
          return (
            <section key={p} aria-label={t("pileLabel", { pile: t(`pile.${p}`) })} className={cn("min-w-0", pile !== p && "hidden lg:block")}>
              {/* The rail the slips hang from */}
              <h2 className="hidden items-baseline justify-between border-b-4 border-foreground pb-1 text-lg font-bold lg:flex">
                {t(`pile.${p}`)} <span className="tabular-nums">{slips.length}</span>
              </h2>
              {slips.length === 0 ? (
                <p className="px-1 py-6 text-base text-muted-foreground">{p !== "cancelled" && t(`emptyPile.${p}`)}</p>
              ) : (
                <ul className="grid gap-4 lg:pt-3">
                  {slips.map((o) => (
                    <li key={o.id} className="slip-shadow slip-in" style={{ viewTransitionName: `slip-${o.id}` }}>
                      <article className={cn("bg-card px-4 pt-4 pb-3", moving === o.id && "opacity-60")}>
                        <header className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="truncate text-lg leading-tight font-bold">{o.customerName || t("guest")}</h3>
                            <p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">#{o.orderNumber}</span> <OrderAge iso={o.createdAt} /></p>
                          </div>
                          <p className="narrow text-2xl leading-none font-extrabold tabular-nums">{price(o.totalAmount)}</p>
                        </header>
                        <ul className="mt-3 border-t border-dashed pt-2 text-[15px]">
                          {o.items.map((i) => {
                            const showVariant = i.variant && !i.productName.toLowerCase().includes(i.variant.trim().toLowerCase());
                            return (
                              <li key={i.id} className="flex items-baseline gap-2">
                                <span className="font-bold tabular-nums">{i.quantity}×</span>
                                <span className="min-w-0">{i.productName}{showVariant && <span className="text-muted-foreground">, {i.variant}</span>}</span>
                              </li>
                            );
                          })}
                        </ul>
                        {o.customerNote && <p className="mt-2 rounded bg-amber-100 px-2.5 py-1.5 text-[15px] text-amber-950">{o.customerNote}</p>}
                        <PaymentCheck order={o} currency={shop.currency} upi={!!shop.upiId} sameRef={sameRef(o)} busy={moving === o.id} onPay={(x, payment) => void change(x, () => onPay(x, payment))} />
                        <div className="mt-3 flex gap-2">
                          {next && <Button className="h-11 flex-1 text-[15px] font-bold" disabled={moving === o.id} onClick={() => move(o, next.status)}>{t(`step.${next.label}`)}</Button>}
                          {o.customerPhone && (
                            <a href={chatLink(o, shop, origin)} target="_blank" rel="noopener noreferrer" className={cn("flex h-11 items-center justify-center gap-2 rounded-md border-2 border-[#0c7a43]/40 px-3 text-[15px] font-bold text-[#0c7a43] hover:bg-[#0c7a43]/10", !next && "flex-1")}>
                              <MessageCircle className="size-5" /> {t("chat")}
                            </a>
                          )}
                        </div>
                        {o.customerPhone && p !== "cancelled" && (() => {
                          const packedUrl = p !== "done" ? orderStatusLink(o, shop, "packed") : null;
                          const shippedUrl = p !== "done" ? orderStatusLink(o, shop, "shipped") : null;
                          const reviewUrl = p === "done" ? orderStatusLink(o, shop, "review") : null;
                          if (!packedUrl && !shippedUrl && !reviewUrl) return null;
                          return (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {packedUrl && (
                                <a href={packedUrl} target="_blank" rel="noopener noreferrer" aria-label={`Send packed update for order #${o.orderNumber} on WhatsApp`} className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-muted/40 px-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted">
                                  <PackageCheck className="size-3.5 text-primary" /> Packed
                                </a>
                              )}
                              {shippedUrl && (
                                <a href={shippedUrl} target="_blank" rel="noopener noreferrer" aria-label={`Send on the way update for order #${o.orderNumber} on WhatsApp`} className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-muted/40 px-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted">
                                  <Truck className="size-3.5 text-primary" /> On the way
                                </a>
                              )}
                              {reviewUrl && (
                                <a href={reviewUrl} target="_blank" rel="noopener noreferrer" aria-label={`Ask for a review for order #${o.orderNumber} on WhatsApp`} className="inline-flex h-8 items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100">
                                  <Star className="size-3.5" /> Ask review
                                </a>
                              )}
                            </div>
                          );
                        })()}
                        {(p === "new" || p === "confirmed") && (
                          <button
                            type="button"
                            disabled={moving === o.id}
                            onClick={() => {
                              if (window.confirm(`Cancel order #${o.orderNumber}? Cancelled orders cannot be reopened.`)) move(o, "CANCELLED");
                            }}
                            className="mt-1 h-9 text-sm text-muted-foreground underline-offset-4 hover:text-destructive hover:underline"
                          >
                            {t("cantDo")}
                          </button>
                        )}
                        {p === "cancelled" && (
                          <p className="mt-2 text-xs font-medium text-muted-foreground">Cancelled (stock restored)</p>
                        )}
                      </article>
                      <div className="bg-card"><div className="slip-torn-bottom translate-y-[6px]" /></div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
      {orderCount > orders.length && <p className="mt-6 text-sm text-muted-foreground">{t("latest", { shown: orders.length, total: orderCount })}</p>}
    </div>
  );
}

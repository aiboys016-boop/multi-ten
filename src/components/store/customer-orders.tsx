"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import type { Order, OrderPayment, OrderStatus } from "@/app/app/store/types";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/client/api-client";
import { formatPrice } from "@/lib/store/format";
import { NEXT_STEP, pileOf, type Pile, type ShopVoice } from "@/lib/store/order-text";
import { cn } from "@/lib/utils";
import { OrderAge } from "./order-age";
import { PaymentCheck } from "./order-payment";

/** One customer's orders, as the inbox and contact APIs return them */
export interface CustomerShop extends ShopVoice {
  orders: Order[];
  orderCount: number;
  spent: number;
}

const STATUS: Record<Pile, string> = {
  new: "bg-[#ffd233] text-[#1b1a17]",
  confirmed: "bg-primary text-primary-foreground",
  done: "bg-[#0c7a43]/12 text-[#0a6437]",
  cancelled: "bg-muted text-muted-foreground",
};
export const isMove = (s: OrderStatus): s is "CONFIRMED" | "COMPLETED" | "CANCELLED" => s === "CONFIRMED" || s === "COMPLETED" || s === "CANCELLED";

export function OrderStatusMark({ status, className }: { status: OrderStatus; className?: string }) {
  const t = useTranslations("counter.pile");
  const pile = pileOf(status);
  return <span className={cn("inline-block rounded-sm px-1.5 py-0.5 text-[13px] leading-tight font-bold whitespace-nowrap", STATUS[pile], className)}>{t(pile)}</span>;
}

/** Moves an order to its next pile, with Undo; `onMoved` reloads what is on screen */
export function useMoveOrder(onMoved: (order: Order, undone: boolean) => void, onPaid: (order: Order) => void) {
  const t = useTranslations("counter");
  const [moving, setMoving] = useState<string | null>(null);
  async function move(o: Order, status: OrderStatus, undone = false) {
    setMoving(o.id);
    const res = await apiFetch<{ order: Order }>("/api/store/orders", { method: "PATCH", body: { id: o.id, status } });
    setMoving(null);
    if (!res.data) return void toast.error(res.error);
    const { order } = res.data;
    onMoved(order, undone);
    if (undone || !isMove(status)) return;
    toast.success(t(`moved.${status}`, { number: o.orderNumber }), {
      duration: 8000,
      ...(status !== "CANCELLED" ? { action: { label: t("undo"), onClick: () => void move(order, o.status, true) } } : {}),
    });
  }
  /** What the shopkeeper saw in the bank account; `onPaid` reloads what is on screen */
  async function pay(o: Order, payment: OrderPayment, undone = false) {
    setMoving(o.id);
    const res = await apiFetch<{ order: Order }>("/api/store/orders", { method: "PATCH", body: { id: o.id, payment } });
    setMoving(null);
    if (!res.data) return void toast.error(res.error);
    const { order } = res.data;
    onPaid(order);
    if (undone) return;
    toast.success(t(payment === "PAID" ? "payment.markedPaid" : "payment.markedUnpaid", { number: o.orderNumber }), { duration: 8000, action: { label: t("undo"), onClick: () => void pay(order, o.payment, true) } });
  }
  return { moving, move, pay };
}

export function OrderLines({ order, className }: { order: Order; className?: string }) {
  return (
    <ul className={cn("text-[15px]", className)}>
      {order.items.map((i) => (
        <li key={i.id} className="flex items-baseline gap-2">
          <span className="font-bold tabular-nums">{i.quantity}×</span>
          <span className="min-w-0">
            {i.productName}
            {i.variant && <span className="text-muted-foreground">, {i.variant}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** A slip off the counter, small enough for the side of a chat */
export function CustomerSlip({ order, currency, upi, moving, onMove, onPay }: { order: Order; currency: string; upi: boolean; moving: boolean; onMove: (o: Order, status: OrderStatus) => void; onPay: (o: Order, payment: OrderPayment) => void }) {
  const t = useTranslations("counter.step");
  const next = NEXT_STEP[pileOf(order.status)];
  return (
    <div className="slip-shadow">
      <article className={cn("bg-card px-3 pt-3 pb-2", moving && "opacity-60")}>
        <header className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-base leading-tight font-bold">
              #{order.orderNumber} <OrderStatusMark status={order.status} />
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground"><OrderAge iso={order.createdAt} /></p>
          </div>
          <p className="narrow text-xl leading-none font-extrabold tabular-nums">{formatPrice(order.totalAmount, currency)}</p>
        </header>
        <OrderLines order={order} className="mt-2 border-t border-dashed pt-2" />
        {order.customerNote && <p className="mt-2 rounded bg-amber-100 px-2 py-1 text-[15px] text-amber-950">{order.customerNote}</p>}
        <PaymentCheck order={order} currency={currency} upi={upi} busy={moving} onPay={onPay} />
        {next && (
          <Button variant="outline" className="mt-2 h-10 w-full text-[15px] font-bold" disabled={moving} onClick={() => onMove(order, next.status)}>
            {t(next.label)}
          </Button>
        )}
      </article>
      <div className="bg-card"><div className="slip-torn-bottom translate-y-[6px]" /></div>
    </div>
  );
}

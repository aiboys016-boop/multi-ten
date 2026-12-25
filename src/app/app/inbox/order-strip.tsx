"use client";

import { useTranslations } from "next-intl";
import { OrderStatusMark } from "@/components/store/customer-orders";
import { PaymentMark } from "@/components/store/order-payment";
import { OrderAge } from "@/components/store/order-age";
import type { Order, OrderStatus } from "@/app/app/store/types";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/store/format";
import { NEXT_STEP, pileOf } from "@/lib/store/order-text";
import { cn } from "@/lib/utils";

/** The order this chat is about, pinned over the messages with its next step */
export function OrderStrip({ order, others, currency, moving, onMove, onMore }: { order: Order; others: number; currency: string; moving: boolean; onMove: (o: Order, status: OrderStatus) => void; onMore: () => void }) {
  const t = useTranslations("inbox");
  const step = useTranslations("counter.step");
  const next = NEXT_STEP[pileOf(order.status)];
  return (
    <div className="slip-shadow slip-in relative z-10 mx-3 sm:mx-6">
      <article className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 bg-card px-4 pt-3 pb-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]", moving && "opacity-60")}>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
            <span className="text-base font-bold text-foreground">#{order.orderNumber}</span>
            <OrderStatusMark status={order.status} />
            <PaymentMark payment={order.payment} />
            <OrderAge iso={order.createdAt} />
          </p>
          <p className="truncate text-base">{order.items.map((i) => `${i.quantity}× ${i.productName}${i.variant ? `, ${i.variant}` : ""}`).join("; ")}</p>
          {others > 0 && (
            <button type="button" onClick={onMore} className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
              {t("moreOrders", { count: others })}
            </button>
          )}
        </div>
        <p className="narrow text-2xl leading-none font-extrabold tabular-nums">{formatPrice(order.totalAmount, currency)}</p>
        {next && (
          <Button className="col-span-2 h-11 px-4 text-[15px] font-bold sm:col-span-1" disabled={moving} onClick={() => onMove(order, next.status)}>
            {step(next.label)}
          </Button>
        )}
      </article>
      <div className="bg-card"><div className="slip-torn-bottom translate-y-[6px]" /></div>
    </div>
  );
}

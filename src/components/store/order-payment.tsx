"use client";

import { useTranslations } from "next-intl";
import type { Order, OrderPayment } from "@/app/app/store/types";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/store/format";
import { cn } from "@/lib/utils";

const MARK: Record<Exclude<OrderPayment, "UNPAID">, { label: "claimed" | "paid"; className: string }> = {
  CLAIMED: { label: "claimed", className: "bg-[#ffe9b8] text-[#6b4200]" },
  PAID: { label: "paid", className: "bg-[#0c7a43] text-white" },
};

/** "Paid" next to an order's status; nothing while it is unpaid, because cash on delivery is normal */
export function PaymentMark({ payment, className }: { payment: OrderPayment; className?: string }) {
  const t = useTranslations("counter.payment");
  if (payment === "UNPAID") return null;
  const m = MARK[payment];
  return <span className={cn("inline-block rounded-sm px-1.5 py-0.5 text-[13px] leading-tight font-bold whitespace-nowrap", m.className, className)}>{t(m.label)}</span>;
}

/**
 * Where the money for an order stands. Only the shopkeeper sees the bank account, so a buyer's
 * "I have paid" stays a question here until someone answers it.
 */
export function PaymentCheck({ order: o, currency, upi, sameRef, busy, onPay }: { order: Order; currency: string; upi: boolean; sameRef?: number; busy: boolean; onPay: (o: Order, payment: OrderPayment) => void }) {
  const t = useTranslations("counter.payment");
  const c = useTranslations("counter");
  const amount = formatPrice(o.totalAmount, currency);
  const quiet = "h-9 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:opacity-50";

  if (o.status === "CANCELLED") {
    if (o.payment === "UNPAID") return null;
    return <p className="mt-2 rounded bg-amber-100 px-2.5 py-1.5 text-[15px] font-semibold text-amber-950">{t(o.payment === "PAID" ? "giveBack" : "giveBackClaimed", { amount })}</p>;
  }
  if (o.payment === "CLAIMED") {
    return (
      <div className="mt-2 rounded border border-amber-500/60 bg-amber-100 px-2.5 py-2 text-[15px] text-amber-950">
        <p className="font-semibold">{t("claimedText", { name: o.customerName?.split(" ")[0] || c("guest"), amount })}</p>
        {o.paymentRef && <p className="mt-1">{t("ref")}: <strong className="break-all select-all">{o.paymentRef}</strong></p>}
        {sameRef !== undefined && <p role="alert" className="mt-1 font-bold text-[#a3131f]">{t("sameRef", { number: sameRef })}</p>}
        <div className="mt-2 flex flex-wrap gap-2">
          <Button className="h-10 flex-1 bg-[#0c7a43] px-3 text-[15px] font-bold text-white hover:bg-[#0a6637]" disabled={busy} onClick={() => onPay(o, "PAID")}>{t("received")}</Button>
          <Button variant="outline" className="h-10 px-3 text-[15px] font-semibold" disabled={busy} onClick={() => onPay(o, "UNPAID")}>{t("notReceived")}</Button>
        </div>
      </div>
    );
  }
  if (o.payment === "PAID") {
    return (
      <p className="mt-2 flex items-center justify-between gap-2">
        <PaymentMark payment="PAID" className="text-sm" />
        <button type="button" className={quiet} disabled={busy} onClick={() => onPay(o, "UNPAID")}>{t("undoPaid")}</button>
      </p>
    );
  }
  if (!upi) return null;
  return (
    <p className="mt-2 flex items-center justify-between gap-2 text-[15px] text-muted-foreground">
      {t("unpaid")}
      <button type="button" className={cn(quiet, "font-semibold text-foreground")} disabled={busy} onClick={() => onPay(o, "PAID")}>{t("markPaid")}</button>
    </p>
  );
}

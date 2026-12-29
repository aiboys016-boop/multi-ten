"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Order } from "./types";

const GST_RATES = [0, 5, 12, 18] as const;

/** Neutralize spreadsheet formula prefixes before writing CSV cells */
function csvCell(v: string | number | null | undefined): string {
  const s = String(v ?? "");
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Lightweight Finance, GST estimate, and Returns/Cancelled reconciliation tab for `/app/store` */
export function FinanceTab({ orders, shopSlug, price }: { orders: Order[]; shopSlug: string; price: (n: number) => string }) {
  const [gstRate, setGstRate] = useState<(typeof GST_RATES)[number]>(5);

  const summary = useMemo(() => {
    let paidTotal = 0, paidCount = 0;
    let claimedTotal = 0, claimedCount = 0;
    let unpaidTotal = 0, unpaidCount = 0;
    let cancelledTotal = 0, cancelledCount = 0;

    for (const o of orders) {
      if (o.status === "CANCELLED") {
        cancelledTotal += o.totalAmount;
        cancelledCount += 1;
        continue;
      }
      if (o.payment === "PAID") {
        paidTotal += o.totalAmount;
        paidCount += 1;
      } else if (o.payment === "CLAIMED") {
        claimedTotal += o.totalAmount;
        claimedCount += 1;
      } else {
        unpaidTotal += o.totalAmount;
        unpaidCount += 1;
      }
    }

    const taxable = paidTotal > 0 ? Math.round(paidTotal / (1 + gstRate / 100)) : 0;
    const gstAmount = paidTotal - taxable;
    return { paidTotal, paidCount, claimedTotal, claimedCount, unpaidTotal, unpaidCount, cancelledTotal, cancelledCount, taxable, gstAmount };
  }, [orders, gstRate]);

  const attentionOrders = useMemo(
    () => orders.filter((o) => o.payment === "CLAIMED" || o.status === "CANCELLED").slice(0, 20),
    [orders],
  );

  function exportCsv() {
    const header = ["Order #", "Date", "Customer", "Phone", "Status", "Payment", "UPI Ref", "Amount"].join(",");
    const rows = orders.map((o) =>
      [o.orderNumber, o.createdAt.slice(0, 10), o.customerName ?? "", o.customerPhone ?? "", o.status, o.payment, o.paymentRef ?? "", o.totalAmount]
        .map(csvCell)
        .join(","),
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: url, download: `${shopSlug}-orders-ledger.csv` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 tabular-nums">
        <div className="rounded-lg border bg-card p-4">
          <span className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Paid / Collected</span>
          <p className="mt-1 text-2xl font-extrabold">{price(summary.paidTotal)}</p>
          <p className="text-xs text-muted-foreground">{summary.paidCount} orders</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <span className="text-xs font-semibold uppercase tracking-wide text-amber-700">UPI Claimed</span>
          <p className="mt-1 text-2xl font-extrabold">{price(summary.claimedTotal)}</p>
          <p className="text-xs text-muted-foreground">{summary.claimedCount} to verify</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Pending / Unpaid</span>
          <p className="mt-1 text-2xl font-extrabold">{price(summary.unpaidTotal)}</p>
          <p className="text-xs text-muted-foreground">{summary.unpaidCount} unconfirmed or COD</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <span className="text-xs font-semibold uppercase tracking-wide text-rose-700">Cancelled / Return</span>
          <p className="mt-1 text-2xl font-extrabold">{price(summary.cancelledTotal)}</p>
          <p className="text-xs text-muted-foreground">{summary.cancelledCount} orders</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-card p-4">
        <div className="space-y-1">
          <p className="text-sm font-bold">Estimated GST Split (on Paid Orders)</p>
          <p className="text-xs text-muted-foreground tabular-nums">
            Taxable: <strong>{price(summary.taxable)}</strong> · GST ({gstRate}%): <strong>{price(summary.gstAmount)}</strong>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-md border bg-muted/40 p-0.5">
            {GST_RATES.map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => setGstRate(rate)}
                className={cn("rounded px-2.5 py-1 text-xs font-bold transition-colors", gstRate === rate ? "bg-background shadow-xs text-foreground" : "text-muted-foreground")}
              >
                {rate}%
              </button>
            ))}
          </div>
          <Button variant="outline" className="h-9 text-sm" onClick={exportCsv} disabled={orders.length === 0}>
            <Download className="size-4" /> Export CSV
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border bg-card">
        <div className="border-b px-4 py-3">
          <h3 className="text-sm font-bold">UPI Verification &amp; Cancelled / Returns ({attentionOrders.length})</h3>
        </div>
        {attentionOrders.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">No pending UPI claims or cancelled orders right now.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead className="border-b bg-muted/40 text-start text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 text-start">Order</th>
                  <th className="px-4 py-2.5 text-start">Customer</th>
                  <th className="px-4 py-2.5 text-start">Type</th>
                  <th className="px-4 py-2.5 text-start">UPI Ref</th>
                  <th className="px-4 py-2.5 text-end">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {attentionOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-2.5 font-bold">#{o.orderNumber}</td>
                    <td className="px-4 py-2.5">{o.customerName || o.customerPhone || "Guest"}</td>
                    <td className="px-4 py-2.5">
                      <span className={cn("rounded px-2 py-0.5 text-xs font-semibold", o.status === "CANCELLED" ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-800")}>
                        {o.status === "CANCELLED" ? "Cancelled" : "UPI Claimed"}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{o.paymentRef || "—"}</td>
                    <td className="px-4 py-2.5 text-end font-bold">{price(o.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

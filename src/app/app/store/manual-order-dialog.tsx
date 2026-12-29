"use client";

import { useEffect, useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/client/api-client";
import type { Order, Product } from "./types";

interface Line {
  key: string;
  productId: string;
  variant: string;
  quantity: number;
}

export function ManualOrderDialog({
  open,
  onOpenChange,
  products,
  price,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: Product[];
  price: (n: number) => string;
  onCreated: (order: Order, deducted: { productId: string; quantity: number }[]) => void;
}) {
  const sellable = products.filter((p) => p.isAvailable && (p.stock === null || p.stock > 0));
  const firstProd = sellable[0];
  const [lines, setLines] = useState<Line[]>(() =>
    firstProd ? [{ key: "l1", productId: firstProd.id, variant: firstProd.variants[0] ?? "", quantity: 1 }] : [],
  );

  // Resync default/valid lines whenever the dialog opens so added/deleted items are never stale
  useEffect(() => {
    if (!open) return;
    const validIds = new Set(sellable.map((p) => p.id));
    setLines((prev) => {
      const kept = prev.filter((l) => validIds.has(l.productId));
      if (kept.length > 0) return kept;
      return firstProd ? [{ key: `l${Date.now()}`, productId: firstProd.id, variant: firstProd.variants[0] ?? "", quantity: 1 }] : [];
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- resync only when dialog opens
  }, [open]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [payment, setPayment] = useState<"PAID" | "UNPAID">("PAID");
  const [saving, setSaving] = useState(false);

  const byId = new Map(sellable.map((p) => [p.id, p]));
  const total = lines.reduce((sum, l) => sum + (byId.get(l.productId)?.price ?? 0) * l.quantity, 0);

  function addLine() {
    if (!firstProd) return;
    setLines((prev) => [
      ...prev,
      { key: `l${Date.now()}-${prev.length}`, productId: firstProd.id, variant: firstProd.variants[0] ?? "", quantity: 1 },
    ]);
  }

  function updateLine(key: string, patch: Partial<Line>) {
    setLines((prev) =>
      prev.map((l) => {
        if (l.key !== key) return l;
        if (patch.productId && patch.productId !== l.productId) {
          const nextProd = byId.get(patch.productId);
          return { ...l, productId: patch.productId, variant: nextProd?.variants[0] ?? "", quantity: 1 };
        }
        return { ...l, ...patch };
      }),
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!lines.length) return void toast.error("Add at least one item.");
    setSaving(true);
    const res = await apiFetch<{ order: Order }>("/api/store/orders", {
      method: "POST",
      body: {
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerNote: customerNote.trim(),
        payment,
        items: lines.map((l) => ({
          productId: l.productId,
          variant: l.variant || null,
          quantity: l.quantity,
        })),
      },
    });
    setSaving(false);
    if (!res.data?.order) return void toast.error(res.error);

    onCreated(
      res.data.order,
      lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
    );
    toast.success(`Order #${res.data.order.orderNumber} recorded`);
    setCustomerName("");
    setCustomerPhone("");
    setCustomerNote("");
    setPayment("PAID");
    setLines(firstProd ? [{ key: `l${Date.now()}`, productId: firstProd.id, variant: firstProd.variants[0] ?? "", quantity: 1 }] : []);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">Add WhatsApp / Counter Order</DialogTitle>
          <DialogDescription>
            Record a direct WhatsApp chat or walk-in sale so today&apos;s revenue and stock stay accurate.
          </DialogDescription>
        </DialogHeader>

        {sellable.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">No in-stock items yet. Add an item first to record a sale.</p>
        ) : (
          <form id="manual-order-form" onSubmit={submit} className="grid gap-4">
            <div className="grid gap-2.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Items</Label>
                <button type="button" onClick={addLine} className="text-xs font-semibold text-primary hover:underline">
                  + Add another item
                </button>
              </div>
              {lines.map((line) => {
                const prod = byId.get(line.productId);
                return (
                  <div key={line.key} className="grid gap-2 rounded-lg border border-border bg-muted/30 p-2.5">
                    <div className="flex items-center gap-2">
                      <select
                        value={line.productId}
                        onChange={(e) => updateLine(line.key, { productId: e.target.value })}
                        className="h-9 min-w-0 flex-1 rounded-md border bg-background px-2 text-sm"
                      >
                        {sellable.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} — {price(p.price)}{p.stock !== null ? ` (${p.stock} left)` : ""}
                          </option>
                        ))}
                      </select>
                      {lines.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setLines((prev) => prev.filter((x) => x.key !== line.key))}
                          className="flex size-9 shrink-0 items-center justify-center rounded-md border text-muted-foreground hover:text-destructive"
                          aria-label="Remove item"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      {prod && prod.variants.length > 0 ? (
                        <select
                          value={line.variant}
                          onChange={(e) => updateLine(line.key, { variant: e.target.value })}
                          className="h-8 rounded-md border bg-background px-2 text-xs"
                        >
                          {prod.variants.map((v) => <option key={v} value={v}>{v}</option>)}
                        </select>
                      ) : <span className="text-xs text-muted-foreground">Standard</span>}
                      <div className="inline-flex items-center rounded-md border bg-background">
                        <button type="button" onClick={() => updateLine(line.key, { quantity: Math.max(1, line.quantity - 1) })} className="flex size-8 items-center justify-center hover:bg-muted" aria-label="Decrease quantity"><Minus className="size-3.5" /></button>
                        <span className="min-w-7 text-center text-xs font-bold tabular-nums">{line.quantity}</span>
                        <button type="button" onClick={() => updateLine(line.key, { quantity: Math.min(prod?.stock ?? 99, line.quantity + 1) })} className="flex size-8 items-center justify-center hover:bg-muted" aria-label="Increase quantity"><Plus className="size-3.5" /></button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="m-name">Customer name (optional)</Label>
                <Input id="m-name" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Walk-in / WhatsApp" maxLength={80} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="m-phone">Phone (optional)</Label>
                <Input id="m-phone" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="98765 43210" maxLength={25} />
              </div>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="m-note">Note (optional)</Label>
              <Textarea id="m-note" rows={2} value={customerNote} onChange={(e) => setCustomerNote(e.target.value)} placeholder="e.g. Paid via UPI at counter" maxLength={280} />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2.5">
              <div className="flex gap-1.5" role="group" aria-label="Payment status">
                {(["PAID", "UNPAID"] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={payment === status}
                    onClick={() => setPayment(status)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${payment === status ? "bg-foreground text-background" : "border bg-background text-muted-foreground"}`}
                  >
                    {status === "PAID" ? "Paid" : "Unpaid"}
                  </button>
                ))}
              </div>
              <div className="text-end tabular-nums">
                <span className="block text-[11px] text-muted-foreground">Total</span>
                <span className="text-lg font-extrabold">{price(total)}</span>
              </div>
            </div>
          </form>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          {sellable.length > 0 && (
            <Button type="submit" form="manual-order-form" disabled={saving}>
              {saving ? "Saving..." : `Record Sale · ${price(total)}`}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

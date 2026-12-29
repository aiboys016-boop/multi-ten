"use client";

import { useEffect, useState } from "react";
import { Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { NativeSelect } from "@/components/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { apiFetch } from "@/lib/client/api-client";

interface StoreCoupon {
  id: string;
  code: string;
  type: "PERCENT" | "FLAT" | string;
  value: number;
  minOrder: number;
  isActive: boolean;
}

/** Per-shop buyer discount codes (e.g. DIWALI10), separate from platform /admin/coupons */
export function OffersTab({ price, canEdit }: { price: (n: number) => string; canEdit: boolean }) {
  const [coupons, setCoupons] = useState<StoreCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState("");
  const [type, setType] = useState<"PERCENT" | "FLAT">("PERCENT");
  const [value, setValue] = useState("10");
  const [minOrder, setMinOrder] = useState("0");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!canEdit) {
      setLoading(false);
      return;
    }
    void apiFetch<{ coupons: StoreCoupon[] }>("/api/store/coupons").then((res) => {
      if (res.data?.coupons) setCoupons(res.data.coupons);
      else if (!res.ok) toast.error(res.error);
      setLoading(false);
    });
  }, [canEdit]);

  async function addCoupon(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await apiFetch<{ coupon: StoreCoupon }>("/api/store/coupons", {
      method: "POST",
      body: { code, type, value: Number(value), minOrder: Number(minOrder) || 0, isActive: true },
    });
    setBusy(false);
    if (!res.data) return void toast.error(res.error);
    setCoupons((prev) => [res.data!.coupon, ...prev]);
    setCode("");
    setValue("10");
    setMinOrder("0");
    toast.success(`Coupon ${res.data.coupon.code} created`);
  }

  async function toggle(c: StoreCoupon, isActive: boolean) {
    const res = await apiFetch<{ coupon: StoreCoupon }>("/api/store/coupons", {
      method: "PATCH",
      body: { id: c.id, isActive },
    });
    if (!res.data) return void toast.error(res.error);
    setCoupons((prev) => prev.map((x) => (x.id === c.id ? res.data!.coupon : x)));
  }

  async function remove(c: StoreCoupon) {
    const res = await apiFetch("/api/store/coupons", { method: "DELETE", body: { id: c.id } });
    if (!res.ok) return void toast.error(res.error);
    setCoupons((prev) => prev.filter((x) => x.id !== c.id));
    toast.success(`Removed ${c.code}`);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,24rem)_1fr]">
      {canEdit && (
        <form onSubmit={addCoupon} className="grid content-start gap-4 rounded-2xl border border-border bg-white p-5">
          <div>
            <h2 className="text-lg font-bold">Create Sale Coupon</h2>
            <p className="text-xs text-muted-foreground">Buyers can apply this code during checkout on your shop link.</p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="cp-code">Code</Label>
            <Input
              id="cp-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))}
              placeholder="DIWALI10"
              maxLength={20}
              required
              className="h-10 font-mono uppercase"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="cp-type">Type</Label>
              <NativeSelect id="cp-type" value={type} onChange={(e) => setType(e.target.value as "PERCENT" | "FLAT")} className="h-10">
                <option value="PERCENT">% Off</option>
                <option value="FLAT">Flat Off</option>
              </NativeSelect>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="cp-val">{type === "PERCENT" ? "Percent (1-90)" : "Amount"}</Label>
              <Input id="cp-val" type="number" min={1} max={type === "PERCENT" ? 90 : 100000} value={value} onChange={(e) => setValue(e.target.value)} required className="h-10" />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="cp-min">Minimum order (optional)</Label>
            <Input id="cp-min" type="number" min={0} max={1000000} value={minOrder} onChange={(e) => setMinOrder(e.target.value)} className="h-10" />
          </div>
          <Button type="submit" disabled={busy} className="h-10 font-semibold">
            {busy ? "Saving..." : "Add Coupon"}
          </Button>
        </form>
      )}

      <div className="grid content-start gap-3">
        <h2 className="text-lg font-bold">Active &amp; Past Coupons ({coupons.length})</h2>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading coupons...</p>
        ) : coupons.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-white px-6 py-10 text-center">
            <Tag className="mx-auto size-6 text-muted-foreground" />
            <p className="mt-2 text-sm font-semibold">No buyer coupons yet</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Create a code like DIWALI10 or SAVE50 to offer sale discounts.</p>
          </div>
        ) : (
          <div className="grid gap-2.5">
            {coupons.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-white px-4 py-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2">
                    <code className="rounded bg-accent px-2 py-0.5 font-mono text-sm font-bold text-primary">{c.code}</code>
                    <span className="text-sm font-semibold">
                      {c.type === "PERCENT" ? `${c.value}% off` : `${price(c.value)} off`}
                    </span>
                  </p>
                  {c.minOrder > 0 && <p className="mt-0.5 text-xs text-muted-foreground">Min order: {price(c.minOrder)}</p>}
                </div>
                {canEdit && (
                  <div className="flex items-center gap-3">
                    <Switch checked={c.isActive} onCheckedChange={(v) => void toggle(c, v)} aria-label={`Toggle ${c.code}`} />
                    <button type="button" onClick={() => void remove(c)} aria-label={`Delete ${c.code}`} className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-destructive">
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { BadgeCheck, MessageCircle, Minus, Package, Plus, Search, ShieldCheck, ShoppingBag, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface StoreProduct {
  id: string;
  name: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  images: string[];
  variants: string[];
  categoryId: string | null;
}

interface StorefrontProps {
  store: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    logoUrl: string | null;
    currency: string;
    whatsappNumber: string;
    categories: { id: string; name: string; slug: string }[];
    products: StoreProduct[];
  };
}

interface CartItem {
  key: string;
  productId: string;
  name: string;
  variant: string | null;
  price: number;
  quantity: number;
}

const sym = (c: string) => (c === "INR" ? "₹" : `${c} `);

export function Storefront({ store }: StorefrontProps) {
  const [query, setQuery] = useState("");
  const [activeCat, setActiveCat] = useState<string>("all");
  const [selectedVariant, setSelectedVariant] = useState<Record<string, string>>({});
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [placing, setPlacing] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return store.products.filter((p) => {
      if (activeCat !== "all" && p.categoryId !== activeCat) return false;
      if (q && !`${p.name} ${p.description || ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [store.products, activeCat, query]);

  const totalItems = cart.reduce((s, i) => s + i.quantity, 0);
  const totalAmount = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  function addToCart(p: StoreProduct) {
    const variant = p.variants.length ? selectedVariant[p.id] ?? p.variants[0]! : null;
    const key = `${p.id}::${variant ?? ""}`;
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.key === key);
      if (idx >= 0) {
        return prev.map((i, k) => (k === idx ? { ...i, quantity: Math.min(99, i.quantity + 1) } : i));
      }
      return [...prev, { key, productId: p.id, name: p.name, variant, price: p.price, quantity: 1 }];
    });
  }

  function changeQty(key: string, delta: number) {
    setCart((prev) =>
      prev
        .map((i) => (i.key === key ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0),
    );
  }

  function itemQty(p: StoreProduct) {
    const variant = p.variants.length ? selectedVariant[p.id] ?? p.variants[0]! : null;
    return cart.find((i) => i.key === `${p.id}::${variant ?? ""}`)?.quantity ?? 0;
  }

  async function checkout(e: React.FormEvent) {
    e.preventDefault();
    if (!cart.length) return;
    setPlacing(true);
    try {
      const res = await fetch(`/api/public/store/${encodeURIComponent(store.slug)}/order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim() || undefined,
          customerPhone: customerPhone.trim() || undefined,
          customerNote: customerNote.trim() || undefined,
          items: cart.map((i) => ({ productId: i.productId, variant: i.variant, quantity: i.quantity })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Order failed");
      toast.success(`Order #${json.orderNumber} ready! Opening WhatsApp...`);
      setCart([]);
      setCartOpen(false);
      window.open(json.whatsappUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not place order");
    } finally {
      setPlacing(false);
    }
  }

  return (
    <div className="min-h-screen bg-muted/25 pb-28">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          {store.logoUrl ? (
            <img src={store.logoUrl} alt={store.name} className="size-11 rounded-xl border object-cover" />
          ) : (
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-lg font-bold text-primary-foreground">
              {store.name.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="flex items-center gap-1.5 truncate text-base font-extrabold tracking-tight sm:text-lg">
              <span className="truncate">{store.name}</span>
              <BadgeCheck className="size-4 shrink-0 text-emerald-600" aria-label="Verified store" />
            </h1>
            {store.description && <p className="truncate text-xs text-muted-foreground">{store.description}</p>}
          </div>
          <a
            href={`https://wa.me/${store.whatsappNumber}`}
            target="_blank"
            rel="noreferrer"
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <MessageCircle className="size-3.5" />
            <span className="hidden sm:inline">Chat</span>
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-4 px-4 pt-4">
        {/* Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search in ${store.name}...`} className="bg-background ps-9" />
        </div>

        {/* Category pills */}
        {store.categories.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setActiveCat("all")}
              className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors", activeCat === "all" ? "bg-foreground text-background" : "border bg-background text-muted-foreground")}
            >
              All ({store.products.length})
            </button>
            {store.categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveCat(c.id)}
                className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors", activeCat === c.id ? "bg-foreground text-background" : "border bg-background text-muted-foreground")}
              >
                {c.name}
              </button>
            ))}
          </div>
        )}

        {/* Product Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-xl border bg-background py-16 text-center text-sm text-muted-foreground">No items found.</div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {filtered.map((p) => {
              const qty = itemQty(p);
              const activeVar = p.variants.length ? selectedVariant[p.id] ?? p.variants[0]! : null;
              const off = p.compareAtPrice && p.compareAtPrice > p.price ? Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100) : 0;
              return (
                <div key={p.id} className="group flex flex-col overflow-hidden rounded-2xl border bg-card shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <div className="relative aspect-[4/5] overflow-hidden bg-muted">
                    {p.images[0] ? (
                      <img src={p.images[0]} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-muted-foreground"><Package className="size-8" /></div>
                    )}
                    {off > 0 && (
                      <span className="absolute start-2.5 top-2.5 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-white shadow-xs">{off}% OFF</span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-2.5 p-3.5">
                    <div>
                      <h2 className="line-clamp-2 text-[14px] font-semibold leading-snug tracking-tight">{p.name}</h2>
                      {p.description && <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{p.description}</p>}
                    </div>

                    {p.variants.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {p.variants.map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => setSelectedVariant((prev) => ({ ...prev, [p.id]: v }))}
                            className={cn(
                              "rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors",
                              activeVar === v ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-foreground/30",
                            )}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="mt-auto flex items-center justify-between gap-2 pt-1.5">
                      <div className="tabular-nums">
                        <span className="text-[15px] font-extrabold text-foreground">{sym(store.currency)}{p.price.toLocaleString("en-IN")}</span>
                        {p.compareAtPrice && p.compareAtPrice > p.price && (
                          <span className="ms-1.5 text-xs text-muted-foreground line-through">{sym(store.currency)}{p.compareAtPrice.toLocaleString("en-IN")}</span>
                        )}
                      </div>
                      {qty === 0 ? (
                        <Button size="sm" className="h-9 rounded-lg px-3 text-xs font-semibold" onClick={() => addToCart(p)}>
                          <Plus className="size-3.5" /> Add
                        </Button>
                      ) : (
                        <div className="flex h-9 items-center gap-1 rounded-lg border border-primary/30 bg-primary/5 px-1">
                          <button type="button" onClick={() => changeQty(`${p.id}::${activeVar ?? ""}`, -1)} className="p-1.5 text-primary" aria-label="Decrease quantity"><Minus className="size-3.5" /></button>
                          <span className="min-w-5 text-center text-xs font-bold tabular-nums">{qty}</span>
                          <button type="button" onClick={() => changeQty(`${p.id}::${activeVar ?? ""}`, 1)} className="p-1.5 text-primary" aria-label="Increase quantity"><Plus className="size-3.5" /></button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Trust Footer */}
      <footer className="mx-auto mt-10 flex max-w-5xl flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t px-4 py-6 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-4 text-emerald-600" /> Verified WhatsApp Store</span>
        <span className="inline-flex items-center gap-1.5"><Sparkles className="size-4 text-emerald-600" /> Direct Chat Ordering</span>
        <span className="inline-flex items-center gap-1.5"><MessageCircle className="size-4 text-emerald-600" /> Zero Hidden Charges</span>
      </footer>

      {/* Sticky Bottom Cart Bar */}
      {totalItems > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 p-3 backdrop-blur">
          <div className="mx-auto max-w-5xl">
            <Button onClick={() => setCartOpen(true)} className="flex h-12 w-full items-center justify-between rounded-xl bg-emerald-600 px-4 text-white hover:bg-emerald-700">
              <span className="flex items-center gap-2 text-sm font-semibold">
                <ShoppingBag className="size-4" />
                {totalItems} {totalItems === 1 ? "item" : "items"} · {sym(store.currency)}{totalAmount.toLocaleString("en-IN")}
              </span>
              <span className="text-sm font-bold">Order on WhatsApp →</span>
            </Button>
          </div>
        </div>
      )}

      {/* Checkout Sheet */}
      <Sheet open={cartOpen} onOpenChange={setCartOpen}>
        <SheetContent side="right" className="flex w-full flex-col sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Your Order ({totalItems})</SheetTitle>
          </SheetHeader>
          <div className="flex-1 space-y-3 overflow-y-auto py-4">
            {cart.map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-2 rounded-lg border p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{item.name}</p>
                  {item.variant && <p className="text-xs text-muted-foreground">{item.variant}</p>}
                  <p className="text-xs font-medium text-primary">{sym(store.currency)}{item.price * item.quantity}</p>
                </div>
                <div className="flex items-center gap-1 rounded-md border px-1">
                  <button type="button" onClick={() => changeQty(item.key, -1)} className="p-1"><Minus className="size-3.5" /></button>
                  <span className="min-w-5 text-center text-xs font-bold">{item.quantity}</span>
                  <button type="button" onClick={() => changeQty(item.key, 1)} className="p-1"><Plus className="size-3.5" /></button>
                </div>
                <button type="button" onClick={() => changeQty(item.key, -item.quantity)} className="text-muted-foreground hover:text-destructive"><X className="size-4" /></button>
              </div>
            ))}

            <form id="wa-checkout" onSubmit={checkout} className="space-y-3 border-t pt-4">
              <div><Label htmlFor="c-name">Your Name</Label><Input id="c-name" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Rahul Sharma" required /></div>
              <div><Label htmlFor="c-phone">WhatsApp Number</Label><Input id="c-phone" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="9876543210" required /></div>
              <div><Label htmlFor="c-note">Address / Delivery Note (optional)</Label><Textarea id="c-note" value={customerNote} onChange={(e) => setCustomerNote(e.target.value)} rows={2} placeholder="House no., landmark..." /></div>
            </form>
          </div>
          <div className="border-t pt-3">
            <div className="mb-3 flex items-center justify-between text-base font-bold">
              <span>Total</span>
              <span>{sym(store.currency)}{totalAmount.toLocaleString("en-IN")}</span>
            </div>
            <Button form="wa-checkout" type="submit" disabled={placing || !cart.length} className="h-11 w-full bg-emerald-600 text-white hover:bg-emerald-700">
              <MessageCircle className="size-4" />
              {placing ? "Creating order..." : "Send Order on WhatsApp"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

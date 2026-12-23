"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Package, Plus, ShoppingBag, Settings2, Trash2, Store as StoreIcon } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface Category {
  id: string;
  name: string;
  slug: string;
  _count?: { products: number };
}
interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  images: string[];
  variants: string[];
  isAvailable: boolean;
  categoryId: string | null;
  category: { id: string; name: string } | null;
}
interface Order {
  id: string;
  orderNumber: number;
  totalAmount: number;
  status: "PENDING" | "SENT_TO_WHATSAPP" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
  customerName: string | null;
  customerPhone: string | null;
  customerNote: string | null;
  createdAt: string;
  items: { id: string; quantity: number; price: number; variant: string | null; product: { name: string } }[];
}
interface StoreData {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  whatsappNumber: string;
  currency: string;
  logoUrl: string | null;
  coverUrl: string | null;
  isActive: boolean;
  categories: Category[];
  products: Product[];
  orders: Order[];
}

const sym = (c: string) => (c === "INR" ? "₹" : `${c} `);

export function StoreDashboard({
  initialStore,
  orgName,
  orgSlug,
  canEdit,
}: {
  initialStore: StoreData | null;
  orgName: string;
  orgSlug: string;
  canEdit: boolean;
}) {
  const [store, setStore] = useState<StoreData | null>(initialStore);
  const [tab, setTab] = useState<"products" | "orders" | "settings">(initialStore ? "products" : "settings");
  const [copied, setCopied] = useState(false);

  // Settings form
  const [name, setName] = useState(initialStore?.name ?? orgName);
  const [slug, setSlug] = useState(initialStore?.slug ?? orgSlug.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
  const [description, setDescription] = useState(initialStore?.description ?? "");
  const [whatsappNumber, setWhatsappNumber] = useState(initialStore?.whatsappNumber ?? "91");
  const [currency, setCurrency] = useState(initialStore?.currency ?? "INR");
  const [logoUrl, setLogoUrl] = useState(initialStore?.logoUrl ?? "");
  const [savingSettings, setSavingSettings] = useState(false);

  // Category form
  const [catName, setCatName] = useState("");
  const [addingCat, setAddingCat] = useState(false);

  // Product form
  const [pName, setPName] = useState("");
  const [pPrice, setPPrice] = useState("");
  const [pCompare, setPCompare] = useState("");
  const [pDesc, setPDesc] = useState("");
  const [pImage, setPImage] = useState("");
  const [pVariants, setPVariants] = useState("");
  const [pCat, setPCat] = useState("");
  const [addingProduct, setAddingProduct] = useState(false);

  const storeUrl = typeof window !== "undefined" && store ? `${window.location.origin}/store/${store.slug}` : store ? `/store/${store.slug}` : "";

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch("/api/store", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, slug, description, whatsappNumber, currency, logoUrl: logoUrl || null, isActive: true }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || json.error || "Could not save store");
      setStore((prev) => ({
        ...json.store,
        categories: prev?.categories ?? [],
        products: prev?.products ?? [],
        orders: prev?.orders ?? [],
      }));
      toast.success("Store saved! Your link is live.");
      setTab("products");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSavingSettings(false);
    }
  }

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!catName.trim()) return;
    setAddingCat(true);
    try {
      const res = await fetch("/api/store/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: catName.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || json.error || "Failed");
      setStore((prev) => prev && { ...prev, categories: [...prev.categories.filter((c) => c.id !== json.category.id), json.category] });
      setCatName("");
      toast.success("Category added");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setAddingCat(false);
    }
  }

  async function deleteCategory(id: string) {
    await fetch(`/api/store/categories?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setStore((prev) => prev && { ...prev, categories: prev.categories.filter((c) => c.id !== id) });
    toast.success("Category removed");
  }

  async function addProduct(e: React.FormEvent) {
    e.preventDefault();
    setAddingProduct(true);
    try {
      const variants = pVariants.split(",").map((s) => s.trim()).filter(Boolean);
      const images = pImage.trim() ? [pImage.trim()] : [];
      const res = await fetch("/api/store/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: pName.trim(),
          price: Number(pPrice),
          compareAtPrice: pCompare ? Number(pCompare) : null,
          description: pDesc.trim() || null,
          categoryId: pCat || null,
          images,
          variants,
          isAvailable: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || json.error || "Failed to add product");
      setStore((prev) => prev && { ...prev, products: [json.product, ...prev.products] });
      setPName(""); setPPrice(""); setPCompare(""); setPDesc(""); setPImage(""); setPVariants("");
      toast.success("Product added to your store!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setAddingProduct(false);
    }
  }

  async function toggleAvailability(p: Product) {
    const res = await fetch("/api/store/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id, isAvailable: !p.isAvailable }),
    });
    if (res.ok) {
      const json = await res.json();
      setStore((prev) => prev && { ...prev, products: prev.products.map((x) => (x.id === p.id ? json.product : x)) });
    }
  }

  async function deleteProduct(id: string) {
    await fetch(`/api/store/products?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setStore((prev) => prev && { ...prev, products: prev.products.filter((x) => x.id !== id) });
    toast.success("Product deleted");
  }

  async function updateOrderStatus(id: string, status: Order["status"]) {
    const res = await fetch("/api/store/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      const json = await res.json();
      setStore((prev) => prev && { ...prev, orders: prev.orders.map((o) => (o.id === id ? json.order : o)) });
      toast.success(`Order marked ${status}`);
    }
  }

  function copyLink() {
    if (!storeUrl) return;
    navigator.clipboard.writeText(storeUrl);
    setCopied(true);
    toast.success("Store link copied!");
    setTimeout(() => setCopied(false), 1800);
  }

  const totalRevenue = (store?.orders ?? []).filter((o) => o.status !== "CANCELLED").reduce((s, o) => s + o.totalAmount, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <StoreIcon className="size-6 text-primary" />
            Mini Digital Store
          </h1>
          <p className="text-sm text-muted-foreground">Share one link on WhatsApp — customers browse & send orders directly to your chat.</p>
        </div>
        {store && (
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={copyLink}>
              {copied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
              {copied ? "Copied!" : "Copy Link"}
            </Button>
            <a
              href={`/store/${store.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <ExternalLink className="size-4" />
              Open Live Store
            </a>
          </div>
        )}
      </div>

      {/* KPIs */}
      {store && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Card className="border-border/80 shadow-xs"><CardContent className="p-4"><p className="text-xs font-medium text-muted-foreground">Products</p><p className="mt-1 text-2xl font-extrabold tabular-nums tracking-tight">{store.products.length}</p></CardContent></Card>
          <Card className="border-border/80 shadow-xs"><CardContent className="p-4"><p className="text-xs font-medium text-muted-foreground">Categories</p><p className="mt-1 text-2xl font-extrabold tabular-nums tracking-tight">{store.categories.length}</p></CardContent></Card>
          <Card className="border-border/80 shadow-xs"><CardContent className="p-4"><p className="text-xs font-medium text-muted-foreground">Orders</p><p className="mt-1 text-2xl font-extrabold tabular-nums tracking-tight">{store.orders.length}</p></CardContent></Card>
          <Card className="border-primary/20 bg-primary/5 shadow-xs"><CardContent className="p-4"><p className="text-xs font-medium text-primary">Order Value</p><p className="mt-1 text-2xl font-extrabold tabular-nums tracking-tight text-primary">{sym(store.currency)}{totalRevenue.toLocaleString("en-IN")}</p></CardContent></Card>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto border-b pb-2">
        {[
          { id: "products" as const, label: "Products & Categories", icon: Package, disabled: !store },
          { id: "orders" as const, label: `Orders (${store?.orders.length ?? 0})`, icon: ShoppingBag, disabled: !store },
          { id: "settings" as const, label: "Store Setup", icon: Settings2, disabled: false },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              disabled={item.disabled}
              onClick={() => setTab(item.id)}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium transition-colors",
                tab === item.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
                item.disabled && "cursor-not-allowed opacity-40",
              )}
            >
              <Icon className="size-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Settings Tab */}
      {tab === "settings" && (
        <Card>
          <CardHeader>
            <CardTitle>{store ? "Store Settings" : "Launch Your WhatsApp Store"}</CardTitle>
            <CardDescription>Your public customer link will be <code>/store/{slug || "your-shop"}</code></CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveSettings} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="st-name">Shop Name</Label>
                <Input id="st-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Sharma Shoes" required disabled={!canEdit} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="st-slug">Store URL Slug</Label>
                <Input id="st-slug" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} placeholder="sharma-shoes" required disabled={!canEdit} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="st-wa">WhatsApp Number (with country code)</Label>
                <Input id="st-wa" value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value)} placeholder="919876543210" required disabled={!canEdit} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="st-cur">Currency</Label>
                <Input id="st-cur" value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} maxLength={3} required disabled={!canEdit} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="st-logo">Logo Image URL (optional)</Label>
                <Input id="st-logo" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="https://..." disabled={!canEdit} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="st-desc">Short Description</Label>
                <Textarea id="st-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Fresh collection, same-day delivery!" rows={2} disabled={!canEdit} />
              </div>
              {canEdit && (
                <div className="sm:col-span-2">
                  <Button type="submit" disabled={savingSettings}>{savingSettings ? "Saving..." : store ? "Save Store Settings" : "Launch My Store"}</Button>
                </div>
              )}
            </form>
          </CardContent>
        </Card>
      )}

      {/* Products & Categories Tab */}
      {tab === "products" && store && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-1">
            {canEdit && (
              <Card>
                <CardHeader><CardTitle className="text-base">Add Product / Service</CardTitle></CardHeader>
                <CardContent>
                  <form onSubmit={addProduct} className="space-y-3">
                    <div><Label htmlFor="p-name">Name</Label><Input id="p-name" value={pName} onChange={(e) => setPName(e.target.value)} placeholder="Black Running Shoes" required /></div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><Label htmlFor="p-price">Price ({sym(store.currency)})</Label><Input id="p-price" type="number" min={1} value={pPrice} onChange={(e) => setPPrice(e.target.value)} placeholder="999" required /></div>
                      <div><Label htmlFor="p-cmp">MRP (optional)</Label><Input id="p-cmp" type="number" min={0} value={pCompare} onChange={(e) => setPCompare(e.target.value)} placeholder="1499" /></div>
                    </div>
                    <div>
                      <Label htmlFor="p-cat">Category</Label>
                      <select id="p-cat" value={pCat} onChange={(e) => setPCat(e.target.value)} className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm">
                        <option value="">Uncategorized</option>
                        {store.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>
                    <div><Label htmlFor="p-var">Sizes / Variants (comma separated)</Label><Input id="p-var" value={pVariants} onChange={(e) => setPVariants(e.target.value)} placeholder="UK 7, UK 8, UK 9" /></div>
                    <div><Label htmlFor="p-img">Image URL (optional)</Label><Input id="p-img" value={pImage} onChange={(e) => setPImage(e.target.value)} placeholder="https://..." /></div>
                    <div><Label htmlFor="p-desc">Description</Label><Textarea id="p-desc" value={pDesc} onChange={(e) => setPDesc(e.target.value)} rows={2} placeholder="Comfortable daily wear..." /></div>
                    <Button type="submit" className="w-full" disabled={addingProduct}><Plus className="size-4" />{addingProduct ? "Adding..." : "Add Product"}</Button>
                  </form>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader><CardTitle className="text-base">Categories</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {canEdit && (
                  <form onSubmit={addCategory} className="flex gap-2">
                    <Input value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="e.g. Sneakers, Bridal" />
                    <Button type="submit" size="sm" disabled={addingCat}>Add</Button>
                  </form>
                )}
                <div className="flex flex-wrap gap-2">
                  {store.categories.length === 0 && <p className="text-xs text-muted-foreground">No categories yet.</p>}
                  {store.categories.map((c) => (
                    <Badge key={c.id} variant="secondary" className="flex items-center gap-1.5 py-1">
                      {c.name}
                      {canEdit && (
                        <button type="button" onClick={() => deleteCategory(c.id)} className="hover:text-destructive" aria-label={`Delete ${c.name}`}>×</button>
                      )}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-2">
            {store.products.length === 0 ? (
              <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No products added yet. Add your first item on the left to go live!</CardContent></Card>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {store.products.map((p) => (
                  <Card key={p.id} className={cn(!p.isAvailable && "opacity-60")}>
                    <CardContent className="flex gap-3 p-3">
                      <div className="size-20 shrink-0 overflow-hidden rounded-md bg-muted">
                        {p.images[0] ? (
                          <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-muted-foreground"><Package className="size-6" /></div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="truncate text-sm font-semibold">{p.name}</h3>
                          {canEdit && (
                            <button type="button" onClick={() => deleteProduct(p.id)} className="text-muted-foreground hover:text-destructive" aria-label="Delete product"><Trash2 className="size-4" /></button>
                          )}
                        </div>
                        <p className="text-sm font-bold text-primary">
                          {sym(store.currency)}{p.price.toLocaleString("en-IN")}
                          {p.compareAtPrice ? <span className="ms-1.5 text-xs font-normal text-muted-foreground line-through">{sym(store.currency)}{p.compareAtPrice.toLocaleString("en-IN")}</span> : null}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {p.category && <Badge variant="outline" className="text-[11px]">{p.category.name}</Badge>}
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => toggleAvailability(p)}
                              className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", p.isAvailable ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-muted text-muted-foreground")}
                            >
                              {p.isAvailable ? "In Stock" : "Out of Stock"}
                            </button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Orders Tab */}
      {tab === "orders" && store && (
        <div className="space-y-3">
          {store.orders.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No store orders yet. Share your link on WhatsApp to start receiving orders!</CardContent></Card>
          ) : (
            store.orders.map((o) => (
              <Card key={o.id}>
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">Order #{o.orderNumber}</span>
                      <Badge variant={o.status === "COMPLETED" ? "default" : o.status === "CANCELLED" ? "destructive" : "secondary"}>{o.status}</Badge>
                      <span className="text-sm font-bold text-primary">{sym(store.currency)}{o.totalAmount.toLocaleString("en-IN")}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {o.customerName || "Guest"} {o.customerPhone ? `· ${o.customerPhone}` : ""} · {new Date(o.createdAt).toLocaleString("en-IN")}
                    </p>
                    <p className="text-xs">{o.items.map((i) => `${i.product.name}${i.variant ? ` (${i.variant})` : ""} × ${i.quantity}`).join(", ")}</p>
                    {o.customerNote && <p className="text-xs italic text-muted-foreground">Note: {o.customerNote}</p>}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(["CONFIRMED", "COMPLETED", "CANCELLED"] as const).map((st) => (
                      <Button key={st} size="sm" variant={o.status === st ? "default" : "outline"} onClick={() => updateOrderStatus(o.id, st)}>
                        {st === "CONFIRMED" ? "Confirm" : st === "COMPLETED" ? "Complete" : "Cancel"}
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
}

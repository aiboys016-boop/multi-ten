"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { useTranslations } from "next-intl";
import { ExternalLink, QrCode } from "lucide-react";
import { toast } from "sonner";
import { isMove } from "@/components/store/customer-orders";
import { Signboard } from "@/components/store/signboard";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { apiFetch } from "@/lib/client/api-client";
import { useRealtime } from "@/lib/client/realtime";
import { formatPrice } from "@/lib/store/format";
import { chatLink } from "@/lib/store/order-text";
import { cn } from "@/lib/utils";
import { OrdersCounter } from "./orders-counter";
import { KiranaAdd } from "./kirana-add";
import { ProductForm } from "./product-form";
import { ProductShelf } from "./product-shelf";
import { ShareShop } from "./share-shop";
import { ShopSetup, type SettingsInput } from "./shop-setup";
import type { Category, Order, OrderPayment, OrderStatus, Product, StoreData, StoreSettings } from "./types";

type Tab = "orders" | "products" | "setup";
type Pending = { kind: "product" | "category"; id: string; name: string };

const isNew = (o: Order) => o.status === "PENDING" || o.status === "SENT_TO_WHATSAPP";
const worth = (o: Order) => (o.status === "CANCELLED" ? 0 : o.totalAmount);

/** Slips slide from one pile to the next, where the browser can */
function slide(update: () => void) {
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return update();
  document.startViewTransition(() => flushSync(update));
}

export function StoreDashboard({ initialStore, orgName, orgSlug, canEdit }: { initialStore: StoreData | null; orgName: string; orgSlug: string; canEdit: boolean }) {
  const t = useTranslations("counter");
  const [store, setStore] = useState<StoreData | null>(initialStore);
  // Orders waiting: that is what the shopkeeper came for
  const [tab, setTab] = useState<Tab>(!initialStore ? "setup" : initialStore.orders.some(isNew) || !canEdit ? "orders" : "products");
  const [adding, setAdding] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [kirana, setKirana] = useState(false);
  const [deleting, setDeleting] = useState<Pending | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const price = (amount: number) => formatPrice(amount, store?.currency ?? "INR");

  // An order placed right now drops onto the counter (the pop-up comes from the app shell)
  const reload = async () => {
    const res = await apiFetch<{ store: StoreData | null }>("/api/store");
    if (res.data?.store) setStore(res.data.store);
  };
  useRealtime("store.order", reload);
  // Confirmed or delivered from a chat, a contact page or another phone
  useRealtime("store.order_moved", reload);

  async function put(input: Omit<SettingsInput, "language" | "upiId" | "upiBusiness"> & Partial<SettingsInput> & { isActive?: boolean }) {
    const res = await apiFetch<{ store: StoreSettings }>("/api/store", { method: "PUT", body: { ...input, logoUrl: input.logoUrl || null } });
    if (!res.data) {
      toast.error(res.error);
      return null;
    }
    const saved = res.data.store;
    setStore((prev) => ({ ...(prev ?? { categories: [], products: [], orders: [], orderCount: 0, orderValue: 0 }), ...saved }));
    return saved;
  }

  async function saveSettings(input: SettingsInput) {
    const first = !store;
    const saved = await put(input);
    if (saved) {
      toast.success(t(first ? "shopOpened" : "shopSaved"));
      if (first) {
        setTab("products");
        setAdding(true);
      }
    }
    return saved;
  }

  async function setOpen(isActive: boolean) {
    if (!store) return;
    setSwitching(true);
    const { name, slug, description, whatsappNumber, currency, logoUrl, boardColor } = store;
    const saved = await put({ name, slug, description, whatsappNumber, currency, logoUrl, boardColor, isActive });
    setSwitching(false);
    if (saved) toast.success(t(isActive ? "shutterUp" : "shutterDown"));
  }

  async function addCategory(name: string) {
    const res = await apiFetch<{ category: Category }>("/api/store/categories", { body: { name } });
    if (!res.data) {
      toast.error(res.error);
      return false;
    }
    const { category } = res.data;
    setStore((prev) => prev && { ...prev, categories: [...prev.categories.filter((c) => c.id !== category.id), category] });
    return true;
  }

  const replaceProduct = (product: Product) => setStore((prev) => prev && { ...prev, products: prev.products.map((x) => (x.id === product.id ? product : x)) });

  async function patchProduct(p: Product, change: { price?: number; isAvailable?: boolean; stock?: number | null }) {
    // The switch and the counter move at once and go back if saving fails
    if (change.isAvailable !== undefined || change.stock !== undefined) replaceProduct({ ...p, ...change });
    const res = await apiFetch<{ product: Product }>("/api/store/products", { method: "PATCH", body: { id: p.id, ...change } });
    if (!res.data) {
      replaceProduct(p);
      toast.error(res.error);
      return false;
    }
    replaceProduct(res.data.product);
    toast.success(
      change.price !== undefined
        ? t("nowCosts", { name: p.name, price: price(res.data.product.price) })
        : change.stock !== undefined
          ? t("stockNow", { name: p.name, count: res.data.product.stock ?? 0 })
          : t(change.isAvailable ? "backOnShelf" : "offShelf", { name: p.name }),
    );
    return true;
  }

  async function confirmDelete() {
    if (!deleting) return;
    const { kind, id, name: deleted } = deleting;
    setDeleteBusy(true);
    const res = await apiFetch(`/api/store/${kind === "product" ? "products" : "categories"}?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setDeleteBusy(false);
    if (!res.ok) return void toast.error(res.error);
    setStore((prev) => {
      if (!prev) return prev;
      if (kind === "product") return { ...prev, products: prev.products.filter((x) => x.id !== id) };
      return { ...prev, categories: prev.categories.filter((c) => c.id !== id), products: prev.products.map((p) => (p.categoryId === id ? { ...p, categoryId: null, category: null } : p)) };
    });
    setDeleting(null);
    toast.success(t("deleted", { name: deleted }));
  }

  async function moveOrder(o: Order, status: OrderStatus, undo = false) {
    const res = await apiFetch<{ order: Order }>("/api/store/orders", { method: "PATCH", body: { id: o.id, status } });
    if (!res.data) return void toast.error(res.error);
    const { order } = res.data;
    slide(() => setStore((prev) => prev && { ...prev, orders: prev.orders.map((x) => (x.id === o.id ? order : x)), orderValue: prev.orderValue + worth(order) - worth(o) }));
    if (undo || !store || !isMove(status)) return;
    toast.success(t(`moved.${status}`, { number: o.orderNumber }), {
      duration: 8000,
      action: { label: t("undo"), onClick: () => void moveOrder(order, o.status, true) },
      ...(order.customerPhone && status !== "COMPLETED"
        ? { description: <a className="font-semibold underline underline-offset-4" href={chatLink(order, store, window.location.origin)} target="_blank" rel="noreferrer">{t("tell", { name: order.customerName?.split(" ")[0] || t("theCustomer") })}</a> }
        : {}),
    });
  }

  async function payOrder(o: Order, payment: OrderPayment, undo = false) {
    const res = await apiFetch<{ order: Order }>("/api/store/orders", { method: "PATCH", body: { id: o.id, payment } });
    if (!res.data) return void toast.error(res.error);
    const { order } = res.data;
    setStore((prev) => prev && { ...prev, orders: prev.orders.map((x) => (x.id === o.id ? order : x)) });
    if (undo) return;
    toast.success(t(payment === "PAID" ? "payment.markedPaid" : "payment.markedUnpaid", { number: o.orderNumber }), { duration: 8000, action: { label: t("undo"), onClick: () => void payOrder(order, o.payment, true) } });
  }

  const waiting = store?.orders.filter(isNew).length ?? 0;
  const tabs: { id: Tab; label: string; badge?: number }[] = [
    { id: "orders", label: t("orders"), badge: waiting },
    { id: "products", label: t("products") },
    { id: "setup", label: t("setup") },
  ];

  return (
    <div className="grid gap-6">
      {store ? (
        <header className="overflow-hidden rounded-md">
          <Signboard name={store.name} color={store.boardColor} as="h1" size="sm" />
          {/* The shutter is the shop's state: rolled up when open, down when closed */}
          <div className={cn("shutter transition-[height] duration-500 ease-in-out motion-reduce:transition-none", store.isActive ? "h-3" : "h-20")} aria-hidden />
          <div className="shutter-foot" aria-hidden />
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-x-2 border-b-2 bg-card px-4 py-3">
            <label className="flex items-center gap-3">
              <Switch checked={store.isActive} disabled={!canEdit || switching} onCheckedChange={setOpen} aria-label={t("shopIsOpen")} />
              <span className="text-lg font-bold">{store.isActive ? t("open") : t("closed")}</span>
            </label>
            <p className="text-base text-muted-foreground">
              {t.rich("worth", { count: store.orderCount, b: (c) => <strong className="text-foreground tabular-nums">{c}</strong>, v: () => <strong className="text-foreground tabular-nums">{price(store.orderValue)}</strong> })}
            </p>
            <div className="flex gap-2 max-sm:w-full sm:ms-auto">
              <Button className="h-11 text-base max-sm:flex-1" onClick={() => setSharing(true)}><QrCode className="size-5" /> {t("share")}</Button>
              <a href={`/store/${store.slug}`} target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: "outline" }), "h-11 text-base max-sm:flex-1")}><ExternalLink className="size-4" /> {t("see")}</a>
            </div>
          </div>
        </header>
      ) : (
        <header>
          <h1 className="text-3xl font-semibold">{t("putUp")}</h1>
          <p className="mt-1 text-lg text-muted-foreground">{t("putUpText")}</p>
        </header>
      )}

      {store && (
        <div className="flex gap-6 border-b-2" role="group" aria-label={t("sections")}>
          {tabs.map((x) => (
            <button key={x.id} type="button" aria-pressed={tab === x.id} onClick={() => setTab(x.id)} className={cn("-mb-0.5 flex h-11 items-center gap-2 border-b-4 text-lg font-bold transition-colors", tab === x.id ? "border-primary" : "border-transparent text-muted-foreground hover:text-foreground")}>
              {x.label}
              {!!x.badge && <span className="min-w-6 rounded-full bg-[#c4202f] px-1.5 text-center text-sm leading-6 text-white tabular-nums">{x.badge}<span className="sr-only"> {t("badgeNew")}</span></span>}
            </button>
          ))}
        </div>
      )}

      {tab === "orders" && store && <OrdersCounter orders={store.orders} orderCount={store.orderCount} shop={store} price={price} onMove={moveOrder} onPay={payOrder} />}
      {tab === "products" && store && (
        <ProductShelf
          products={store.products}
          categories={store.categories}
          price={price}
          currency={store.currency}
          canEdit={canEdit}
          onAdd={() => setAdding(true)}
          onKirana={() => setKirana(true)}
          onEdit={setEditing}
          onDelete={(p) => setDeleting({ kind: "product", id: p.id, name: p.name })}
          onDeleteCategory={(c) => setDeleting({ kind: "category", id: c.id, name: c.name })}
          onAddCategory={addCategory}
          onPatch={patchProduct}
        />
      )}
      {tab === "setup" && <ShopSetup store={store} defaults={{ name: orgName, slug: orgSlug.toLowerCase().replace(/[^a-z0-9-]/g, "-") }} products={store?.products ?? []} price={price} canEdit={canEdit} onSave={saveSettings} />}

      <Sheet open={adding || !!editing} onOpenChange={(open) => { if (!open) { setAdding(false); setEditing(null); } }}>
        <SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
          <SheetHeader className="border-b"><SheetTitle className="text-xl font-bold">{editing ? t("product.edit") : t("product.add")}</SheetTitle></SheetHeader>
          <div className="flex-1 overflow-y-auto p-4">
            {store && (editing ? (
              <ProductForm key={editing.id} product={editing} categories={store.categories} currency={store.currency} onSaved={(product) => { replaceProduct(product); setEditing(null); }} />
            ) : adding ? (
              <ProductForm categories={store.categories} currency={store.currency} onDone={() => setAdding(false)} onSaved={(product) => setStore((prev) => prev && { ...prev, products: [product, ...prev.products] })} />
            ) : null)}
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={kirana} onOpenChange={setKirana}>
        <SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
          <SheetHeader className="border-b"><SheetTitle className="text-xl font-bold">{t("kirana.title")}</SheetTitle></SheetHeader>
          <div className="flex-1 overflow-y-auto p-4">
            {store && (
              <KiranaAdd
                products={store.products}
                categories={store.categories}
                language={store.language}
                price={price}
                onAdded={(made) => {
                  setStore((prev) => prev && { ...prev, products: [...made, ...prev.products] });
                  setKirana(false);
                }}
              />
            )}
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={sharing} onOpenChange={setSharing}>
        <SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
          <SheetHeader className="border-b"><SheetTitle className="text-xl font-bold">{t("shareShop.title")}</SheetTitle></SheetHeader>
          {store && sharing && <ShareShop name={store.name} color={store.boardColor} url={`${window.location.origin}/store/${store.slug}`} />}
        </SheetContent>
      </Sheet>

      <Dialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">{t("remove.title", { name: deleting?.name ?? "" })}</DialogTitle>
            <DialogDescription className="text-base">
              {t(deleting?.kind === "product" ? "remove.product" : "remove.category")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" className="h-10" onClick={() => setDeleting(null)}>{t("remove.keep")}</Button>
            <Button variant="destructive" className="h-10" disabled={deleteBusy} onClick={confirmDelete}>{deleteBusy ? t("remove.deleting") : t("remove.delete")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

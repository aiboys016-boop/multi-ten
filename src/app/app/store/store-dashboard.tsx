"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Check, Copy, ExternalLink, QrCode } from "lucide-react";
import { toast } from "sonner";
import { isMove } from "@/components/store/customer-orders";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { apiFetch } from "@/lib/client/api-client";
import { useCopy } from "@/lib/client/copy";
import { useRealtime } from "@/lib/client/realtime";
import { formatPrice } from "@/lib/store/format";
import { chatLink } from "@/lib/store/order-text";
import { cn } from "@/lib/utils";
import { FinanceTab } from "./finance-tab";
import { ManualOrderDialog } from "./manual-order-dialog";
import { OffersTab } from "./offers-tab";
import { OrdersCounter } from "./orders-counter";
import { KiranaAdd } from "./kirana-add";
import { ProductForm } from "./product-form";
import { ProductShelf } from "./product-shelf";
import { ShareShop } from "./share-shop";
import { ShopSetup, type SettingsInput } from "./shop-setup";
import type { Category, Order, OrderPayment, OrderStatus, Product, StoreData, StoreSettings } from "./types";

type Tab = "orders" | "products" | "offers" | "finance" | "setup";
type Pending = { kind: "product" | "category"; id: string; name: string };

const isNew = (o: Order) => o.status === "PENDING" || o.status === "SENT_TO_WHATSAPP";
const isConfirmedSale = (status: OrderStatus) => status === "CONFIRMED" || status === "COMPLETED";
const worth = (o: Order) => (isConfirmedSale(o.status) ? o.totalAmount : 0);

/** Slips slide from one pile to the next, where the browser can */
function slide(update: () => void) {
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return update();
  document.startViewTransition(() => flushSync(update));
}

export function StoreDashboard({ initialStore, orgName, orgSlug, canEdit, openSetup = false }: { initialStore: StoreData | null; orgName: string; orgSlug: string; canEdit: boolean; openSetup?: boolean }) {
  const t = useTranslations("counter");
  const router = useRouter();
  const [store, setStore] = useState<StoreData | null>(initialStore);
  // Orders waiting: that is what the shopkeeper came for
  const [tab, setTab] = useState<Tab>(!initialStore || (openSetup && canEdit) ? "setup" : initialStore.orders.some(isNew) || !canEdit ? "orders" : "products");
  const [adding, setAdding] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [kirana, setKirana] = useState(false);
  const [deleting, setDeleting] = useState<Pending | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const { copied, copy } = useCopy();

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
    setStore((prev) => ({ ...(prev ?? { categories: [], products: [], orders: [], orderCount: 0, orderValue: 0, todayCount: 0, todayValue: 0 }), ...saved }));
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
    const { name, slug, description, city, businessType, whatsappNumber, currency, logoUrl, coverUrl, mapsUrl, instagramUrl, boardColor } = store;
    const saved = await put({ name, slug, description, city, businessType, whatsappNumber, currency, logoUrl, coverUrl, mapsUrl, instagramUrl, boardColor, isActive });
    setSwitching(false);
    if (saved) toast.success(t(isActive ? "shutterUp" : "shutterDown"));
  }

  async function addCategory(name: string, parentId?: string | null) {
    const res = await apiFetch<{ category: Category }>("/api/store/categories", { body: { name, ...(parentId ? { parentId } : {}) } });
    if (!res.data) {
      toast.error(res.error);
      return false;
    }
    const { category } = res.data;
    setStore((prev) => prev && { ...prev, categories: [...prev.categories.filter((c) => c.id !== category.id), category] });
    return true;
  }

  async function reorderCategories(ids: string[]) {
    if (!store) return false;
    const prevCats = store.categories;
    const rank = new Map(ids.map((id, idx) => [id, idx]));
    setStore((prev) => {
      if (!prev) return prev;
      // Preserve relative positions of categories not in the reordered sibling slice
      const inSlice = new Set(ids);
      let cursor = 0;
      const byId = new Map(prev.categories.map((c) => [c.id, c]));
      const next = prev.categories.map((c) => (inSlice.has(c.id) ? byId.get(ids[cursor++]!)! : c));
      return { ...prev, categories: next.map((c) => (rank.has(c.id) ? { ...c, sortOrder: rank.get(c.id) } : c)) };
    });
    const res = await apiFetch<{ ok: boolean }>("/api/store/categories", { method: "PATCH", body: { ids } });
    if (!res.ok) {
      setStore((prev) => prev && { ...prev, categories: prevCats });
      toast.error(res.error);
      return false;
    }
    toast.success("Category order saved");
    return true;
  }

  async function reorderProducts(ids: string[]) {
    if (!store) return false;
    const prevProds = store.products;
    const byId = new Map(store.products.map((p) => [p.id, p]));
    const nextProds = ids.map((id, idx) => byId.get(id)).filter((p): p is Product => Boolean(p)).map((p, sortOrder) => ({ ...p, sortOrder }));
    setStore((prev) => prev && { ...prev, products: nextProds });
    const res = await apiFetch<{ ok: boolean }>("/api/store/products", { method: "PATCH", body: { ids } });
    if (!res.ok) {
      setStore((prev) => prev && { ...prev, products: prevProds });
      toast.error(res.error);
      return false;
    }
    toast.success("Product order saved");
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
      return {
        ...prev,
        categories: prev.categories
          .filter((c) => c.id !== id)
          .map((c) => (c.parentId === id ? { ...c, parentId: null } : c)),
        products: prev.products.map((p) => (p.categoryId === id ? { ...p, categoryId: null, category: null } : p)),
      };
    });
    setDeleting(null);
    toast.success(t("deleted", { name: deleted }));
  }

  async function moveOrder(o: Order, status: OrderStatus, undo = false) {
    const res = await apiFetch<{ order: Order }>("/api/store/orders", { method: "PATCH", body: { id: o.id, status } });
    if (!res.data) return void toast.error(res.error);
    const { order } = res.data;
    const isToday = new Date(o.createdAt).toDateString() === new Date().toDateString();
    const saleCountDelta = (isConfirmedSale(status) ? 1 : 0) - (isConfirmedSale(o.status) ? 1 : 0);
    const activeCountDelta = (status === "CANCELLED" ? 0 : 1) - (o.status === "CANCELLED" ? 0 : 1);
    slide(() =>
      setStore((prev) =>
        prev && {
          ...prev,
          orders: prev.orders.map((x) => (x.id === o.id ? order : x)),
          orderCount: Math.max(0, prev.orderCount + activeCountDelta),
          orderValue: Math.max(0, prev.orderValue + worth(order) - worth(o)),
          todayCount: isToday ? Math.max(0, prev.todayCount + saleCountDelta) : prev.todayCount,
          todayValue: isToday ? Math.max(0, prev.todayValue + worth(order) - worth(o)) : prev.todayValue,
        },
      ),
    );
    // Keep server-rendered sidebar `Store X pending` badge in sync immediately
    router.refresh();
    if (undo || !store || !isMove(status)) return;
    toast.success(t(`moved.${status}`, { number: o.orderNumber }), {
      duration: 8000,
      ...(status !== "CANCELLED" ? { action: { label: t("undo"), onClick: () => void moveOrder(order, o.status, true) } } : {}),
      ...(order.customerPhone && status !== "COMPLETED"
        ? { description: <a className="font-semibold underline underline-offset-4" href={chatLink(order, store, window.location.origin)} target="_blank" rel="noopener noreferrer">{t("tell", { name: order.customerName?.split(" ")[0] || t("theCustomer") })}</a> }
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

  const waitingOrders = store?.orders.filter(isNew) ?? [];
  const waiting = waitingOrders.length;
  const waitingValue = waitingOrders.reduce((s, o) => s + o.totalAmount, 0);
  const cancelledCount = store?.orders.filter((o) => o.status === "CANCELLED").length ?? 0;
  const liveProducts = store?.products.filter((p) => p.isAvailable && (p.stock === null || p.stock > 0)).length ?? 0;
  const lowStock = store?.products.filter((p) => p.isAvailable && p.stock !== null && p.stock > 0 && p.stock <= 5).length ?? 0;
  const storeType = store?.categories.map((c) => c.name).slice(0, 3).join(" · ");
  const tabs: { id: Tab; label: string; badge?: number }[] = [
    { id: "orders", label: "Orders", badge: waiting },
    { id: "products", label: store?.businessType === "BOUTIQUE" ? "Services" : "Items" },
    ...(canEdit ? [{ id: "offers" as Tab, label: "Offers" }] : []),
    { id: "finance", label: "Finance" },
    { id: "setup", label: "Shop Setup" },
  ];

  return (
    <div className="grid gap-6">
      {store ? (
        <header className="overflow-hidden rounded-[1.5rem] border border-border bg-white shadow-float">
          {/* Unified Atelier Obsidian Identity Bar */}
          <div className="relative flex flex-wrap items-center justify-between gap-4 bg-[#0c0a09] px-5 py-5 text-[#fafaf9] sm:px-6">
            <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#b49b67]/70 to-transparent" aria-hidden />
            <div className="flex min-w-0 items-center gap-3.5">
              {store.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- store logo
                <img src={store.logoUrl} alt="" className="size-12 shrink-0 rounded-xl border border-white/15 bg-white object-cover" />
              ) : (
                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-[#b49b67]/40 bg-white/5 font-serif text-2xl text-[#d8c49a]">
                  {store.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="truncate font-serif text-2xl font-normal tracking-tight text-[#fafaf9] sm:text-3xl">
                    {store.name}<span className="text-[#b49b67]">.</span>
                  </h1>
                  <span className="rounded-full border border-[#b49b67]/40 bg-white/5 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#d8c49a]">
                    {store.businessType === "BOUTIQUE" ? "Boutique" : "Shop"}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-stone-300">
                  {store.city && <span>{store.city}</span>}
                  {store.city && <span aria-hidden>·</span>}
                  <span>{storeType || "Online Store"}</span>
                  <span aria-hidden>·</span>
                  <span className={cn("font-semibold", store.upiId ? "text-[#d8c49a]" : "text-stone-300")}>
                    {store.upiId ? "UPI Ready" : "WhatsApp Only"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
              <label className="flex h-10 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 text-xs font-semibold uppercase tracking-[0.14em]">
                <Switch checked={store.isActive} disabled={!canEdit || switching} onCheckedChange={setOpen} aria-label={t("shopIsOpen")} />
                <span className={store.isActive ? "text-[#d8c49a]" : "text-stone-400"}>{store.isActive ? t("open") : t("closed")}</span>
              </label>
              <Button className="h-10 rounded-full bg-[#b49b67] px-5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#0c0a09] hover:bg-[#d8c49a] max-sm:flex-1" onClick={() => setSharing(true)}>
                <QrCode className="size-3.5" /> QR &amp; Share
              </Button>
              <a href={`/store/${store.slug}`} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline" }), "h-10 rounded-full border-white/25 bg-transparent px-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#fafaf9] hover:bg-white/10 hover:text-[#fafaf9] max-sm:flex-1")}>
                <ExternalLink className="size-3.5" /> {t("see")}
              </a>
            </div>
          </div>

          {/* Warm Parchment Bio Link bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-[#faf7f0] px-5 py-2.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-2 text-xs sm:text-sm">
              <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8a6f3f]">Bio Link</span>
              <code className="truncate rounded-full border border-[#d6cec2] bg-white px-3 py-0.5 text-xs font-medium text-[#0c0a09]">
                /store/{store.slug}
              </code>
            </div>
            <button
              type="button"
              onClick={async () => {
                const url = `${window.location.origin}/store/${store.slug}`;
                if (await copy(url)) toast.success("Shop link copied — paste it in your Instagram bio or WhatsApp!");
                else toast.error("Could not copy link");
              }}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#d6cec2] bg-white px-3.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0c0a09] transition-colors hover:border-[#b49b67] hover:text-[#8a6f3f]"
            >
              {copied ? <Check className="size-3.5 text-[#8a6f3f]" /> : <Copy className="size-3.5" />}
              {copied ? "Copied" : "Copy Bio Link"}
            </button>
          </div>

          {/* Atelier KPI strip */}
          <div className="grid grid-cols-2 divide-x divide-y divide-border/80 bg-white sm:grid-cols-5 sm:divide-y-0 tabular-nums">
            <button type="button" onClick={() => setTab("orders")} className="col-span-2 min-w-0 bg-[#faf7f0]/70 px-4 py-3.5 text-start transition-colors hover:bg-[#faf7f0] sm:col-span-1">
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8a6f3f]">Today&apos;s Sales</span>
              <span className="mt-1 block truncate font-serif text-3xl leading-none font-normal text-[#0c0a09]">{price(store.todayValue)}</span>
              <span className="mt-1 block text-[11px] text-stone-500">{store.todayCount > 0 ? `${store.todayCount} confirmed today` : "No confirmed orders"}</span>
            </button>
            <button type="button" onClick={() => setTab("orders")} className="min-w-0 px-4 py-3.5 text-start transition-colors hover:bg-[#faf7f0]/50">
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-500">Pending</span>
              <span className={cn("mt-1 block font-serif text-3xl leading-none font-normal", waiting > 0 ? "text-[#8a6f3f]" : "text-[#0c0a09]")}>{waiting}</span>
              {waiting > 0 && <span className="mt-1 block truncate text-[11px] text-stone-500">{price(waitingValue)} unconfirmed</span>}
            </button>
            <button type="button" onClick={() => setTab("orders")} className="min-w-0 px-4 py-3.5 text-start transition-colors hover:bg-[#faf7f0]/50">
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-500">Active Orders</span>
              <span className="mt-1 block font-serif text-3xl leading-none font-normal text-[#0c0a09]">{store.orderCount}</span>
              {cancelledCount > 0 && <span className="mt-1 block text-[11px] text-stone-500">{cancelledCount} cancelled</span>}
            </button>
            <div className="min-w-0 px-4 py-3.5">
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-500">Confirmed Sales</span>
              <span className="mt-1 block truncate font-serif text-3xl leading-none font-normal text-[#0c0a09]">{price(store.orderValue)}</span>
            </div>
            <button type="button" onClick={() => setTab("products")} className="min-w-0 px-4 py-3.5 text-start transition-colors hover:bg-[#faf7f0]/50">
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-500">{store.businessType === "BOUTIQUE" ? "Live Services" : "Live Items"}</span>
              <span className="mt-1 flex items-baseline gap-2">
                <span className="font-serif text-3xl leading-none font-normal text-[#0c0a09]">{liveProducts}</span>
                {lowStock > 0 && <span className="text-[11px] font-semibold text-[#8a6f3f]">{lowStock} low</span>}
              </span>
            </button>
          </div>
        </header>
      ) : (
        <header className="border-b border-border pb-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#8a6f3f]">Store Setup</p>
          <h1 className="mt-1 font-serif text-3xl font-normal tracking-tight text-[#0c0a09] sm:text-4xl">{t("putUp")}</h1>
          <p className="mt-1.5 text-sm text-stone-500 sm:text-base">{t("putUpText")}</p>
        </header>
      )}

      {store && (
        <div className="flex gap-6 overflow-x-auto border-b border-border [scrollbar-width:none]" role="group" aria-label={t("sections")}>
          {tabs.map((x) => (
            <button key={x.id} type="button" aria-pressed={tab === x.id} onClick={() => setTab(x.id)} className={cn("relative -mb-px flex h-11 shrink-0 items-center gap-2 border-b-2 text-[11px] font-semibold uppercase tracking-[0.2em] whitespace-nowrap transition-colors", tab === x.id ? "border-[#b49b67] text-[#0c0a09]" : "border-transparent text-stone-500 hover:text-[#0c0a09]")}>
              {x.label}
              {!!x.badge && <span className="min-w-5 rounded-full bg-[#0c0a09] px-1.5 text-center text-[10px] leading-5 text-[#fafaf9] tabular-nums">{x.badge}<span className="sr-only"> {t("badgeNew")}</span></span>}
            </button>
          ))}
        </div>
      )}

      {tab === "orders" && store && (
        <OrdersCounter
          orders={store.orders}
          orderCount={store.orderCount}
          shop={store}
          price={price}
          onMove={moveOrder}
          onPay={payOrder}
          onAddManual={() => setManualOpen(true)}
        />
      )}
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
          onReorderCategories={reorderCategories}
          onReorderProducts={reorderProducts}
          onPatch={patchProduct}
        />
      )}
      {tab === "offers" && store && <OffersTab price={price} canEdit={canEdit} />}
      {tab === "finance" && store && <FinanceTab orders={store.orders} shopSlug={store.slug} price={price} />}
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
          {store && sharing && <ShareShop name={store.name} color={store.boardColor} url={`${window.location.origin}/store/${store.slug}`} logoUrl={store.logoUrl} />}
        </SheetContent>
      </Sheet>

      {store && (
        <ManualOrderDialog
          open={manualOpen}
          onOpenChange={setManualOpen}
          products={store.products}
          price={price}
          onCreated={(order, deducted) => {
            const take = new Map<string, number>();
            for (const d of deducted) take.set(d.productId, (take.get(d.productId) ?? 0) + d.quantity);
            setStore(
              (prev) =>
                prev && {
                  ...prev,
                  orders: [order, ...prev.orders].slice(0, 100),
                  orderCount: prev.orderCount + 1,
                  orderValue: prev.orderValue + order.totalAmount,
                  todayCount: prev.todayCount + 1,
                  todayValue: prev.todayValue + order.totalAmount,
                  products: prev.products.map((p) =>
                    p.stock !== null && take.has(p.id) ? { ...p, stock: Math.max(0, p.stock - take.get(p.id)!) } : p,
                  ),
                },
            );
            router.refresh();
          }}
        />
      )}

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

"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Minus, Package, Pencil, Plus, Search, ShoppingBasket, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { categoryDepth, descendantCategoryIds, MAX_CATEGORY_DEPTH, sortCategoriesByTree } from "@/lib/store/categories";
import { currencySymbol } from "@/lib/store/format";
import { cn } from "@/lib/utils";
import type { Category, Product } from "./types";

/** The price, changed right where it is: tap, type, Enter */
function PriceEdit({ product: p, price, currency, canEdit, onSave }: { product: Product; price: (n: number) => string; currency: string; canEdit: boolean; onSave: (price: number) => Promise<boolean> }) {
  const t = useTranslations("counter.shelf");
  const [value, setValue] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    if (value === null || saving) return;
    const next = Number(value);
    if (!Number.isInteger(next) || next < 1 || next === p.price) return setValue(null);
    setSaving(true);
    const ok = await onSave(next);
    setSaving(false);
    if (ok) setValue(null);
  }

  if (value !== null) {
    return (
      <form className="flex items-center gap-1" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <span className="text-lg font-bold">{currencySymbol(currency).trim()}</span>
        <Input autoFocus type="number" inputMode="numeric" min={1} step={1} value={value} disabled={saving} aria-label={t("newPrice", { name: p.name })} className="h-9 w-24 text-lg font-bold" onChange={(e) => setValue(e.target.value)} onFocus={(e) => e.target.select()} onBlur={save} onKeyDown={(e) => e.key === "Escape" && setValue(null)} />
      </form>
    );
  }
  const text = (
    <>
      <span className="narrow text-xl font-extrabold tabular-nums">{price(p.price)}</span>
      {p.compareAtPrice ? <s className="ms-1.5 text-sm text-muted-foreground tabular-nums">{price(p.compareAtPrice)}</s> : null}
    </>
  );
  if (!canEdit) return <p>{text}</p>;
  return <button type="button" title={t("priceTitle")} aria-label={t("priceLabel", { name: p.name, price: price(p.price) })} onClick={() => setValue(String(p.price))} className="-mx-1.5 rounded px-1.5 text-start underline decoration-muted-foreground/50 decoration-dotted underline-offset-4 hover:bg-accent">{text}</button>;
}

/** How many are left, with a stepper; products the shop doesn't count don't show one */
function StockCount({ p, canEdit, onSave }: { p: Product; canEdit: boolean; onSave: (stock: number) => Promise<boolean> }) {
  const t = useTranslations("counter.shelf");
  if (p.stock === null) return null;
  const step = (delta: number) => {
    const next = p.stock! + delta;
    if (next >= 0) void onSave(next);
  };
  return (
    <span className="flex h-9 items-center gap-0.5 rounded-md border bg-card px-1" role="group" aria-label={t("stockNamed", { name: p.name })}>
      <button type="button" className="flex size-7 items-center justify-center rounded hover:bg-accent disabled:opacity-40" disabled={!canEdit || p.stock === 0} aria-label={t("lessStock", { name: p.name })} onClick={() => step(-1)}><Minus className="size-3.5" /></button>
      <span className={cn("narrow w-7 text-center text-[15px] font-bold tabular-nums", p.stock === 0 && "text-destructive")}>{p.stock}</span>
      <button type="button" className="flex size-7 items-center justify-center rounded hover:bg-accent disabled:opacity-40" disabled={!canEdit} aria-label={t("moreStock", { name: p.name })} onClick={() => step(1)}><Plus className="size-3.5" /></button>
    </span>
  );
}

export function ProductShelf({
  products,
  categories,
  price,
  currency,
  canEdit,
  onAdd,
  onKirana,
  onEdit,
  onDelete,
  onDeleteCategory,
  onAddCategory,
  onReorderCategories,
  onReorderProducts,
  onPatch,
}: {
  products: Product[];
  categories: Category[];
  price: (n: number) => string;
  currency: string;
  canEdit: boolean;
  onAdd: () => void;
  onEdit: (p: Product) => void;
  onDelete: (p: Product) => void;
  onDeleteCategory: (c: Category) => void;
  onAddCategory: (name: string, parentId?: string | null) => Promise<boolean>;
  onReorderCategories?: (ids: string[]) => Promise<boolean>;
  onReorderProducts?: (ids: string[]) => Promise<boolean>;
  onKirana: () => void;
  onPatch: (p: Product, change: { price?: number; isAvailable?: boolean; stock?: number | null }) => Promise<boolean>;
}) {
  const t = useTranslations("counter.shelf");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [newCategory, setNewCategory] = useState<string | null>(null);
  const [newParentId, setNewParentId] = useState<string>("");

  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const treeCategories = useMemo(() => sortCategoriesByTree(categories), [categories]);
  const parentOptions = useMemo(() => treeCategories.filter((c) => c.depth < MAX_CATEGORY_DEPTH), [treeCategories]);
  const active = categories.find((c) => c.id === category);
  const activeDepth = active ? categoryDepth(active.id, catById) : -1;

  // Build clean ancestor chain so mobile buyers/sellers see flat tabs by default,
  // and sub-category pills only appear when drilling into a parent category.
  const rootCategories = useMemo(
    () => categories.filter((c) => !c.parentId || !catById.has(c.parentId)),
    [categories, catById],
  );
  const activePath = useMemo(() => {
    const chain: Category[] = [];
    let curr = active;
    const seen = new Set<string>();
    while (curr && !seen.has(curr.id)) {
      seen.add(curr.id);
      chain.push(curr);
      curr = curr.parentId ? catById.get(curr.parentId) : undefined;
    }
    return chain.reverse();
  }, [active, catById]);

  const countWithDescendants = (catId: string) => {
    const ids = descendantCategoryIds(catId, categories);
    return products.filter((p) => p.categoryId && ids.has(p.categoryId)).length;
  };
  const childrenOf = (parentId: string) => categories.filter((c) => c.parentId === parentId);
  const activeChildren = active ? childrenOf(active.id) : [];
  const activeSiblings = active ? (active.parentId && catById.has(active.parentId) ? childrenOf(active.parentId) : rootCategories) : [];
  const activeSiblingIdx = active ? activeSiblings.findIndex((s) => s.id === active.id) : -1;

  function moveCategory(delta: -1 | 1) {
    if (!onReorderCategories || !active || activeSiblingIdx < 0) return;
    const nextIdx = activeSiblingIdx + delta;
    if (nextIdx < 0 || nextIdx >= activeSiblings.length) return;
    const next = [...activeSiblings];
    const [moved] = next.splice(activeSiblingIdx, 1);
    next.splice(nextIdx, 0, moved!);
    void onReorderCategories(next.map((c) => c.id));
  }

  function moveProduct(productId: string, delta: -1 | 1) {
    if (!onReorderProducts || query.trim()) return;
    const idx = visible.findIndex((p) => p.id === productId);
    const nextIdx = idx + delta;
    if (idx < 0 || nextIdx < 0 || nextIdx >= visible.length) return;
    const swapped = [...visible];
    const [moved] = swapped.splice(idx, 1);
    swapped.splice(nextIdx, 0, moved!);
    // Apply the reordered slice positions back into the full product list so unshown categories keep their slots
    const visibleSet = new Set(visible.map((p) => p.id));
    let cursor = 0;
    const fullIds = products.map((p) => (visibleSet.has(p.id) ? swapped[cursor++]!.id : p.id));
    void onReorderProducts(fullIds);
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const allowedIds = active ? descendantCategoryIds(active.id, categories) : null;
    return products.filter(
      (p) => (!allowedIds || (p.categoryId !== null && allowedIds.has(p.categoryId))) && (!q || p.name.toLowerCase().includes(q)),
    );
  }, [products, active, categories, query]);

  const pathLabelById = useMemo(() => new Map(treeCategories.map((c) => [c.id, c.pathLabel])), [treeCategories]);
  const chip = (on: boolean) => cn("h-10 shrink-0 rounded-md border-2 px-3 text-[15px] font-semibold transition-colors", on ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-foreground/40");
  const subChip = (on: boolean) => cn("h-8 shrink-0 rounded-full border px-3 text-xs font-semibold transition-colors", on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-white text-foreground hover:border-primary/50");

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {canEdit && <Button className="h-11 px-4 text-base font-bold max-sm:w-full" onClick={onAdd}><Plus className="size-5" /> {t("add")}</Button>}
        {canEdit && products.length > 0 && <Button variant="outline" className="h-11 px-4 text-base font-bold" onClick={onKirana}><ShoppingBasket className="size-5" /> {t("kirana")}</Button>}
        {products.length > 6 && (
          <div className="relative min-w-48 flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("find")} aria-label={t("find")} className="h-11 bg-card ps-9 text-base" />
          </div>
        )}
      </div>

      <div className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("categories")}>
          <button type="button" aria-pressed={!active} className={chip(!active)} onClick={() => setCategory(null)}>{t("all", { count: products.length })}</button>
          {rootCategories.map((c) => (
            <button key={c.id} type="button" aria-pressed={activePath[0]?.id === c.id} className={chip(activePath[0]?.id === c.id)} onClick={() => setCategory(c.id)}>
              {c.name} {countWithDescendants(c.id)}
            </button>
          ))}
          {canEdit && active && activeDepth < MAX_CATEGORY_DEPTH && newCategory === null && (
            <button
              type="button"
              onClick={() => { setNewParentId(active.id); setNewCategory(""); }}
              className="h-10 px-2 text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              + Sub-category
            </button>
          )}
          {canEdit && active && activeSiblings.length > 1 && onReorderCategories && (
            <span className="inline-flex h-10 items-center overflow-hidden rounded-md border bg-card">
              <button
                type="button"
                disabled={activeSiblingIdx <= 0}
                onClick={() => moveCategory(-1)}
                aria-label={`Move ${active.name} left`}
                title="Move category left"
                className="flex h-full w-8 items-center justify-center hover:bg-accent disabled:opacity-35"
              >
                <ArrowLeft className="size-3.5" />
              </button>
              <button
                type="button"
                disabled={activeSiblingIdx >= activeSiblings.length - 1}
                onClick={() => moveCategory(1)}
                aria-label={`Move ${active.name} right`}
                title="Move category right"
                className="flex h-full w-8 items-center justify-center border-s hover:bg-accent disabled:opacity-35"
              >
                <ArrowRight className="size-3.5" />
              </button>
            </span>
          )}
          {canEdit && active && <Button variant="ghost" className="h-10 text-[15px] text-muted-foreground hover:text-destructive" onClick={() => onDeleteCategory(active)}><Trash2 className="size-4" /> {t("removeCategory", { name: active.name })}</Button>}
          {canEdit && !active && newCategory === null && (
            <button type="button" onClick={() => { setNewParentId(""); setNewCategory(""); }} className="h-10 px-2 text-[15px] font-semibold text-primary underline-offset-4 hover:underline">{t("newCategory")}</button>
          )}
        </div>

        {/* Sub-category drill-down rows appear only when the active category has children */}
        {activePath.map((node, idx) => {
          const nextNode = activePath[idx + 1];
          const kids = childrenOf(node.id);
          if (!kids.length) return null;
          return (
            <div key={node.id} className="flex flex-wrap items-center gap-1.5 ps-1" role="group" aria-label={`${node.name} sub-categories`}>
              <span className="me-1 text-xs font-medium text-muted-foreground">{node.name} ›</span>
              <button type="button" aria-pressed={active?.id === node.id} className={subChip(active?.id === node.id)} onClick={() => setCategory(node.id)}>
                All {node.name}
              </button>
              {kids.map((kid) => (
                <button key={kid.id} type="button" aria-pressed={nextNode?.id === kid.id || active?.id === kid.id} className={subChip(nextNode?.id === kid.id || active?.id === kid.id)} onClick={() => setCategory(kid.id)}>
                  {kid.name} {countWithDescendants(kid.id)}
                </button>
              ))}
            </div>
          );
        })}
        {active && activeChildren.length === 0 && activePath.length > 1 && (
          <p className="ps-1 text-xs font-medium text-muted-foreground">
            {activePath.map((n) => n.name).join(" › ")}
          </p>
        )}

        {canEdit && newCategory !== null && (
          <form
            className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-white p-2.5"
            onSubmit={async (e) => {
              e.preventDefault();
              if (newCategory.trim() && (await onAddCategory(newCategory.trim(), newParentId || null))) {
                setNewCategory(null);
                setNewParentId("");
              }
            }}
          >
            <Input autoFocus value={newCategory} onChange={(e) => setNewCategory(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setNewCategory(null)} placeholder={newParentId ? "Sub-category (e.g. Hoodie)" : t("categoryPlaceholder")} aria-label={t("categoryName")} maxLength={60} className="h-10 min-w-40 flex-1 bg-card text-sm sm:max-w-52" />
            {parentOptions.length > 0 && (
              <select
                value={newParentId}
                onChange={(e) => setNewParentId(e.target.value)}
                aria-label="Parent category"
                className="h-10 max-w-full rounded-md border border-input bg-card px-2.5 text-sm"
              >
                <option value="">Top-level category</option>
                {parentOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>Under: {opt.pathLabel}</option>
                ))}
              </select>
            )}
            <Button type="submit" className="h-10 text-sm font-semibold">{t("save")}</Button>
            <Button type="button" variant="ghost" className="size-10" aria-label={t("dontAdd")} onClick={() => setNewCategory(null)}><X className="size-4" /></Button>
          </form>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-[1.4rem] border border-dashed border-[#d6cec2] bg-[#faf7f0]/60 px-6 py-14 text-center">
          <Package className="mx-auto size-7 text-[#b49b67]" />
          <p className="mt-3 font-serif text-2xl font-normal text-[#0c0a09]">{products.length ? t("nothing") : t("empty")}</p>
          <p className="mx-auto mt-1.5 max-w-md text-sm font-light text-stone-600">{products.length ? t("nothingText") : t("emptyText")}</p>
          {canEdit && !products.length && (
            <Button type="button" onClick={onAdd} className="mt-5 h-10 rounded-full bg-[#0c0a09] px-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#fafaf9] hover:bg-[#8a6f3f]">
              <Plus className="size-3.5" /> Add First Item
            </Button>
          )}
        </div>
      ) : (
        <ul className="divide-y border-y bg-card">
          {visible.map((p) => (
            <li key={p.id} className="flex items-center gap-3 py-3 sm:gap-4 sm:px-3">
              <div className={cn("size-16 shrink-0 overflow-hidden rounded-md bg-muted transition-[filter,opacity] sm:size-20", !p.isAvailable && "opacity-50 grayscale")}>
                {p.images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element -- uploaded or external photo
                  <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center text-muted-foreground"><Package className="size-6" /></span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-base font-semibold">{p.name}</h3>
                <PriceEdit product={p} price={price} currency={currency} canEdit={canEdit} onSave={(next) => onPatch(p, { price: next })} />
                <p className="truncate text-sm text-muted-foreground">{[(p.categoryId ? pathLabelById.get(p.categoryId) : null) ?? p.category?.name, p.variants.join(", ")].filter(Boolean).join(": ")}</p>
              </div>
              {canEdit ? (
                <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-4">
                  <StockCount p={p} canEdit={canEdit} onSave={(stock) => onPatch(p, { stock })} />
                  {(() => {
                    const forSale = p.isAvailable && (p.stock === null || p.stock > 0);
                    return (
                      <label className="flex items-center gap-2 text-sm font-semibold">
                        <span className={forSale ? "text-emerald-700" : "text-muted-foreground"}>{forSale ? t("inStock") : t("soldOut")}</span>
                        <Switch checked={p.isAvailable} onCheckedChange={(on) => void onPatch(p, { isAvailable: on })} aria-label={t("inStockNamed", { name: p.name })} />
                      </label>
                    );
                  })()}
                  <div className="-me-2 flex items-center">
                    {onReorderProducts && !query.trim() && visible.length > 1 && (
                      <>
                        <Button
                          variant="ghost"
                          className="size-9"
                          disabled={visible[0]?.id === p.id}
                          aria-label={`Move ${p.name} up`}
                          title="Move up (feature first)"
                          onClick={() => moveProduct(p.id, -1)}
                        >
                          <ArrowUp className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          className="size-9"
                          disabled={visible.at(-1)?.id === p.id}
                          aria-label={`Move ${p.name} down`}
                          title="Move down"
                          onClick={() => moveProduct(p.id, 1)}
                        >
                          <ArrowDown className="size-3.5" />
                        </Button>
                      </>
                    )}
                    <Button variant="ghost" className="size-10" aria-label={t("edit", { name: p.name })} onClick={() => onEdit(p)}><Pencil className="size-4" /></Button>
                    <Button variant="ghost" className="size-10 hover:text-destructive" aria-label={t("delete", { name: p.name })} onClick={() => onDelete(p)}><Trash2 className="size-4" /></Button>
                  </div>
                </div>
              ) : (
                (!p.isAvailable || p.stock === 0) && <span className="text-sm font-semibold text-muted-foreground">{t("soldOut")}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

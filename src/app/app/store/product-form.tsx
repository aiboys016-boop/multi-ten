"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/client/api-client";
import { sortCategoriesByTree } from "@/lib/store/categories";
import { currencySymbol } from "@/lib/store/format";
import { PhotoUpload } from "./photo-upload";
import type { Category, Product } from "./types";

/** Adds a product, or edits `product` */
export function ProductForm({ product, categories, currency, onSaved, onDone }: { product?: Product; categories: Category[]; currency: string; onSaved: (p: Product) => void; onDone?: () => void }) {
  const t = useTranslations("counter.product");
  const id = product ? "e" : "p";
  const initial = {
    name: product?.name ?? "",
    price: product ? String(product.price) : "",
    mrp: product?.compareAtPrice ? String(product.compareAtPrice) : "",
    description: product?.description ?? "",
    photo: product?.images[0] ?? "",
    photo2: product?.images[1] ?? "",
    variants: product?.variants.join(", ") ?? "",
    categoryId: product?.categoryId ?? "",
    stock: product ? (product.stock === null ? "" : String(product.stock)) : "",
  };
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [last, setLast] = useState("");
  const [uploading, setUploading] = useState(false);
  const set = (key: keyof typeof initial) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const mrpTooLow = form.mrp !== "" && Number(form.mrp) > 0 && Number(form.mrp) <= Number(form.price);
  // The category may have been deleted while the form was open
  const categoryId = categories.some((c) => c.id === form.categoryId) ? form.categoryId : "";
  const orderedCategories = useMemo(() => sortCategoriesByTree(categories), [categories]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await apiFetch<{ product: Product }>("/api/store/products", {
      method: product ? "PATCH" : "POST",
      body: {
        ...(product ? { id: product.id } : {}),
        name: form.name,
        price: Number(form.price),
        compareAtPrice: form.mrp ? Number(form.mrp) : null,
        description: form.description,
        categoryId: categoryId || null,
        images: [form.photo, form.photo2].filter(Boolean).slice(0, 2),
        variants: form.variants.split(",").map((s) => s.trim()).filter(Boolean),
        ...(product || form.stock !== "" ? { stock: form.stock === "" ? null : Number(form.stock) } : {}),
      },
    });
    setSaving(false);
    if (!res.data) return toast.error(res.error);
    if (product) toast.success(t("saved"));
    // The next product is usually in the same category
    if (!product) {
      setForm({ ...initial, categoryId });
      setLast(form.name);
    }
    onSaved(res.data.product);
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {last && (
        <div className="slip-in flex items-center gap-3 rounded-md bg-emerald-100 p-3 text-emerald-950" role="status" key={last}>
          <p className="min-w-0 flex-1 text-base">{t.rich("onShelf", { name: last, b: (c) => <strong>{c}</strong> })}</p>
          <Button type="button" className="h-11 px-5 text-base font-bold" onClick={onDone}>{t("done")}</Button>
        </div>
      )}
      <PhotoUpload label={t("photo")} value={form.photo} onChange={(photo) => setForm((f) => ({ ...f, photo }))} onBusyChange={setUploading} />
      <div className="space-y-2"><Label htmlFor={`${id}-name`}>{t("name")}</Label><Input id={`${id}-name`} value={form.name} onChange={set("name")} placeholder={t("namePlaceholder")} maxLength={120} required className="h-11 text-base" /></div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2"><Label htmlFor={`${id}-price`}>{t("price", { symbol: currencySymbol(currency).trim() })}</Label><Input id={`${id}-price`} type="number" inputMode="numeric" min={1} step={1} value={form.price} onChange={set("price")} placeholder="999" required className="h-11 text-base" /></div>
        <div className="space-y-2"><Label htmlFor={`${id}-mrp`}>{t("mrp")}</Label><Input id={`${id}-mrp`} type="number" inputMode="numeric" min={0} step={1} value={form.mrp} onChange={set("mrp")} placeholder="1499" className="h-11 text-base" /></div>
      </div>
      {mrpTooLow && <p className="text-xs text-amber-700 dark:text-amber-400">{t("mrpLow")}</p>}
      <div className="space-y-2">
        <Label htmlFor={`${id}-stock`}>{t("stock")}</Label>
        <Input id={`${id}-stock`} type="number" inputMode="numeric" min={0} step={1} value={form.stock} onChange={set("stock")} placeholder={t("stockPlaceholder")} className="h-11 text-base" />
        <p className="text-sm text-muted-foreground">{t("stockHint")}</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${id}-cat`}>{t("category")}</Label>
        <select id={`${id}-cat`} value={categoryId} onChange={set("categoryId")} className="flex h-11 w-full rounded-md border border-input bg-transparent px-3 text-base">
          <option value="">{t("noCategory")}</option>
          {orderedCategories.map((c) => <option key={c.id} value={c.id}>{c.pathLabel}</option>)}
        </select>
      </div>
      <div className="space-y-2"><Label htmlFor={`${id}-var`}>{t("variants")}</Label><Input id={`${id}-var`} value={form.variants} onChange={set("variants")} placeholder={t("variantsPlaceholder")} className="h-11 text-base" /><p className="text-sm text-muted-foreground">{t("variantsHint")}</p></div>
      <div className="space-y-2"><Label htmlFor={`${id}-desc`}>{t("description")}</Label><Textarea id={`${id}-desc`} value={form.description} onChange={set("description")} rows={2} maxLength={1000} placeholder={t("descriptionPlaceholder")} /></div>
      <PhotoUpload label="Photo 2 (optional)" value={form.photo2} onChange={(photo2) => setForm((f) => ({ ...f, photo2 }))} onBusyChange={setUploading} />
      <Button type="submit" className="h-12 w-full text-base font-bold" disabled={saving || uploading}>{uploading ? t("uploading") : saving ? t("saving") : product ? t("save") : t("submit")}</Button>
    </form>
  );
}

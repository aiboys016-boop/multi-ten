"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, MessageCircle, Package, ShoppingBag } from "lucide-react";
import { NativeSelect } from "@/components/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { LOCALE_NAMES, LOCALES } from "@/i18n/config";
import { BOARD_COLORS, BOARDS, boardVars, DEFAULT_BOARD, DRAFT_SHOP_KEY } from "@/lib/store/theme";
import { PhotoUpload } from "./photo-upload";
import type { Product, StoreSettings } from "./types";
import { UpiField } from "./upi-field";

export type SettingsInput = Pick<StoreSettings, "name" | "slug" | "description" | "city" | "businessType" | "whatsappNumber" | "currency" | "logoUrl" | "coverUrl" | "mapsUrl" | "instagramUrl" | "boardColor" | "language" | "upiId" | "upiBusiness">;

export function BoardColorPicker({ value, onChange, disabled }: { value: string; onChange: (color: string) => void; disabled?: boolean }) {
  const t = useTranslations("board");
  return (
    <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label={t("colour")}>
      {BOARD_COLORS.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          aria-label={t(c)}
          disabled={disabled}
          onClick={() => onChange(c)}
          className="flex size-11 items-center justify-center rounded-md transition-transform hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-95 disabled:pointer-events-none"
          style={{ background: BOARDS[c].board, color: BOARDS[c].ink }}
        >
          {value === c && <Check className="size-6" strokeWidth={3} />}
        </button>
      ))}
    </div>
  );
}

/** Shop details next to a live picture of the shop front, painted while typing */
export function ShopSetup({ store, defaults, products, price, canEdit, onSave }: { store: StoreSettings | null; defaults: { name: string; slug: string }; products: Product[]; price: (n: number) => string; canEdit: boolean; onSave: (input: SettingsInput) => Promise<StoreSettings | null> }) {
  const t = useTranslations("counter.form");
  const board = useTranslations("board");
  const locale = useLocale();
  const [form, setForm] = useState<SettingsInput>({
    name: store?.name ?? defaults.name,
    slug: store?.slug ?? defaults.slug,
    description: store?.description ?? "",
    city: store?.city ?? "",
    businessType: store?.businessType ?? "SHOP",
    whatsappNumber: store?.whatsappNumber ?? "",
    currency: store?.currency ?? "INR",
    logoUrl: store?.logoUrl ?? "",
    coverUrl: store?.coverUrl ?? "",
    mapsUrl: store?.mapsUrl ?? "",
    instagramUrl: store?.instagramUrl ?? "",
    boardColor: store?.boardColor ?? DEFAULT_BOARD,
    // A new shop speaks the language its owner reads
    language: store?.language ?? locale,
    upiId: store?.upiId ?? "",
    upiBusiness: store?.upiBusiness ?? false,
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const set = (change: Partial<SettingsInput>) => setForm((f) => ({ ...f, ...change }));

  // The colour picked on the landing page before signing up
  const isNew = !store;
  useEffect(() => {
    if (!isNew) return;
    const id = setTimeout(() => {
      try {
        const color = JSON.parse(localStorage.getItem(DRAFT_SHOP_KEY) ?? "null")?.color;
        if (color in BOARDS) setForm((f) => ({ ...f, boardColor: color }));
      } catch {
        // Nothing painted, or storage is blocked
      }
    });
    return () => clearTimeout(id);
  }, [isNew]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const saved = await onSave(form.currency === "INR" ? form : { ...form, upiId: "" });
    setSaving(false);
    // Shown as it was saved, with the country code
    if (saved) set({ whatsappNumber: saved.whatsappNumber, upiId: saved.upiId ?? "" });
  }

  const shelf = products.filter((p) => p.isAvailable && p.images[0]).slice(0, 2);
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <form onSubmit={submit} className="grid content-start gap-6">
        <div className="grid gap-2">
          <Label htmlFor="st-name" className="text-base">{t("name")}</Label>
          <Input id="st-name" value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder={t("namePlaceholder")} maxLength={80} className="h-11 bg-card text-base" required disabled={!canEdit} />
        </div>
        <div className="grid gap-2">
          <p className="text-base leading-none font-medium">{board("colour")}</p>
          <BoardColorPicker value={form.boardColor} onChange={(boardColor) => set({ boardColor })} disabled={!canEdit} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="st-desc" className="text-base">{t("line")}</Label>
          <Textarea id="st-desc" value={form.description ?? ""} onChange={(e) => set({ description: e.target.value })} placeholder={t("linePlaceholder")} rows={2} maxLength={300} className="bg-card text-base" disabled={!canEdit} />
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="grid content-start gap-2">
            <Label htmlFor="st-city" className="text-base">City</Label>
            <Input id="st-city" value={form.city ?? ""} onChange={(e) => set({ city: e.target.value })} placeholder="e.g. Pithoragarh, Haldwani" maxLength={60} className="h-11 bg-card text-base" disabled={!canEdit} />
          </div>
          <div className="grid content-start gap-2">
            <Label htmlFor="st-type" className="text-base">Business type</Label>
            <NativeSelect id="st-type" value={form.businessType} onChange={(e) => set({ businessType: e.target.value })} className="h-11 bg-card text-base" disabled={!canEdit}>
              <option value="SHOP">Shop — Products &amp; Cart</option>
              <option value="BOUTIQUE">Boutique — Services &amp; Appointments</option>
            </NativeSelect>
          </div>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="grid content-start gap-2">
            <Label htmlFor="st-wa" className="text-base">{t("whatsapp")}</Label>
            <Input id="st-wa" value={form.whatsappNumber} onChange={(e) => set({ whatsappNumber: e.target.value })} type="tel" placeholder="98765 43210" aria-describedby="st-wa-help" className="h-11 bg-card text-base" required disabled={!canEdit} />
            <p id="st-wa-help" className="text-sm text-muted-foreground">{form.currency === "INR" ? t("tenDigits") : t("countryCode")}</p>
          </div>
          <div className="grid content-start gap-2">
            <Label htmlFor="st-cur" className="text-base">{t("currency")}</Label>
            <Input id="st-cur" value={form.currency} onChange={(e) => set({ currency: e.target.value.toUpperCase() })} maxLength={3} className="h-11 bg-card text-base" required disabled={!canEdit} />
          </div>
        </div>
        {form.currency === "INR" && <UpiField value={form.upiId ?? ""} business={form.upiBusiness} shop={form.name.trim()} onChange={set} disabled={!canEdit} />}
        <div className="grid gap-2 sm:max-w-xs">
          <Label htmlFor="st-lang" className="text-base">{t("language")}</Label>
          <NativeSelect id="st-lang" value={form.language} onChange={(e) => set({ language: e.target.value })} aria-describedby="st-lang-help" className="h-11 bg-card text-base" disabled={!canEdit}>
            {LOCALES.map((l) => <option key={l} value={l} lang={l}>{LOCALE_NAMES[l]}</option>)}
          </NativeSelect>
          <p id="st-lang-help" className="text-sm text-muted-foreground">{t("languageHint")}</p>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="st-slug" className="text-base">{t("link")}</Label>
          <div className="flex h-11 items-center rounded-md border border-input bg-card focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/40">
            <span className="ps-3 text-base text-muted-foreground">/store/</span>
            <input id="st-slug" value={form.slug} onChange={(e) => set({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} placeholder="sharma-shoes" maxLength={60} className="h-full min-w-0 flex-1 bg-transparent pe-3 text-base font-semibold outline-none" required disabled={!canEdit} />
          </div>
          {store && form.slug !== store.slug && <p className="text-sm text-amber-800">{t("linkWarning")}</p>}
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="grid content-start gap-2">
            <Label htmlFor="st-maps" className="text-base">Google Maps link</Label>
            <Input id="st-maps" type="url" value={form.mapsUrl ?? ""} onChange={(e) => set({ mapsUrl: e.target.value })} placeholder="https://maps.app.goo.gl/..." maxLength={500} className="h-11 bg-card text-base" disabled={!canEdit} />
          </div>
          <div className="grid content-start gap-2">
            <Label htmlFor="st-ig" className="text-base">Instagram link</Label>
            <Input id="st-ig" type="url" value={form.instagramUrl ?? ""} onChange={(e) => set({ instagramUrl: e.target.value })} placeholder="https://instagram.com/yourshop" maxLength={500} className="h-11 bg-card text-base" disabled={!canEdit} />
          </div>
        </div>
        <PhotoUpload label={t("logo")} value={form.logoUrl ?? ""} onChange={(logoUrl) => set({ logoUrl })} onBusyChange={setUploading} disabled={!canEdit} />
        <PhotoUpload label="Banner background photo (optional)" value={form.coverUrl ?? ""} onChange={(coverUrl) => set({ coverUrl })} onBusyChange={setUploading} disabled={!canEdit} />
        {canEdit && <Button type="submit" disabled={saving || uploading} className="h-12 rounded-full bg-[#0c0a09] text-xs font-semibold uppercase tracking-[0.2em] text-[#fafaf9] hover:bg-[#8a6f3f] sm:justify-self-start sm:px-8">{saving ? t("saving") : store ? t("save") : t("openShop")}</Button>}
      </form>

      <aside className="order-first lg:order-none" aria-label={t("preview")}>
        <div className="overflow-hidden rounded-[1.5rem] border border-border bg-[#fafaf9] shadow-float lg:sticky lg:top-20" style={boardVars(form.boardColor)}>
          {/* Live Mini Atelier Storefront Preview (matches /store/[slug]) */}
          <div className="flex h-5 items-center justify-center bg-[#0c0a09] text-[8px] font-medium uppercase tracking-[0.22em] text-[#d8c49a]">
            {form.upiId ? "Direct UPI & WhatsApp" : "Direct WhatsApp Orders"}
          </div>
          <div className="flex items-center justify-between border-b border-border bg-[#fafaf9]/95 px-3.5 py-2.5">
            <span className="truncate font-serif text-base font-semibold tracking-tight text-[#0c0a09]">
              {form.name.trim() || t("yourShop")}<span className="text-[#b49b67]">.</span>
            </span>
            <ShoppingBag className="size-3.5 shrink-0 text-[#0c0a09]" />
          </div>
          <div className="relative overflow-hidden border-b border-border bg-[#faf7f0] px-4 py-5 text-center">
            {form.coverUrl && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element -- live preview cover */}
                <img src={form.coverUrl} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-22" />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#fafaf9]/75 via-[#faf7f0]/80 to-[#fafaf9]" aria-hidden />
              </>
            )}
            <div className="relative">
              {(form.city || form.businessType === "BOUTIQUE") && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white/90 px-2.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.2em] text-[#8a6f3f]">
                  <span className="size-1 rounded-full bg-[#b49b67]" aria-hidden />
                  {form.businessType === "BOUTIQUE" ? "Boutique" : ""}
                  {form.city ? (form.businessType === "BOUTIQUE" ? ` · ${form.city}` : form.city) : ""}
                </span>
              )}
              <p className="mt-2 font-serif text-xl leading-tight font-normal text-[#0c0a09]">
                {form.name.trim() || t("yourShop")}
              </p>
              {form.description && (
                <p className="mt-1 line-clamp-2 text-[11px] leading-snug font-light text-stone-600">{form.description}</p>
              )}
              <div className="mt-3 flex justify-center gap-1.5">
                <span className="rounded-full bg-[#0c0a09] px-3 py-1 text-[8px] font-semibold uppercase tracking-[0.16em] text-[#fafaf9]">Browse</span>
                <span className="rounded-full border border-[#d6cec2] bg-white px-3 py-1 text-[8px] font-semibold uppercase tracking-[0.16em] text-[#0c0a09]">WhatsApp</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5 bg-[#fafaf9] p-3 max-lg:hidden">
            {(shelf.length ? shelf : [null, null]).map((p, i) => (
              <div key={p?.id ?? i} className="overflow-hidden rounded-xl border border-border bg-white p-1.5">
                <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg bg-[#f3ede3] text-stone-400">
                  {p ? (
                    // eslint-disable-next-line @next/next/no-img-element -- uploaded or external photo
                    <img src={p.images[0]} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Package className="size-5" />
                  )}
                </div>
                <div className="flex items-center justify-between gap-1 px-1 pt-2 pb-0.5">
                  <span className="font-serif text-xs font-semibold tabular-nums text-[#0c0a09]">{price(p?.price ?? 499)}</span>
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#0c0a09] px-2 py-0.5 text-[7px] font-semibold uppercase tracking-[0.14em] text-[#fafaf9]">
                    <MessageCircle className="size-2" /> Order
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}

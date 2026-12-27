"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Minus, Package, Plus, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SheetTitle } from "@/components/ui/sheet";
import type { PublicStore } from "@/lib/store/public";
import { cn } from "@/lib/utils";
import { savingOf } from "./use-cart";

export type StoreProduct = PublicStore["products"][number];

/** One product up close: photos to swipe, sizes to pick and the button that puts it on the slip */
export function ProductSheet({ product: p, price, onAdd, onShare }: { product: StoreProduct; price: (n: number) => string; onAdd: (variant: string | null, quantity: number, photo: Element | null) => void; onShare: () => void }) {
  const t = useTranslations("shop");
  const [variant, setVariant] = useState<string | null>(p.variants.length === 1 ? p.variants[0]! : null);
  const [quantity, setQuantity] = useState(1);
  const [slide, setSlide] = useState(0);
  // Counts the tries without a size, so the row shakes again each time
  const [missed, setMissed] = useState(0);
  const gallery = useRef<HTMLDivElement>(null);
  const saving = savingOf(p);
  const needsSize = p.variants.length > 0 && !variant;

  return (
    <div className="grid overflow-y-auto sm:grid-cols-2">
      <div className="relative bg-muted">
        {p.images.length ? (
          <div
            ref={gallery}
            className="flex aspect-square snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] sm:aspect-[4/5]"
            onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- photos come from any host the shop uses */}
            {p.images.map((src, i) => <img key={src} src={src} alt={i ? t("photo", { name: p.name, n: i + 1 }) : p.name} className="h-full w-full shrink-0 snap-center object-cover" />)}
          </div>
        ) : (
          <div className="flex aspect-[4/3] items-center justify-center text-muted-foreground sm:aspect-[4/5]"><Package className="size-10" /></div>
        )}
        {p.images.length > 1 && (
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden>
            {p.images.map((src, i) => <span key={src} className={cn("h-1.5 rounded-full bg-white shadow transition-[width,opacity]", i === slide ? "w-5" : "w-1.5 opacity-70")} />)}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-5 p-5">
        <div>
          <SheetTitle className="pe-8 text-2xl leading-tight font-bold">{p.name}</SheetTitle>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2.5 tabular-nums">
            <span className="narrow text-3xl font-extrabold">{price(p.price)}</span>
            {saving > 0 && (
              <>
                <span className="text-base text-muted-foreground line-through">{price(p.compareAtPrice!)}</span>
                <span className="font-semibold text-emerald-700">{t("save", { amount: price(saving) })}</span>
              </>
            )}
          </p>
          {p.description && <p className="mt-3 text-base leading-relaxed whitespace-pre-line text-muted-foreground">{p.description}</p>}
        </div>

        {p.variants.length > 0 && (
          <div>
            <p className={cn("mb-2 font-semibold", missed > 0 && needsSize && "text-destructive")} aria-live="polite">
              {needsSize ? (missed ? t("pickFirst") : t("pick")) : t("picked", { variant: variant ?? "" })}
            </p>
            <div key={missed} className={cn("flex flex-wrap gap-2", missed > 0 && needsSize && "nudge")} role="group" aria-label={t("options")}>
              {p.variants.map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={variant === v}
                  onClick={() => setVariant(v)}
                  className={cn(
                    "min-h-11 min-w-14 rounded-md border-2 px-3 text-base font-semibold transition-[background-color,color,border-color,transform] active:scale-95",
                    variant === v ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-foreground/50",
                    missed > 0 && needsSize && "border-destructive/50",
                  )}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-auto flex gap-2 pb-[env(safe-area-inset-bottom)]">
          <div className="flex h-12 items-center rounded-md border-2">
            <button type="button" className="flex h-full w-10 items-center justify-center disabled:opacity-30" disabled={quantity === 1} onClick={() => setQuantity((q) => q - 1)} aria-label={t("less")}><Minus className="size-4" /></button>
            <span className="min-w-6 text-center text-lg font-bold tabular-nums" aria-live="polite">{quantity}</span>
            <button type="button" className="flex h-full w-10 items-center justify-center" onClick={() => setQuantity((q) => Math.min(99, q + 1))} aria-label={t("more")}><Plus className="size-4" /></button>
          </div>
          <Button className="h-12 flex-1 text-base font-bold" onClick={() => (needsSize ? setMissed((n) => n + 1) : onAdd(variant, quantity, gallery.current))}>
            {t("addFor", { price: price(p.price * quantity) })}
          </Button>
          <Button variant="outline" className="size-12" onClick={onShare} aria-label={t("shareProduct", { name: p.name })}><Share2 className="size-5" /></Button>
        </div>
      </div>
    </div>
  );
}

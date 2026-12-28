"use client";

import { Check, ShoppingBag } from "lucide-react";
import { toast } from "sonner";

interface BagToastOptions {
  name: string;
  image?: string | null;
  variant?: string | null;
  quantity?: number;
  priceLabel: string;
  onViewBag: () => void;
}

/** Atelier dark-gold confirmation toast shown when an item is added to the store bag. */
export function showAddedToBagToast({
  name,
  image,
  variant,
  quantity = 1,
  priceLabel,
  onViewBag,
}: BagToastOptions) {
  toast.custom(
    (id) => (
      <div
        role="status"
        aria-live="polite"
        className="flex w-[min(92vw,390px)] items-center gap-3 rounded-2xl border border-[#b49b67]/45 bg-[#0c0a09] p-2.5 text-[#fafaf9] shadow-[0_18px_40px_-14px_rgba(12,10,9,0.55)] backdrop-blur-md"
      >
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element -- merchant product thumbnail
          <img
            src={image}
            alt=""
            className="size-11 shrink-0 rounded-xl border border-white/10 bg-stone-800 object-cover"
          />
        ) : (
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-stone-900 text-[#d8c49a]">
            <ShoppingBag className="size-4" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <p className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#d8c49a]">
            <Check className="size-3 stroke-[2.5]" /> Added to bag
          </p>
          <p className="truncate font-serif text-[14px] leading-snug text-[#fafaf9]">{name}</p>
          <p className="truncate text-[11px] tabular-nums text-stone-400">
            {variant ? `${variant} · ` : ""}
            {priceLabel}
            {quantity > 1 ? ` × ${quantity}` : ""}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            toast.dismiss(id);
            onViewBag();
          }}
          className="inline-flex h-8 shrink-0 items-center justify-center rounded-full bg-[#fafaf9] px-3 text-[10px] font-semibold uppercase tracking-[0.14em] whitespace-nowrap text-[#0c0a09] transition-colors hover:bg-[#d8c49a]"
        >
          View Bag
        </button>
      </div>
    ),
    { duration: 3000 },
  );
}

import Link from "next/link";
import { ArrowRight, Package } from "lucide-react";
import type { BazaarProduct } from "@/lib/store/directory";
import { formatPrice } from "@/lib/store/format";

/** Clean real-photo catalog row — zero tinted overlays or floating clutter */
export function DealsStrip({
  hi,
  products,
  city,
}: {
  hi: boolean;
  products: BazaarProduct[];
  city: string;
}) {
  if (products.length === 0) return null;
  const href = city !== "ALL" ? `/bazaar?deal=1&city=${encodeURIComponent(city)}` : "/bazaar?deal=1";

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-6 flex items-end justify-between gap-4 border-b border-border pb-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
            {hi ? "चर्चित सामान और ऑफ़र" : "Featured Products"}
          </h2>
        </div>
        <Link href={href} className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-foreground hover:text-primary">
          {hi ? "सब देखें" : "View all"} <ArrowRight className="size-4" />
        </Link>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2 [scrollbar-width:none] sm:grid sm:grid-cols-3 sm:overflow-visible lg:grid-cols-4">
        {products.slice(0, 8).map((p) => {
          const off = p.compareAtPrice && p.compareAtPrice > p.price ? Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100) : 0;
          const low = p.stock !== null && p.stock > 0 && p.stock <= 5;
          return (
            <Link
              key={p.id}
              href={`/store/${p.storeSlug}?p=${encodeURIComponent(p.id)}`}
              className="group card-lift flex w-48 shrink-0 flex-col overflow-hidden rounded-2xl border border-border bg-white sm:w-auto"
            >
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-muted">
                {p.image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- clean unfiltered product photo
                  <img
                    src={p.image}
                    alt={p.name}
                    loading="lazy"
                    className="img-zoom h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground">
                    <Package className="size-8" />
                  </div>
                )}
                {off > 0 && (
                  <span className="tag-pop absolute start-2.5 top-2.5 rounded-md bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">
                    −{off}%
                  </span>
                )}
              </div>

              <div className="p-3.5">
                <p className="truncate text-xs text-muted-foreground">
                  {p.storeName}{low ? ` · ${hi ? `${p.stock} बचे` : `${p.stock} left`}` : ""}
                </p>
                <p className="mt-0.5 line-clamp-1 text-sm font-semibold text-foreground group-hover:underline">
                  {p.name}
                </p>
                <div className="mt-1 flex items-baseline gap-2 tabular-nums">
                  <span className="text-sm font-bold text-foreground">{formatPrice(p.price, p.currency)}</span>
                  {p.compareAtPrice && p.compareAtPrice > p.price && (
                    <span className="text-xs text-muted-foreground line-through">
                      {formatPrice(p.compareAtPrice, p.currency)}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

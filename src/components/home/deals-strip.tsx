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
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
            {hi ? "लाइव स्टॉक" : "Live Catalog"}
          </p>
          <h2 className="mt-0.5 text-xl font-bold tracking-tight sm:text-2xl">
            {hi ? "चर्चित सामान और ऑफ़र" : "Featured Products"}
          </h2>
        </div>
        <Link href={href} className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-foreground hover:text-primary">
          {hi ? "सब देखें" : "View all"} <ArrowRight className="size-4" />
        </Link>
      </div>

      <div className="-mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-4">
        {products.slice(0, 8).map((p) => {
          const off = p.compareAtPrice && p.compareAtPrice > p.price ? Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100) : 0;
          const low = p.stock !== null && p.stock > 0 && p.stock <= 5;
          return (
            <Link
              key={p.id}
              href={`/store/${p.storeSlug}?p=${encodeURIComponent(p.id)}`}
              className="group card-lift flex w-[68vw] max-w-[230px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-border bg-white sm:w-auto sm:max-w-none"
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
                  <span className="tag-pop absolute start-2.5 top-2.5 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold text-primary-foreground shadow-sm">
                    −{off}%
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col p-3.5">
                <p className="flex items-center gap-1.5 truncate text-[11px] font-medium text-muted-foreground">
                  <span className="truncate">{p.storeName}</span>
                  {low && (
                    <span className="shrink-0 text-amber-700">· {hi ? `${p.stock} बचे` : `${p.stock} left`}</span>
                  )}
                </p>
                <p className="mt-1 line-clamp-1 text-sm font-semibold text-foreground group-hover:underline">
                  {p.name}
                </p>
                <div className="mt-auto flex items-baseline gap-2 pt-1.5 tabular-nums">
                  <span className="text-[15px] font-extrabold text-foreground">{formatPrice(p.price, p.currency)}</span>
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

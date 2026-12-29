import Link from "next/link";
import { ArrowRight, Package } from "lucide-react";
import type { BazaarProduct } from "@/lib/store/directory";
import { formatPrice, productHref } from "@/lib/store/format";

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
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div data-reveal-head className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#8a6f3f]">
            {hi ? "लाइव स्टॉक" : "Live Catalog"}
          </p>
          <h2 className="mt-1 font-serif text-2xl font-normal tracking-tight sm:text-4xl">
            {hi ? "चर्चित सामान और ऑफ़र" : "Featured Pieces"}
          </h2>
        </div>
        <Link prefetch={false} href={href} className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground transition-colors hover:text-[#8a6f3f]">
          {hi ? "सब देखें" : "View all"} <ArrowRight className="size-3.5" />
        </Link>
      </div>
      <div data-reveal-rule className="mb-7 h-px w-full origin-left bg-border" />

      <div data-reveal-group className="-mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:px-0 lg:grid-cols-4">
        {products.slice(0, 8).map((p) => {
          const off = p.compareAtPrice && p.compareAtPrice > p.price ? Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100) : 0;
          const low = p.stock !== null && p.stock > 0 && p.stock <= 5;
          return (
            <Link prefetch={false}
              key={p.id}
              data-reveal-item
              href={productHref(p.storeSlug, { id: p.id, name: p.name })}
              className="group card-lift flex w-[68vw] max-w-[235px] shrink-0 snap-start flex-col overflow-hidden rounded-[1.4rem] border border-border bg-white p-2.5 sm:w-auto sm:max-w-none"
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[#f3ede3]">
                {p.image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- clean unfiltered full-bleed product photo
                  <img src={p.image} alt={p.name} loading="lazy" className="img-zoom h-full w-full object-cover object-center" />
                ) : (
                  <div className="flex h-full items-center justify-center text-stone-400">
                    <Package className="size-8" />
                  </div>
                )}
                {off > 0 && (
                  <span className="tag-pop absolute start-2.5 top-2.5 rounded-full bg-[#0c0a09]/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#fafaf9] backdrop-blur-md">
                    −{off}%
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col px-1.5 pt-3 pb-1">
                <p className="flex items-center gap-1.5 truncate text-[10px] font-medium uppercase tracking-[0.16em] text-stone-400">
                  <span className="truncate">{p.storeName}</span>
                  {low && (
                    <span className="shrink-0 normal-case tracking-normal text-[#8a6f3f]">· {hi ? `${p.stock} बचे` : `${p.stock} left`}</span>
                  )}
                </p>
                <p className="mt-1 line-clamp-1 font-serif text-[17px] leading-snug text-foreground transition-colors group-hover:text-[#8a6f3f]">
                  {p.name}
                </p>
                <div className="mt-auto flex items-baseline gap-2 pt-2 tabular-nums">
                  <span className="font-serif text-base font-semibold text-foreground">{formatPrice(p.price, p.currency)}</span>
                  {p.compareAtPrice && p.compareAtPrice > p.price && (
                    <span className="text-[11px] text-stone-400 line-through">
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

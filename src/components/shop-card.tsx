import Link from "next/link";
import { ArrowRight, MapPin, MessageCircle } from "lucide-react";
import type { BazaarStore } from "@/lib/store/directory";

interface ShopCardProps {
  shop: BazaarStore;
  appName: string;
  hi?: boolean;
  showCategories?: boolean;
}

/** Shared Atelier shop card used identically by `/` and `/bazaar` */
export function ShopCard({ shop, appName, hi = false, showCategories = false }: ShopCardProps) {
  return (
    <article className="group card-lift flex flex-col overflow-hidden rounded-[1.4rem] border border-border bg-white p-2.5">
      <Link prefetch={false} href={`/store/${shop.slug}`} className="block aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#f3ede3]">
        {shop.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element -- clean unfiltered full-bleed store photo
          <img src={shop.coverImage} alt={shop.name} loading="lazy" className="img-zoom h-full w-full object-cover object-center" />
        ) : shop.logoUrl ? (
          <div className="flex h-full items-center justify-center bg-[#faf7f0] p-6">
            {/* eslint-disable-next-line @next/next/no-img-element -- shop logo fallback when no cover photo */}
            <img src={shop.logoUrl} alt={`${shop.name} logo`} loading="lazy" className="size-20 rounded-full border border-border bg-white object-cover shadow-sm" />
          </div>
        ) : (
          <div className="flex h-full items-center justify-center font-serif text-2xl text-stone-500">
            {shop.name}
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col px-1.5 pt-3.5 pb-1">
        <div className="flex items-start justify-between gap-2">
          <Link prefetch={false} href={`/store/${shop.slug}`} className="flex min-w-0 flex-1 items-center gap-2.5 text-[#0c0a09] transition-colors hover:text-[#8a6f3f]">
            {shop.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- shop logo emblem
              <img src={shop.logoUrl} alt={`${shop.name} logo`} loading="lazy" className="size-9 shrink-0 rounded-full border border-border bg-white object-cover shadow-xs" />
            )}
            <span className="min-w-0 truncate font-serif text-lg leading-snug sm:text-xl">{shop.name}</span>
          </Link>
          <div className="flex shrink-0 items-center gap-1 pt-0.5">
            {shop.businessType === "BOUTIQUE" && (
              <span className="rounded-full bg-[#f3ede3] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-stone-700">
                {hi ? "बुटीक" : "Atelier"}
              </span>
            )}
            {shop.takesUpi && (
              <span className="rounded-full border border-[#b49b67]/35 bg-[#faf7f0] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#8a6f3f]">
                UPI
              </span>
            )}
          </div>
        </div>

        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] tabular-nums text-stone-500">
          {shop.city && (
            <>
              <span className="inline-flex items-center gap-1 text-stone-700">
                <MapPin className="size-3 text-[#8a6f3f]" /> {shop.city}
              </span>
              <span aria-hidden>·</span>
            </>
          )}
          <span>{shop.productCount} {shop.productCount === 1 ? "item" : "items"}</span>
          {shop.ordersCount > 0 && (
            <>
              <span aria-hidden>·</span>
              <span>{shop.ordersCount} {shop.ordersCount === 1 ? "order" : "orders"}</span>
            </>
          )}
        </p>

        {shop.description && <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-stone-500 sm:text-sm">{shop.description}</p>}

        {showCategories && shop.categories.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {shop.categories.slice(0, 3).map((cat) => (
              <Link prefetch={false}
                key={cat.slug}
                href={`/bazaar/${cat.slug}`}
                className="rounded-full border border-border bg-[#faf7f0] px-2.5 py-0.5 text-[10px] font-semibold text-stone-700 transition-colors hover:border-[#b49b67] hover:text-[#8a6f3f]"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        )}

        <div className="mt-auto flex items-center gap-2 pt-4">
          <Link prefetch={false}
            href={`/store/${shop.slug}`}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0c0a09] px-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#fafaf9] transition-colors hover:bg-[#8a6f3f]"
          >
            {shop.businessType === "BOUTIQUE"
              ? hi ? "बुक / देखें" : "Book / View"
              : hi ? "वेबसाइट खोलें" : "Visit Store"}{" "}
            <ArrowRight className="size-3.5" />
          </Link>
          <a
            href={`https://wa.me/${shop.whatsappNumber}?text=${encodeURIComponent(`Hi ${shop.name}, I found your shop on ${appName}.`)}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Message ${shop.name} on WhatsApp`}
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border text-[#0c7a43] transition-colors hover:border-[#0c7a43] hover:bg-[#0c7a43]/5"
          >
            <MessageCircle className="size-4" />
          </a>
        </div>
      </div>
    </article>
  );
}

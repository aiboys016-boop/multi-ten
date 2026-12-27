import Link from "next/link";
import { ArrowRight, MapPin, MessageCircle } from "lucide-react";
import type { BazaarStore } from "@/lib/store/directory";

interface ShopCardProps {
  shop: BazaarStore;
  appName: string;
  hi?: boolean;
  showCategories?: boolean;
}

/** Shared pure-white + Cobalt shop card used identically by `/` and `/bazaar` */
export function ShopCard({ shop, appName, hi = false, showCategories = false }: ShopCardProps) {
  return (
    <article className="group card-lift flex flex-col overflow-hidden rounded-2xl border border-border bg-white">
      <Link href={`/store/${shop.slug}`} className="block aspect-[16/10] w-full overflow-hidden bg-muted">
        {shop.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element -- clean unfiltered store photo or Drive proxy
          <img src={shop.coverImage} alt={shop.name} loading="lazy" className="img-zoom h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-2xl font-extrabold text-muted-foreground">
            {shop.name}
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/store/${shop.slug}`} className="min-w-0 text-base font-bold text-foreground hover:underline">
            {shop.name}
          </Link>
          <div className="flex shrink-0 items-center gap-1">
            {shop.businessType === "BOUTIQUE" && (
              <span className="tag-pop rounded-md bg-muted px-2 py-0.5 text-[11px] font-bold text-foreground">
                {hi ? "बुटीक" : "Services"}
              </span>
            )}
            {shop.takesUpi && (
              <span className="tag-pop rounded-md bg-accent px-2 py-0.5 text-[11px] font-bold text-primary">
                UPI
              </span>
            )}
          </div>
        </div>

        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums text-muted-foreground">
          {shop.city && (
            <>
              <span className="inline-flex items-center gap-1 text-foreground">
                <MapPin className="size-3 text-primary" /> {shop.city}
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

        {shop.description && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{shop.description}</p>}

        {showCategories && shop.categories.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {shop.categories.slice(0, 3).map((cat) => (
              <Link
                key={cat.slug}
                href={`/bazaar/${cat.slug}`}
                className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-semibold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        )}

        <div className="mt-auto flex items-center gap-2 pt-4">
          <Link
            href={`/store/${shop.slug}`}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            {shop.businessType === "BOUTIQUE"
              ? hi ? "बुक / देखें" : "Book / View"
              : hi ? "वेबसाइट खोलें" : "Visit Website"}{" "}
            <ArrowRight className="size-4" />
          </Link>
          <a
            href={`https://wa.me/${shop.whatsappNumber}?text=${encodeURIComponent(`Hi ${shop.name}, I found your shop on ${appName}.`)}`}
            target="_blank"
            rel="noreferrer"
            aria-label={`Message ${shop.name} on WhatsApp`}
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-border text-[#0c7a43] transition-colors hover:border-[#0c7a43]"
          >
            <MessageCircle className="size-4" />
          </a>
        </div>
      </div>
    </article>
  );
}

export const currencySymbol = (currency: string) => (currency === "INR" ? "₹" : `${currency} `);
export const formatPrice = (amount: number, currency: string) => `${currencySymbol(currency)}${amount.toLocaleString("en-IN")}`;

/** Pure URL slug from a product name (ASCII-safe; falls back to empty string for non-Latin names). */
export function toProductSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
    .replace(/-+$/g, "");
}

/** Unique URL segment for a product; uses clean slug when unambiguous, else `slug--id`. */
export function productHref(
  storeSlug: string,
  product: { id: string; name: string },
  siblings?: readonly { id: string; name: string }[],
): string {
  const base = toProductSlug(product.name);
  if (!base) return `/store/${storeSlug}/item/${encodeURIComponent(product.id)}`;
  const hasDup = siblings?.some((s) => s.id !== product.id && toProductSlug(s.name) === base);
  const seg = hasDup ? `${base}--${product.id}` : base;
  return `/store/${storeSlug}/item/${encodeURIComponent(seg)}`;
}

/** Resolves a product by exact ID, `slug--id` suffix, or unique pure slug (100% legacy-safe). */
export function findProductBySegment<T extends { id: string; name: string }>(products: readonly T[], segment: string): T | undefined {
  let raw = segment;
  try {
    raw = decodeURIComponent(segment);
  } catch {
    return undefined;
  }
  const byId = products.find((p) => p.id === raw);
  if (byId) return byId;
  const bySuffix = products.find((p) => raw.endsWith(`--${p.id}`));
  if (bySuffix) return bySuffix;
  const normalized = raw.toLowerCase();
  return products.find((p) => toProductSlug(p.name) === normalized);
}

/** Forces Cloudinary `og:image` URLs to JPEG so WhatsApp's link preview crawler reliably renders the photo card. */
export function whatsappOgImage(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  const marker = "/image/upload/";
  const idx = url.indexOf(marker);
  if (idx === -1 || !url.includes("res.cloudinary.com/")) return url;
  const prefix = url.slice(0, idx + marker.length);
  const rest = url.slice(idx + marker.length).replace(/^[^/]*f_[^/]*\//, "");
  return `${prefix}f_jpg,q_auto:good,w_1200,h_1200,c_limit/${rest}`;
}

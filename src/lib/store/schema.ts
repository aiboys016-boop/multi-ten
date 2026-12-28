import { z } from "zod";
import { LOCALES } from "@/i18n/config";
import { BOARD_COLORS } from "./theme";
import { cleanPaymentRef, cleanUpiId, PAYMENT_REF, UPI_ID } from "./upi";
import { isValidPhone, normalizePhone } from "@/lib/whatsapp/phone";

/**
 * A phone number as WhatsApp needs it: digits with country code. Indian shops and their customers
 * type 10 digits (or 0… / +91 …), so those get 91. Null when it can't be a working number.
 */
export function storePhone(raw: string, indian: boolean): string | null {
  const digits = normalizePhone(raw, indian ? "91" : "");
  if (indian && digits.startsWith("91")) return /^91[6-9]\d{9}$/.test(digits) ? digits : null;
  return isValidPhone(digits) && digits.length >= 10 ? digits : null;
}

/** Stands in for the demo shop's number, so demo orders reach nobody. Not a number anyone can have */
export const DEMO_STORE_PHONE = "910000000000";

export const isIndianNumber = (digits: string) => /^91\d{10}$/.test(digits);

/** Allows only https:// URLs or single-slash relative paths (blocks javascript:, data:, http:, //evil.com, /\evil.com) */
export function isSafeImageUrl(v: string): boolean {
  if (/^\/(?![/\\])/.test(v)) return true;
  try {
    return new URL(v).protocol === "https:";
  } catch {
    return false;
  }
}

export const safeImageUrlSchema = z.string().trim().max(500).refine(isSafeImageUrl, "The photo link must use https:// or start with /.");

const GOOGLE_MAPS_TLDS = new Set([
  "com", "co.in", "co.uk", "com.au", "ca", "de", "fr", "es", "it", "nl",
  "ae", "sg", "jp", "co.nz", "com.br", "com.mx", "co.za", "ie", "ch",
  "at", "be", "se", "no", "dk", "fi", "pl", "pt",
]);

function isAllowedMapsUrl(v: string): boolean {
  if (!v) return true;
  try {
    const u = new URL(v);
    if (u.protocol !== "https:" || u.username || u.password) return false;
    const h = u.hostname.toLowerCase();
    if (h === "maps.app.goo.gl") return true;
    if (h === "goo.gl") return u.pathname.startsWith("/maps");
    const m = /^(?:maps\.|(?:www\.)?)google\.([a-z.]+)$/.exec(h);
    if (!m || !GOOGLE_MAPS_TLDS.has(m[1]!)) return false;
    return h.startsWith("maps.google.") || u.pathname.startsWith("/maps");
  } catch {
    return false;
  }
}

function isAllowedInstagramUrl(v: string): boolean {
  if (!v) return true;
  try {
    const u = new URL(v);
    if (u.protocol !== "https:") return false;
    const h = u.hostname.toLowerCase();
    return h === "instagram.com" || h === "www.instagram.com";
  } catch {
    return false;
  }
}

export const storeSettingsSchema = z.object({
  name: z.string().trim().min(2, "Enter your shop name.").max(80),
  slug: z
    .string()
    .trim()
    .min(2, "The store link needs at least 2 characters.")
    .max(60)
    .regex(/^[a-z0-9-]+$/, "The store link can only contain small letters, numbers and hyphens."),
  description: z.string().trim().max(300).optional().nullable(),
  city: z.string().trim().max(60).optional().nullable(),
  businessType: z.enum(["SHOP", "BOUTIQUE"]).optional(),
  whatsappNumber: z.string().trim().min(1, "Enter your WhatsApp number.").max(25),
  currency: z.string().trim().length(3, "Use a 3-letter currency code, e.g. INR.").toUpperCase().default("INR"),
  logoUrl: safeImageUrlSchema.or(z.literal("")).optional().nullable(),
  // Left out = unchanged
  coverUrl: safeImageUrlSchema.or(z.literal("")).optional().nullable(),
  mapsUrl: z.string().trim().max(500).refine(isAllowedMapsUrl, "Enter a valid https:// Google Maps link.").optional().nullable(),
  instagramUrl: z.string().trim().max(500).refine(isAllowedInstagramUrl, "Enter a valid https://instagram.com/... link.").optional().nullable(),
  isActive: z.boolean().optional(),
  boardColor: z.enum(BOARD_COLORS).optional(),
  language: z.enum(LOCALES).optional(),
  // "" or null = no UPI payment
  upiId: z.string().transform(cleanUpiId).refine((v) => !v || UPI_ID.test(v), "Enter a UPI ID like 9876543210@ybl. You find it in your UPI app under your profile.").nullable().optional(),
  upiBusiness: z.boolean().optional(),
});

const productFields = z.object({
  name: z.string().trim().min(1, "Enter the product name.").max(120),
  description: z.string().trim().max(1000).nullable(),
  price: z.coerce.number("Enter the price.").int("Use a whole number for the price.").min(1, "Enter the price.").max(10_000_000),
  compareAtPrice: z.coerce.number().int("Use a whole number for the MRP.").min(0).max(10_000_000).nullable(),
  categoryId: z.string().nullable(),
  images: z.array(safeImageUrlSchema).max(2, "Up to 2 photos per product."),
  variants: z.array(z.string().trim().min(1).max(40)).max(20, "Up to 20 sizes or variants."),
  isAvailable: z.boolean(),
  // Left in stock; null (or left out) means the shop doesn't count
  stock: z.coerce.number("Enter how many are left.").int("Use a whole number.").min(0).max(1_000_000).nullable(),
});

export const productCreateSchema = productFields.partial().required({ name: true, price: true });
// Only the fields that are sent change
export const productUpdateSchema = productFields.partial().extend({ id: z.string().min(1) });

export const GIFT_WRAP_FEE_INR = 99;

/** Server-controlled gift box + printed card fee (INR only so other currencies aren't overcharged). */
export function giftWrapFee(currency: string): number {
  return currency === "INR" ? GIFT_WRAP_FEE_INR : 0;
}

export const orderSchema = z.object({
  customerName: z.string().trim().min(1, "Enter your name.").max(80),
  customerPhone: z.string().trim().min(1, "Enter your WhatsApp number.").max(25),
  customerNote: z.string().trim().max(300).optional().default(""),
  // Optional gift box & printed card upsell (fee computed server-side from giftWrapFee)
  giftWrap: z.boolean().optional().default(false),
  giftMessage: z.string().trim().max(120, "Keep the card message under 120 characters.").optional().default(""),
  // The buyer ticked "send me offers on WhatsApp"
  marketingConsent: z.boolean().optional().default(false),
  // What the buyer reads the shop in: for the errors and the WhatsApp message
  language: z.enum(LOCALES).optional(),
  // Optional buyer promo code (validated server-side against this store's active coupons)
  couponCode: z.string().trim().max(24).optional().default(""),
  // Cloudflare Turnstile token (verified server-side when TURNSTILE_SECRET is configured)
  turnstileToken: z.string().max(2048).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(99),
        variant: z.string().trim().max(40).optional().nullable(),
        // The price the buyer saw; the order is refused if it has changed since
        price: z.number().int().optional(),
      }),
    )
    .min(1, "Your cart is empty.")
    .max(50),
});

/** "I have paid", with the transaction number when the buyer has it at hand */
export const paymentClaimSchema = z.object({
  orderId: z.string().min(1).max(60),
  ref: z.string().max(60).transform(cleanPaymentRef).refine((v) => !v || PAYMENT_REF.test(v), "ref").optional().default(""),
  language: z.enum(LOCALES).optional(),
});

export const storeCouponCreateSchema = z.object({
  code: z.string().trim().min(3, "Coupon code needs at least 3 characters.").max(20),
  type: z.enum(["PERCENT", "FLAT"]),
  value: z.coerce.number().int().min(1, "Enter a discount value.").max(100_000),
  minOrder: z.coerce.number().int().min(0).max(1_000_000).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export type OrderInput = z.infer<typeof orderSchema>;

/** Why a cart line can't be ordered as it is; the storefront updates the cart with it */
export interface OrderIssue {
  productId: string;
  variant: string | null;
  reason: "unavailable" | "variant" | "price" | "stock";
  price?: number;
  /** For "stock": how many are actually left */
  available?: number;
}

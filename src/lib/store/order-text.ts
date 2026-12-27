import type { Order, OrderStatus } from "@/app/app/store/types";
import { formatPrice } from "./format";
import { payPath } from "./upi";

export type Pile = "new" | "confirmed" | "done" | "cancelled";
export const pileOf = (s: OrderStatus): Pile => (s === "CONFIRMED" ? "confirmed" : s === "COMPLETED" ? "done" : s === "CANCELLED" ? "cancelled" : "new");
/** The next step of an order; `label` is a key of counter.step in the messages */
export const NEXT_STEP: Partial<Record<Pile, { label: "confirm" | "deliver"; status: OrderStatus }>> = {
  new: { label: "confirm", status: "CONFIRMED" },
  confirmed: { label: "deliver", status: "COMPLETED" },
};

/** What a message about an order says about the shop */
export interface ShopVoice {
  name: string;
  slug: string;
  currency: string;
  language: string;
  upiId: string | null;
  mapsUrl?: string | null;
}

export type OrderQuickKind = "packed" | "shipped" | "review";
export type CustomerQuickKind = "refill" | "review" | "offer";

// In the shop's language, not the language of whoever is at the counter, so these aren't in messages/
const TEXT = {
  en: {
    hi: (name: string) => (name ? `Hi ${name}!` : "Hi!"),
    new: (shop: string, no: number, total: string) => `This is ${shop}. We got your order #${no} (${total}).`,
    confirmed: (shop: string, no: number, total: string) => `Your order #${no} (${total}) from ${shop} is confirmed. We will tell you when it is on its way.`,
    done: (shop: string) => `Thank you for ordering from ${shop}. Did everything arrive well?`,
    cancelled: (shop: string, no: number) => `We are sorry, ${shop} can't complete your order #${no}.`,
    pay: "Pay by UPI here:",
    packed: (shop: string, no: number) => `Your order #${no} from ${shop} is packed and ready.`,
    shipped: (shop: string, no: number) => `Your order #${no} from ${shop} is on the way!`,
    reviewOrder: (shop: string, maps?: string | null) =>
      maps
        ? `Hope you loved your order from ${shop}! Could you share a quick Google review? ${maps}`
        : `Hope you loved your order from ${shop}! Reply with your feedback anytime — it means a lot.`,
    refill: (shop: string, url: string) => `Friendly reminder from ${shop} — time to restock your regular items? Reply here or order in 2 taps: ${url}`,
    reviewBuyer: (shop: string, maps?: string | null) =>
      maps
        ? `Thank you for shopping with ${shop}! A quick Google review helps our local shop a lot: ${maps}`
        : `Thank you for shopping with ${shop}! How did you like your last order? Reply anytime.`,
    offer: (shop: string, url: string) => `New arrivals & offers are live at ${shop}! Browse latest stock & order on WhatsApp: ${url}`,
  },
  hi: {
    hi: (name: string) => (name ? `नमस्ते ${name} जी!` : "नमस्ते!"),
    new: (shop: string, no: number, total: string) => `${shop} से बोल रहे हैं। आपका ऑर्डर #${no} (${total}) मिल गया है।`,
    confirmed: (shop: string, no: number, total: string) => `${shop} से आपका ऑर्डर #${no} (${total}) पक्का हो गया है। सामान निकलते ही आपको बता देंगे।`,
    done: (shop: string) => `${shop} से ख़रीदने के लिए धन्यवाद। सब कुछ ठीक से मिल गया?`,
    cancelled: (shop: string, no: number) => `माफ़ कीजिए, ${shop} आपका ऑर्डर #${no} पूरा नहीं कर पाएगा।`,
    pay: "UPI से पैसे यहाँ दें:",
    packed: (shop: string, no: number) => `${shop} से आपका ऑर्डर #${no} पैक हो गया है और तैयार है।`,
    shipped: (shop: string, no: number) => `${shop} से आपका ऑर्डर #${no} निकल चुका है, जल्द पहुँच रहा है!`,
    reviewOrder: (shop: string, maps?: string | null) =>
      maps
        ? `उम्मीद है ${shop} से आपका सामान पसंद आया होगा! कृपया एक छोटा Google रिव्यू दे दें: ${maps}`
        : `उम्मीद है ${shop} से आपका सामान पसंद आया होगा! अपना फ़ीडबैक यहीं लिख सकते हैं।`,
    refill: (shop: string, url: string) => `${shop} से छोटा रिमाइंडर — क्या आपका रोज़मर्रा का सामान ख़त्म होने वाला है? यहीं रिप्लाई करें या लिंक से ऑर्डर करें: ${url}`,
    reviewBuyer: (shop: string, maps?: string | null) =>
      maps
        ? `${shop} से ख़रीदने के लिए धन्यवाद! एक छोटा Google रिव्यू हमारे लोकल स्टोर की बहुत मदद करता है: ${maps}`
        : `${shop} से ख़रीदने के लिए धन्यवाद! पिछला ऑर्डर कैसा लगा? हमें रिप्लाई करके बताएं।`,
    offer: (shop: string, url: string) => `${shop} पर नया स्टॉक और ऑफ़र लाइव हैं! लेटेस्ट आइटम देखें और सीधे ऑर्डर करें: ${url}`,
  },
};

function cleanWaDigits(raw: string | null | undefined, currency: string): string | null {
  if (!raw) return null;
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 10 && currency === "INR") digits = `91${digits}`;
  return digits.length >= 8 && digits.length <= 15 ? digits : null;
}

function waUrl(digits: string, message: string): string {
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

function storeLink(origin: string, slug: string): string {
  const base = origin.replace(/\/$/, "");
  return base ? `${base}/store/${slug}` : `/store/${slug}`;
}

function safeMapsUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

/** What to tell the buyer about this order right now, with the way to pay while it is unpaid */
export function orderMessage(o: Order, shop: ShopVoice, origin: string) {
  const text = TEXT[shop.language as keyof typeof TEXT] ?? TEXT.en;
  const pile = pileOf(o.status);
  const body = `${text.hi(o.customerName?.split(" ")[0] ?? "")} ${text[pile](shop.name, o.orderNumber, formatPrice(o.totalAmount, shop.currency))}`;
  const owes = shop.upiId && o.payment === "UNPAID" && (pile === "new" || pile === "confirmed");
  return owes ? `${body}\n\n${text.pay}\n${origin}${payPath(shop.slug, o.id)}` : body;
}

/** A WhatsApp chat with the buyer, opened with that message */
export const chatLink = (o: Order, shop: ShopVoice, origin: string) => `https://wa.me/${(o.customerPhone ?? "").replace(/\D/g, "")}?text=${encodeURIComponent(orderMessage(o, shop, origin))}`;

/** 1-tap order lifecycle WhatsApp links (Packed, Shipped, Review) — zero paid API, zero ban risk */
export function orderStatusLink(o: Order, shop: ShopVoice, kind: OrderQuickKind): string | null {
  const digits = cleanWaDigits(o.customerPhone, shop.currency);
  if (!digits) return null;
  const text = TEXT[shop.language as keyof typeof TEXT] ?? TEXT.en;
  const first = o.customerName?.trim().split(/\s+/)[0] ?? "";
  const body =
    kind === "packed"
      ? text.packed(shop.name, o.orderNumber)
      : kind === "shipped"
        ? text.shipped(shop.name, o.orderNumber)
        : text.reviewOrder(shop.name, safeMapsUrl(shop.mapsUrl));
  return waUrl(digits, `${text.hi(first)} ${body}`);
}

/** 1-tap retention WhatsApp links for /app/customers (Refill reminder, Review request, Offer ping) */
export function customerMessageLink(
  rawPhone: string | null | undefined,
  shop: Pick<ShopVoice, "name" | "slug" | "currency" | "language" | "mapsUrl">,
  origin: string,
  kind: CustomerQuickKind,
  buyerName?: string | null,
): string | null {
  const digits = cleanWaDigits(rawPhone, shop.currency);
  if (!digits) return null;
  const text = TEXT[shop.language as keyof typeof TEXT] ?? TEXT.en;
  const first = buyerName?.trim().split(/\s+/)[0] ?? "";
  const url = storeLink(origin, shop.slug);
  const body =
    kind === "refill"
      ? text.refill(shop.name, url)
      : kind === "review"
        ? text.reviewBuyer(shop.name, safeMapsUrl(shop.mapsUrl))
        : text.offer(shop.name, url);
  return waUrl(digits, `${text.hi(first)} ${body}`);
}

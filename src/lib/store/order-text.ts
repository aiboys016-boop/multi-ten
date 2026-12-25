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
}

// In the shop's language, not the language of whoever is at the counter, so these aren't in messages/
const TEXT = {
  en: {
    hi: (name: string) => (name ? `Hi ${name}!` : "Hi!"),
    new: (shop: string, no: number, total: string) => `This is ${shop}. We got your order #${no} (${total}).`,
    confirmed: (shop: string, no: number, total: string) => `Your order #${no} (${total}) from ${shop} is confirmed. We will tell you when it is on its way.`,
    done: (shop: string) => `Thank you for ordering from ${shop}. Did everything arrive well?`,
    cancelled: (shop: string, no: number) => `We are sorry, ${shop} can't complete your order #${no}.`,
    pay: "Pay by UPI here:",
  },
  hi: {
    hi: (name: string) => (name ? `नमस्ते ${name} जी!` : "नमस्ते!"),
    new: (shop: string, no: number, total: string) => `${shop} से बोल रहे हैं। आपका ऑर्डर #${no} (${total}) मिल गया है।`,
    confirmed: (shop: string, no: number, total: string) => `${shop} से आपका ऑर्डर #${no} (${total}) पक्का हो गया है। सामान निकलते ही आपको बता देंगे।`,
    done: (shop: string) => `${shop} से ख़रीदने के लिए धन्यवाद। सब कुछ ठीक से मिल गया?`,
    cancelled: (shop: string, no: number) => `माफ़ कीजिए, ${shop} आपका ऑर्डर #${no} पूरा नहीं कर पाएगा।`,
    pay: "UPI से पैसे यहाँ दें:",
  },
};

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

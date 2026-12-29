import type { ShopTranslator } from "@/i18n/shop";
import { getEntitlements } from "@/lib/billing/entitlements";
import { db } from "@/lib/db";
import { UserInputError } from "@/lib/errors";
import { publish } from "@/lib/realtime";
import { getStoreFeatures, giftFeeForStore } from "@/lib/settings";
import { computeCouponDiscount, normalizeCouponCode } from "./coupon";
import { formatPrice, productHref } from "./format";
import { env } from "@/lib/env";
import { isIndianNumber, storePhone, type OrderInput, type OrderIssue } from "./schema";

/** The race for the last packet: the stock was there at the check and gone at the write */
class StockShort extends Error {
  constructor(readonly productId: string, readonly available: number) {
    super("stock");
  }
}

export type PlacedOrder =
  | { status: "placed"; orderId: string; orderNumber: number; totalAmount: number; whatsappUrl: string }
  | { status: "closed" }
  // Nothing was ordered: something in the cart is no longer as the buyer saw it
  | { status: "changed"; issues: OrderIssue[] };

/** The buyer's phone number with country code; Indian shops accept plain 10-digit numbers */
export function buyerPhone(raw: string, storeNumber: string, t: ShopTranslator): string {
  const indian = isIndianNumber(storeNumber);
  const phone = storePhone(raw, indian);
  if (!phone) throw new UserInputError(t(indian ? "error.phone" : "error.phoneAbroad"));
  return phone;
}

/** Saves a public store order with prices from the database and returns its WhatsApp message link */
export async function placeOrder(store: { id: string; orgId: string; slug: string; name: string; currency: string; whatsappNumber: string; isActive: boolean }, input: OrderInput, t: ShopTranslator): Promise<PlacedOrder> {
  // Closed by the owner, suspended by the platform, or the subscription has ended
  if (!store.isActive || (await getEntitlements(store.orgId)).locked) return { status: "closed" };
  const phone = buyerPhone(input.customerPhone, store.whatsappNumber, t);

  const products = await db.storeProduct.findMany({ where: { id: { in: [...new Set(input.items.map((i) => i.productId))] }, storeId: store.id, isAvailable: true } });
  const byId = new Map(products.map((p) => [p.id, p]));
  const issues: OrderIssue[] = [];
  const items: { productId: string; productName: string; variant: string | null; quantity: number; price: number }[] = [];
  for (const line of input.items) {
    const p = byId.get(line.productId);
    const variant = line.variant || null;
    const issue = { productId: line.productId, variant };
    if (!p) issues.push({ ...issue, reason: "unavailable" });
    else if (p.variants.length ? !variant || !p.variants.includes(variant) : variant) issues.push({ ...issue, reason: "variant" });
    else if (line.price !== undefined && line.price !== p.price) issues.push({ ...issue, reason: "price", price: p.price });
    else items.push({ productId: p.id, productName: p.name, variant, quantity: line.quantity, price: p.price });
  }
  if (issues.length) return { status: "changed", issues };
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  if (subtotal > 2_000_000_000) throw new UserInputError("Order total exceeds the maximum allowed amount.");

  // Server-side per-shop coupon validation (never trusts client totals)
  let couponCode: string | null = null;
  let discountAmount = 0;
  const rawCode = normalizeCouponCode(input.couponCode ?? "");
  if (rawCode) {
    const coupon = await db.storeCoupon.findFirst({
      where: { storeId: store.id, code: rawCode, isActive: true },
      select: { code: true, type: true, value: true, minOrder: true },
    });
    if (!coupon) throw new UserInputError(`Coupon "${rawCode}" is invalid or inactive.`);
    if (subtotal < coupon.minOrder) {
      throw new UserInputError(`Coupon "${coupon.code}" requires a minimum order of ${formatPrice(coupon.minOrder, store.currency)}.`);
    }
    discountAmount = computeCouponDiscount(subtotal, coupon);
    if (discountAmount > 0) couponCode = coupon.code;
  }
  const features = await getStoreFeatures();
  const giftFee = input.giftWrap ? giftFeeForStore(store.slug, store.currency, features) : 0;
  const giftMessage = input.giftWrap && input.giftMessage ? input.giftMessage.trim() : "";
  const giftNoteParts =
    giftFee > 0
      ? [`[Gift Box + Card (+${formatPrice(giftFee, store.currency)})]`, ...(giftMessage ? [`Card: "${giftMessage}"`] : [])]
      : [];
  const combinedNote = [...giftNoteParts, ...(input.customerNote ? [input.customerNote] : [])].join(" · ").slice(0, 480) || null;
  const totalAmount = subtotal - discountAmount + giftFee;

  // Counted stock leaves the shelf with the order; uncounted (null) products are untouched
  const wanted = new Map<string, number>();
  for (const i of items) wanted.set(i.productId, (wanted.get(i.productId) ?? 0) + i.quantity);

  let order;
  try {
    order = await db.$transaction(async (tx) => {
    const sortedWanted = [...wanted.entries()].sort(([a], [b]) => a.localeCompare(b));
    for (const [productId, quantity] of sortedWanted) {
      if (byId.get(productId)!.stock === null) continue;
      const taken = await tx.storeProduct.updateMany({
        where: { id: productId, storeId: store.id, isAvailable: true, stock: { gte: quantity } },
        data: { stock: { decrement: quantity } },
      });
      if (taken.count === 0) {
        const now = await tx.storeProduct.findUnique({ where: { id: productId }, select: { stock: true, isAvailable: true } });
        if (!now || !now.isAvailable) throw new StockShort(productId, 0);
        if (now.stock === null) continue; // switched to unlimited mid-checkout
        throw new StockShort(productId, now.stock);
      }
    }
    const { lastOrderNumber } = await tx.store.update({ where: { id: store.id }, data: { lastOrderNumber: { increment: 1 } }, select: { lastOrderNumber: true } });
    return tx.storeOrder.create({
      data: {
        storeId: store.id,
        orderNumber: lastOrderNumber,
        totalAmount,
        couponCode,
        discountAmount,
        customerName: input.customerName,
        customerPhone: phone,
        customerNote: combinedNote,
        items: { create: items },
      },
    });
    });
  } catch (err) {
    if (err instanceof StockShort) {
      const lines = input.items.filter((i) => i.productId === err.productId);
      return { status: "changed", issues: lines.map((i) => ({ productId: i.productId, variant: i.variant || null, reason: "stock" as const, available: err.available })) };
    }
    throw err;
  }

  // Order is already saved in Neon; CRM contact sync & Socket.IO push are omitted on Cloudflare
  await publish(`org:${store.orgId}`, "store.order", { orgId: store.orgId, orderNumber: order.orderNumber, name: input.customerName, total: formatPrice(totalAmount, store.currency) }).catch(() => {});

  const oneLine = (v: string) => v.replace(/[\r\n]+/g, " ").trim();
  const safeName = oneLine(input.customerName);
  const safeGiftMessage = oneLine(giftMessage);
  const safeNote = oneLine(input.customerNote ?? "");
  const heroItem = items[0];
  const baseUrl = env().APP_URL.replace(/\/$/, "");
  // Putting the hero clean-slug link first makes WhatsApp auto-render the JPEG photo preview card
  const heroUrl = heroItem ? `${baseUrl}${productHref(store.slug, { id: heroItem.productId, name: heroItem.productName })}` : "";
  const lines = [
    ...(heroUrl ? [heroUrl, ""] : []),
    t("message.hello", { shop: store.name, number: order.orderNumber }),
    "",
    ...items.map((i, n) => `${n + 1}. ${i.productName}${i.variant ? ` (${i.variant})` : ""} × ${i.quantity} = ${formatPrice(i.price * i.quantity, store.currency)}`),
    "",
    ...(giftFee > 0 ? [`Gift Box & Card: +${formatPrice(giftFee, store.currency)}${safeGiftMessage ? ` ("${safeGiftMessage}")` : ""}`] : []),
    ...(couponCode && discountAmount > 0 ? [`Coupon (${couponCode}): -${formatPrice(discountAmount, store.currency)}`] : []),
    `*${t("message.total")}: ${formatPrice(totalAmount, store.currency)}*`,
    `${t("message.name")}: ${safeName}`,
    `${t("message.phone")}: +${phone}`,
    ...(safeNote ? [`${t("message.note")}: ${safeNote}`] : []),
  ];
  return {
    status: "placed",
    orderId: order.id,
    orderNumber: order.orderNumber,
    totalAmount,
    whatsappUrl: `https://wa.me/${store.whatsappNumber}?text=${encodeURIComponent(lines.join("\n"))}`,
  };
}

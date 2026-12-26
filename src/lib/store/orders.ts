import type { ShopTranslator } from "@/i18n/shop";
import { getEntitlements } from "@/lib/billing/entitlements";
import { logActivity } from "@/lib/crm/activity";
import { isUniqueViolation } from "@/lib/crm/guards";
import { db } from "@/lib/db";
import { UserInputError } from "@/lib/errors";
import { publish } from "@/lib/realtime";
import { emitEvent } from "@/lib/webhooks";
import { computeCouponDiscount, normalizeCouponCode } from "./coupon";
import { formatPrice } from "./format";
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
export async function placeOrder(store: { id: string; orgId: string; name: string; currency: string; whatsappNumber: string; isActive: boolean }, input: OrderInput, t: ShopTranslator): Promise<PlacedOrder> {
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
  const totalAmount = subtotal - discountAmount;

  // Counted stock leaves the shelf with the order; uncounted (null) products are untouched
  const wanted = new Map<string, number>();
  for (const i of items) wanted.set(i.productId, (wanted.get(i.productId) ?? 0) + i.quantity);

  let order;
  try {
    order = await db.$transaction(async (tx) => {
    for (const [productId, quantity] of wanted) {
      if (byId.get(productId)!.stock === null) continue;
      const taken = await tx.storeProduct.updateMany({
        where: { id: productId, storeId: store.id, stock: { gte: quantity } },
        data: { stock: { decrement: quantity } },
      });
      if (taken.count === 0) {
        const now = await tx.storeProduct.findUnique({ where: { id: productId }, select: { stock: true } });
        throw new StockShort(productId, now?.stock ?? 0);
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
        customerNote: input.customerNote || null,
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

  // Shows at the counter right away; the order is saved, so a missed notification is no loss
  await publish(`org:${store.orgId}`, "store.order", { orgId: store.orgId, orderNumber: order.orderNumber, name: input.customerName, total: formatPrice(totalAmount, store.currency) }).catch(() => {});
  await saveBuyer(store.orgId, phone, input).catch((err) => console.error("[store] could not save the buyer as a contact", err));

  const lines = [
    t("message.hello", { shop: store.name, number: order.orderNumber }),
    "",
    ...items.map((i, n) => `${n + 1}. ${i.productName}${i.variant ? ` (${i.variant})` : ""} × ${i.quantity} = ${formatPrice(i.price * i.quantity, store.currency)}`),
    "",
    ...(couponCode && discountAmount > 0 ? [`Coupon (${couponCode}): -${formatPrice(discountAmount, store.currency)}`] : []),
    `*${t("message.total")}: ${formatPrice(totalAmount, store.currency)}*`,
    `${t("message.name")}: ${input.customerName}`,
    `${t("message.phone")}: +${phone}`,
    ...(input.customerNote ? [`${t("message.note")}: ${input.customerNote}`] : []),
  ];
  return {
    status: "placed",
    orderId: order.id,
    orderNumber: order.orderNumber,
    totalAmount,
    whatsappUrl: `https://wa.me/${store.whatsappNumber}?text=${encodeURIComponent(lines.join("\n"))}`,
  };
}

/**
 * Adds a new buyer to the CRM. Anyone can type any number at checkout, so a contact that already
 * exists keeps its name; only the marketing consent is recorded (never over an opt-out). Like people
 * who message the shop first, buyers are saved beyond the plan's contact limit: a sale is never lost.
 */
async function saveBuyer(orgId: string, phone: string, input: OrderInput) {
  const consent = input.marketingConsent ? { optedInAt: new Date(), optInSource: "store" } : {};
  try {
    const contact = await db.contact.create({ data: { orgId, phone, name: input.customerName, source: "store", ...consent } });
    await logActivity({ orgId, contactId: contact.id, type: "contact.created", data: { source: "store" } });
    await emitEvent(orgId, "contact.created", { contact: { id: contact.id, phone, name: contact.name, source: "store" } });
    await publish(`org:${orgId}`, "contacts.changed");
  } catch (err) {
    if (!isUniqueViolation(err)) throw err;
    if (input.marketingConsent) await db.contact.updateMany({ where: { orgId, phone, optedOut: false, optedInAt: null }, data: consent });
  }
}

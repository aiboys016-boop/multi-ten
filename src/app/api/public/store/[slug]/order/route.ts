import { NextResponse } from "next/server";
import { shopTranslator } from "@/i18n/shop";
import { ApiError, clientIp, parseBody, route } from "@/lib/api";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { buyerPhone, placeOrder } from "@/lib/store/orders";
import { orderSchema } from "@/lib/store/schema";

const WINDOW = 10 * 60_000;

/** Public checkout: saves the order and returns the WhatsApp link that sends it to the shop */
export const POST = route<{ params: Promise<{ slug: string }> }>(async (req, ctx) => {
  const { slug } = await ctx.params;
  const ip = clientIp(req);
  // Several buyers can share one address (mobile networks), so per-shop is relaxed; global IP cap stops cross-shop griefing
  const allowed =
    rateLimit(`store-order-ip:${slug}:${ip}`, 15, WINDOW).ok &&
    rateLimit(`store-order-global-ip:${ip}`, 45, WINDOW).ok;
  if (!allowed) {
    const t = await shopTranslator(undefined);
    throw new ApiError(429, t("error.manyFromHere"));
  }
  const input = await parseBody(req, orderSchema);
  const store = await db.store.findUnique({ where: { slug }, select: { id: true, orgId: true, name: true, currency: true, language: true, whatsappNumber: true, isActive: true } });
  const t = await shopTranslator(input.language ?? store?.language);
  if (!store) throw new ApiError(404, "Store not found.");
  // One number can't flood a shop, and neither can many addresses together
  if (!rateLimit(`store-order-phone:${store.id}:${buyerPhone(input.customerPhone, store.whatsappNumber, t)}`, 5, WINDOW).ok) throw new ApiError(429, t("error.manyFromYou"));
  if (!rateLimit(`store-order:${store.id}`, 120, WINDOW).ok) throw new ApiError(429, t("error.busy"));

  const result = await placeOrder(store, input, t);
  if (result.status === "closed") throw new ApiError(403, t("error.closed"), "closed");
  if (result.status === "changed") return NextResponse.json({ error: t("error.changed"), code: "cart_changed", issues: result.issues }, { status: 409 });
  return NextResponse.json({ orderId: result.orderId, orderNumber: result.orderNumber, totalAmount: result.totalAmount, whatsappUrl: result.whatsappUrl }, { status: 201 });
});

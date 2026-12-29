import { NextResponse } from "next/server";
import { shopTranslator } from "@/i18n/shop";
import { ApiError, clientIp, route } from "@/lib/api";
import { getEntitlements } from "@/lib/billing/entitlements";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { publish } from "@/lib/realtime";
import { formatPrice } from "@/lib/store/format";
import { paymentClaimSchema } from "@/lib/store/schema";

const WINDOW = 10 * 60_000;
const SLUG_RE = /^[a-z0-9-]{2,60}$/;

/**
 * A buyer says they have paid. That is all it is: the order waits as CLAIMED until someone at the
 * shop has seen the money in their account. Whoever has the order's link can say it, so it never
 * marks an order as paid.
 */
export const POST = route<{ params: Promise<{ slug: string }> }>(async (req, ctx) => {
  const { slug } = await ctx.params;
  if (!SLUG_RE.test(slug)) throw new ApiError(404, "Order not found.");
  const body: unknown = await req.json().catch(() => null);
  const parsed = paymentClaimSchema.safeParse(body);
  const t = await shopTranslator((body as { language?: unknown } | null)?.language);
  if (!parsed.success) throw new ApiError(400, t(parsed.error.issues[0]?.message === "ref" ? "pay.refInvalid" : "pay.failed"));
  const { orderId, ref } = parsed.data;
  if (!rateLimit(`store-pay:${orderId}`, 6, WINDOW).ok || !rateLimit(`store-pay-ip:${clientIp(req)}`, 30, WINDOW).ok) throw new ApiError(429, t("pay.many"));

  const order = await db.storeOrder.findFirst({
    where: { id: orderId, store: { slug } },
    select: { id: true, orderNumber: true, totalAmount: true, customerName: true, status: true, payment: true, store: { select: { orgId: true, isActive: true, currency: true, upiId: true } } },
  });
  if (!order?.store.upiId || !order.store.isActive || (await getEntitlements(order.store.orgId)).locked) throw new ApiError(404, t("pay.unavailable"));
  if (order.status === "CANCELLED") throw new ApiError(409, t("pay.cancelled"));
  // Only an UNPAID order can be claimed once (prevents anonymous overwrites of an already-submitted UTR)
  const { count } = await db.storeOrder.updateMany({ where: { id: order.id, payment: "UNPAID", status: { not: "CANCELLED" } }, data: { payment: "CLAIMED", ...(ref ? { paymentRef: ref } : {}) } });
  if (count) {
    const channel = `org:${order.store.orgId}` as const;
    await publish(channel, "store.order_moved", { orderNumber: order.orderNumber, status: order.status, payment: "CLAIMED" }).catch(() => {});
    if (order.payment === "UNPAID") await publish(channel, "store.payment", { orgId: order.store.orgId, orderNumber: order.orderNumber, name: order.customerName ?? "", total: formatPrice(order.totalAmount, order.store.currency) }).catch(() => {});
  }
  return NextResponse.json({ ok: true });
});

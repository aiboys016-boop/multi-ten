import { NextResponse } from "next/server";
import { shopTranslator } from "@/i18n/shop";
import { ApiError, clientIp, parseBody, route } from "@/lib/api";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { placeOrder, buyerPhone } from "@/lib/store/orders";
import { refreshPublicStore } from "@/lib/store/public";
import { orderSchema } from "@/lib/store/schema";
import { TURNSTILE_ORDER_ACTION, verifyTurnstile } from "@/lib/turnstile";

const WINDOW = 10 * 60_000;
const SLUG_RE = /^[a-z0-9-]{2,60}$/;

/** Public checkout: saves the order and returns the WhatsApp link that sends it to the shop */
export const POST = route<{ params: Promise<{ slug: string }> }>(async (req, ctx) => {
  const { slug } = await ctx.params;
  if (!SLUG_RE.test(slug)) throw new ApiError(404, "Store not found.");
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
  // Block bot submissions before querying Neon DB (enforced when TURNSTILE_SECRET is set)
  const check = await verifyTurnstile(input.turnstileToken, ip, TURNSTILE_ORDER_ACTION);
  if (!check.ok) {
    const t = await shopTranslator(input.language);
    throw new ApiError(403, t("error.failed"), "bot_check");
  }
  const store = await db.store.findUnique({ where: { slug }, select: { id: true, orgId: true, slug: true, name: true, currency: true, language: true, whatsappNumber: true, isActive: true } });
  const t = await shopTranslator(input.language ?? store?.language);
  if (!store) throw new ApiError(404, "Store not found.");
  if (!store.isActive) throw new ApiError(403, t("error.closed"), "closed");
  // One number can't flood a shop, and neither can many addresses together
  if (!rateLimit(`store-order-phone:${store.id}:${buyerPhone(input.customerPhone, store.whatsappNumber, t)}`, 5, WINDOW).ok) throw new ApiError(429, t("error.manyFromYou"));
  if (!rateLimit(`store-order:${store.id}`, 120, WINDOW).ok) throw new ApiError(429, t("error.busy"));

  const result = await placeOrder(store, input, t);
  if (result.status === "closed") throw new ApiError(403, t("error.closed"), "closed");
  if (result.status === "changed") return NextResponse.json({ error: t("error.changed"), code: "cart_changed", issues: result.issues }, { status: 409 });
  await refreshPublicStore(slug);
  return NextResponse.json({ orderId: result.orderId, orderNumber: result.orderNumber, totalAmount: result.totalAmount, whatsappUrl: result.whatsappUrl }, { status: 201 });
});

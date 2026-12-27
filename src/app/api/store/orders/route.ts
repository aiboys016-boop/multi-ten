import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, parseBody, requireApiOrg, route } from "@/lib/api";
import { db } from "@/lib/db";
import { publish } from "@/lib/realtime";
import { orderInclude } from "@/lib/store/dashboard";

const patchSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["PENDING", "SENT_TO_WHATSAPP", "CONFIRMED", "COMPLETED", "CANCELLED"]).optional(),
  payment: z.enum(["UNPAID", "CLAIMED", "PAID"]).optional(),
});

export const PATCH = route(async (req) => {
  const session = await requireApiOrg("AGENT");
  const store = await db.store.findUnique({ where: { orgId: session.org.id }, select: { id: true } });
  if (!store) throw new ApiError(404, "Store not found");
  const { id, status, payment } = await parseBody(req, patchSchema);
  const existing = await db.storeOrder.findFirst({ where: { id, storeId: store.id }, select: { id: true, status: true } });
  if (!existing) throw new ApiError(404, "Order not found");
  // Prevent re-opening cancelled orders (which would inflate counted stock on repeated cancel cycles)
  if (existing.status === "CANCELLED" && status && status !== "CANCELLED") {
    throw new ApiError(409, "Cancelled orders cannot be reopened.");
  }
  const order = await db.$transaction(async (tx) => {
    if (status === "CANCELLED") {
      // Atomic transition: only the request that actually flips from non-CANCELLED -> CANCELLED restocks
      const flipped = await tx.storeOrder.updateMany({
        where: { id: existing.id, storeId: store.id, status: { not: "CANCELLED" } },
        data: { status: "CANCELLED", ...(payment !== undefined ? { payment } : {}) },
      });
      if (flipped.count === 1) {
        const rows = await tx.storeOrderItem.findMany({ where: { orderId: existing.id, productId: { not: null } }, select: { productId: true, quantity: true } });
        const back = new Map<string, number>();
        for (const r of rows) back.set(r.productId!, (back.get(r.productId!) ?? 0) + r.quantity);
        for (const [productId, quantity] of back) {
          await tx.storeProduct.updateMany({ where: { id: productId, storeId: store.id, stock: { not: null } }, data: { stock: { increment: quantity } } });
        }
      } else if (payment !== undefined) {
        await tx.storeOrder.updateMany({ where: { id: existing.id, storeId: store.id }, data: { payment } });
      }
      return tx.storeOrder.findFirstOrThrow({ where: { id: existing.id, storeId: store.id }, include: orderInclude });
    }
    return tx.storeOrder.update({
      where: { id: existing.id },
      data: { ...(status !== undefined ? { status } : {}), ...(payment !== undefined ? { payment } : {}) },
      include: orderInclude,
    });
  });
  // The counter, the inbox and the contact page all show this order
  await publish(`org:${session.org.id}`, "store.order_moved", { orderNumber: order.orderNumber, status: order.status, payment: order.payment }).catch(() => {});
  return NextResponse.json({ order });
});

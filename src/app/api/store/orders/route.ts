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
  const existing = await db.storeOrder.findFirst({ where: { id, storeId: store.id } });
  if (!existing) throw new ApiError(404, "Order not found");
  const order = await db.$transaction(async (tx) => {
    const updated = await tx.storeOrder.update({
      where: { id: existing.id },
      data: { status, payment },
      include: orderInclude,
    });
    // "Can't do this order": the packets are back on the shelf
    if (status === "CANCELLED" && existing.status !== "CANCELLED") {
      const rows = await tx.storeOrderItem.findMany({ where: { orderId: existing.id, productId: { not: null } }, select: { productId: true, quantity: true } });
      const back = new Map<string, number>();
      for (const r of rows) back.set(r.productId!, (back.get(r.productId!) ?? 0) + r.quantity);
      for (const [productId, quantity] of back) {
        await tx.storeProduct.updateMany({ where: { id: productId, stock: { not: null } }, data: { stock: { increment: quantity } } });
      }
    }
    return updated;
  });
  // The counter, the inbox and the contact page all show this order
  await publish(`org:${session.org.id}`, "store.order_moved", { orderNumber: order.orderNumber, status: order.status, payment: order.payment }).catch(() => {});
  return NextResponse.json({ order });
});

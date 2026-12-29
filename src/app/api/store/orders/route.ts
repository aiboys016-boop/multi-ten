import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, parseBody, requireApiOrg, route } from "@/lib/api";
import { db } from "@/lib/db";
import { publish } from "@/lib/realtime";
import { orderInclude } from "@/lib/store/dashboard";
import { formatPrice } from "@/lib/store/format";
import { refreshPublicStore } from "@/lib/store/public";
import { isIndianNumber, storePhone } from "@/lib/store/schema";

const patchSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["PENDING", "SENT_TO_WHATSAPP", "CONFIRMED", "COMPLETED", "CANCELLED"]).optional(),
  payment: z.enum(["UNPAID", "CLAIMED", "PAID"]).optional(),
});

const manualOrderSchema = z.object({
  customerName: z.string().trim().max(80).optional().default(""),
  customerPhone: z.string().trim().max(25).optional().default(""),
  customerNote: z.string().trim().max(280).optional().default(""),
  payment: z.enum(["UNPAID", "PAID"]).default("PAID"),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variant: z.string().trim().max(40).optional().nullable(),
        quantity: z.coerce.number().int().min(1).max(99),
      }),
    )
    .min(1, "Select at least one item.")
    .max(20),
});

class StockShort extends Error {
  constructor(readonly name: string, readonly available: number) {
    super("stock");
  }
}

/** Records a direct WhatsApp or walk-in counter sale inside the seller's own dashboard */
export const POST = route(async (req) => {
  const session = await requireApiOrg("AGENT");
  const store = await db.store.findUnique({
    where: { orgId: session.org.id },
    select: { id: true, orgId: true, slug: true, currency: true, whatsappNumber: true },
  });
  if (!store) throw new ApiError(404, "Store not found");
  const input = await parseBody(req, manualOrderSchema);

  const ids = [...new Set(input.items.map((i) => i.productId))];
  const products = await db.storeProduct.findMany({
    where: { id: { in: ids }, storeId: store.id, isAvailable: true },
    select: { id: true, name: true, price: true, variants: true, stock: true },
  });
  const byId = new Map(products.map((p) => [p.id, p]));
  const items: { productId: string; productName: string; variant: string | null; quantity: number; price: number }[] = [];
  for (const line of input.items) {
    const p = byId.get(line.productId);
    if (!p) throw new ApiError(404, "One of the selected items no longer exists.");
    const variant = line.variant || null;
    if (p.variants.length ? !variant || !p.variants.includes(variant) : variant) {
      throw new ApiError(400, `Choose a valid option for ${p.name}.`);
    }
    items.push({ productId: p.id, productName: p.name, variant, quantity: line.quantity, price: p.price });
  }

  const totalAmount = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  if (totalAmount > 2_000_000_000) throw new ApiError(400, "Order total exceeds the maximum allowed amount.");

  const phoneRaw = input.customerPhone.trim();
  const phone = phoneRaw ? storePhone(phoneRaw, isIndianNumber(store.whatsappNumber)) : null;
  if (phoneRaw && !phone) throw new ApiError(400, "Enter a valid phone number or leave it blank.");

  const wanted = new Map<string, number>();
  for (const i of items) wanted.set(i.productId, (wanted.get(i.productId) ?? 0) + i.quantity);

  const noteText = input.customerNote.trim();
  const customerNote = noteText ? `[Manual] ${noteText}`.slice(0, 480) : "[Manual WhatsApp / Counter]";

  let order;
  try {
    order = await db.$transaction(async (tx) => {
      const sortedWanted = [...wanted.entries()].sort(([a], [b]) => a.localeCompare(b));
      for (const [productId, quantity] of sortedWanted) {
        const prod = byId.get(productId)!;
        if (prod.stock === null) continue;
        const taken = await tx.storeProduct.updateMany({
          where: { id: productId, storeId: store.id, isAvailable: true, stock: { gte: quantity } },
          data: { stock: { decrement: quantity } },
        });
        if (taken.count === 0) {
          const now = await tx.storeProduct.findUnique({ where: { id: productId }, select: { stock: true } });
          throw new StockShort(prod.name, now?.stock ?? 0);
        }
      }
      const { lastOrderNumber } = await tx.store.update({
        where: { id: store.id },
        data: { lastOrderNumber: { increment: 1 } },
        select: { lastOrderNumber: true },
      });
      return tx.storeOrder.create({
        data: {
          storeId: store.id,
          orderNumber: lastOrderNumber,
          status: "CONFIRMED",
          payment: input.payment,
          totalAmount,
          customerName: input.customerName.trim() || "Walk-in / WhatsApp",
          customerPhone: phone,
          customerNote,
          items: { create: items },
        },
        include: orderInclude,
      });
    });
  } catch (err) {
    if (err instanceof StockShort) {
      throw new ApiError(409, `Only ${err.available} left in stock for ${err.name}.`);
    }
    throw err;
  }

  await refreshPublicStore(store.slug);
  await publish(`org:${session.org.id}`, "store.order", {
    orgId: session.org.id,
    orderNumber: order.orderNumber,
    name: order.customerName ?? "",
    total: formatPrice(totalAmount, store.currency),
  }).catch(() => {});
  return NextResponse.json({ order }, { status: 201 });
});

export const PATCH = route(async (req) => {
  const session = await requireApiOrg("AGENT");
  const store = await db.store.findUnique({ where: { orgId: session.org.id }, select: { id: true, slug: true } });
  if (!store) throw new ApiError(404, "Store not found");
  const { id, status, payment } = await parseBody(req, patchSchema);
  const existing = await db.storeOrder.findFirst({ where: { id, storeId: store.id }, select: { id: true, status: true } });
  if (!existing) throw new ApiError(404, "Order not found");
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
        for (const [productId, quantity] of [...back.entries()].sort(([a], [b]) => a.localeCompare(b))) {
          await tx.storeProduct.updateMany({ where: { id: productId, storeId: store.id, stock: { not: null } }, data: { stock: { increment: quantity } } });
        }
      }
      return tx.storeOrder.findFirstOrThrow({ where: { id: existing.id, storeId: store.id }, include: orderInclude });
    }
    const updated = await tx.storeOrder.updateMany({
      where: { id: existing.id, storeId: store.id, status: { not: "CANCELLED" } },
      data: { ...(status !== undefined ? { status } : {}), ...(payment !== undefined ? { payment } : {}) },
    });
    if (!updated.count) throw new ApiError(409, "Cancelled orders cannot be modified.");
    return tx.storeOrder.findFirstOrThrow({ where: { id: existing.id, storeId: store.id }, include: orderInclude });
  });
  if (status === "CANCELLED") await refreshPublicStore(store.slug);
  await publish(`org:${session.org.id}`, "store.order_moved", { orderNumber: order.orderNumber, status: order.status, payment: order.payment }).catch(() => {});
  return NextResponse.json({ order });
});

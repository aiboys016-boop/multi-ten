import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, requireApiOrg, route } from "@/lib/api";
import { db } from "@/lib/db";

const patchSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["PENDING", "SENT_TO_WHATSAPP", "CONFIRMED", "COMPLETED", "CANCELLED"]),
});

export const PATCH = route(async (req: NextRequest) => {
  const session = await requireApiOrg("AGENT");
  const store = await db.store.findUnique({ where: { orgId: session.org.id }, select: { id: true } });
  if (!store) throw new ApiError(404, "Store not found");
  const parsed = patchSchema.safeParse(await req.json());
  if (!parsed.success) throw new ApiError(400, "Invalid status update");
  const existing = await db.storeOrder.findFirst({ where: { id: parsed.data.id, storeId: store.id } });
  if (!existing) throw new ApiError(404, "Order not found");
  const order = await db.storeOrder.update({
    where: { id: existing.id },
    data: { status: parsed.data.status },
    include: { items: { include: { product: { select: { name: true } } } } },
  });
  return NextResponse.json({ order });
});

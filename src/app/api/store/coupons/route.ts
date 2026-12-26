import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, parseBody, requireApiOrg, route } from "@/lib/api";
import { db } from "@/lib/db";
import { normalizeCouponCode } from "@/lib/store/coupon";
import { storeCouponCreateSchema } from "@/lib/store/schema";

async function requireStore() {
  const session = await requireApiOrg("ADMIN");
  const store = await db.store.findUnique({ where: { orgId: session.org.id }, select: { id: true } });
  if (!store) throw new ApiError(400, "Save your store settings first.");
  return store;
}

export const GET = route(async () => {
  const store = await requireStore();
  const coupons = await db.storeCoupon.findMany({
    where: { storeId: store.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ coupons });
});

export const POST = route(async (req) => {
  const store = await requireStore();
  const input = await parseBody(req, storeCouponCreateSchema);
  const code = normalizeCouponCode(input.code);
  if (code.length < 3) throw new ApiError(400, "Coupon code needs at least 3 letters or numbers.");
  if (input.type === "PERCENT" && input.value > 90) throw new ApiError(400, "Percent discount can be at most 90%.");

  const exists = await db.storeCoupon.findUnique({ where: { storeId_code: { storeId: store.id, code } }, select: { id: true } });
  if (exists) throw new ApiError(409, "This coupon code already exists in your shop.");

  const coupon = await db.storeCoupon.create({
    data: { storeId: store.id, code, type: input.type, value: input.value, minOrder: input.minOrder, isActive: input.isActive },
  });
  return NextResponse.json({ coupon }, { status: 201 });
});

export const PATCH = route(async (req) => {
  const store = await requireStore();
  const { id, isActive } = await parseBody(req, z.object({ id: z.string().min(1), isActive: z.boolean() }));
  const found = await db.storeCoupon.findFirst({ where: { id, storeId: store.id }, select: { id: true } });
  if (!found) throw new ApiError(404, "Coupon not found.");
  const coupon = await db.storeCoupon.update({ where: { id: found.id }, data: { isActive } });
  return NextResponse.json({ coupon });
});

export const DELETE = route(async (req) => {
  const store = await requireStore();
  const { id } = await parseBody(req, z.object({ id: z.string().min(1) }));
  const found = await db.storeCoupon.findFirst({ where: { id, storeId: store.id }, select: { id: true } });
  if (!found) throw new ApiError(404, "Coupon not found.");
  await db.storeCoupon.delete({ where: { id: found.id } });
  return NextResponse.json({ ok: true });
});

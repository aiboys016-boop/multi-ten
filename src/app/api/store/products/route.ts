import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, requireApiOrg, route } from "@/lib/api";
import { db } from "@/lib/db";

const productSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).optional().nullable(),
  price: z.coerce.number().int().min(1).max(10000000),
  compareAtPrice: z.coerce.number().int().min(0).max(10000000).optional().nullable(),
  categoryId: z.string().optional().nullable(),
  images: z.array(z.string().trim().url().or(z.string().trim().startsWith("/"))).max(6).default([]),
  variants: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  isAvailable: z.boolean().default(true),
});

export const POST = route(async (req: NextRequest) => {
  const session = await requireApiOrg("ADMIN");
  const store = await db.store.findUnique({ where: { orgId: session.org.id }, select: { id: true } });
  if (!store) throw new ApiError(400, "Save your store settings first");
  const parsed = productSchema.safeParse(await req.json());
  if (!parsed.success) throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid product");
  const d = parsed.data;
  const product = await db.storeProduct.create({
    data: {
      storeId: store.id,
      name: d.name,
      description: d.description || null,
      price: d.price,
      compareAtPrice: d.compareAtPrice && d.compareAtPrice > d.price ? d.compareAtPrice : null,
      categoryId: d.categoryId || null,
      images: d.images,
      variants: d.variants,
      isAvailable: d.isAvailable,
    },
    include: { category: { select: { id: true, name: true } } },
  });
  return NextResponse.json({ product }, { status: 201 });
});

export const PATCH = route(async (req: NextRequest) => {
  const session = await requireApiOrg("ADMIN");
  const store = await db.store.findUnique({ where: { orgId: session.org.id }, select: { id: true } });
  if (!store) throw new ApiError(404, "Store not found");
  const body = (await req.json()) as { id?: string; isAvailable?: boolean; price?: number; name?: string };
  if (!body.id) throw new ApiError(400, "Product id required");
  const existing = await db.storeProduct.findFirst({ where: { id: body.id, storeId: store.id } });
  if (!existing) throw new ApiError(404, "Product not found");
  const product = await db.storeProduct.update({
    where: { id: existing.id },
    data: {
      ...(typeof body.isAvailable === "boolean" ? { isAvailable: body.isAvailable } : {}),
      ...(typeof body.price === "number" && body.price > 0 ? { price: Math.round(body.price) } : {}),
      ...(typeof body.name === "string" && body.name.trim() ? { name: body.name.trim() } : {}),
    },
    include: { category: { select: { id: true, name: true } } },
  });
  return NextResponse.json({ product });
});

export const DELETE = route(async (req: NextRequest) => {
  const session = await requireApiOrg("ADMIN");
  const id = req.nextUrl.searchParams.get("id");
  if (!id) throw new ApiError(400, "Product id required");
  const store = await db.store.findUnique({ where: { orgId: session.org.id }, select: { id: true } });
  if (!store) throw new ApiError(404, "Store not found");
  await db.storeProduct.deleteMany({ where: { id, storeId: store.id } });
  return NextResponse.json({ ok: true });
});

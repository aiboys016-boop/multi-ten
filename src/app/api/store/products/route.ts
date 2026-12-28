import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, parseBody, requireApiOrg, route } from "@/lib/api";
import { db } from "@/lib/db";
import { deleteStoreImages } from "@/lib/storage";
import { productInclude } from "@/lib/store/dashboard";
import { refreshPublicStore } from "@/lib/store/public";
import { productCreateSchema, productUpdateSchema } from "@/lib/store/schema";

async function requireStore() {
  const session = await requireApiOrg("ADMIN");
  const store = await db.store.findUnique({ where: { orgId: session.org.id }, select: { id: true, slug: true, orgId: true } });
  if (!store) throw new ApiError(400, "Save your store settings first.");
  return store;
}

/** A category id from the browser must belong to this store */
async function assertCategory(storeId: string, categoryId: string | null | undefined) {
  if (categoryId && !(await db.storeCategory.findFirst({ where: { id: categoryId, storeId }, select: { id: true } }))) {
    throw new ApiError(400, "This category doesn't exist any more. Choose another one.");
  }
}

/** The MRP is only kept while it is above the price (it shows as a discount) */
const mrp = (price: number, compareAtPrice: number | null | undefined) => (compareAtPrice && compareAtPrice > price ? compareAtPrice : null);

const productData = (d: z.infer<typeof productCreateSchema>, storeId: string) => ({
  storeId,
  name: d.name,
  description: d.description || null,
  price: d.price,
  compareAtPrice: mrp(d.price, d.compareAtPrice),
  categoryId: d.categoryId || null,
  images: d.images ?? [],
  variants: [...new Set(d.variants ?? [])],
  isAvailable: d.isAvailable ?? true,
  ...(d.stock !== undefined ? { stock: d.stock } : {}),
});

export const POST = route(async (req) => {
  const store = await requireStore();
  const json = await req.json().catch(() => {
    throw new ApiError(400, "Request body must be valid JSON.");
  });
  // The kirana list adds many products in one go
  if (json && typeof json === "object" && Array.isArray((json as { items?: unknown }).items)) {
    const { items } = z.object({ items: productCreateSchema.array().min(1).max(100) }).parse(json);
    for (const d of items) await assertCategory(store.id, d.categoryId);
    const products = await db.$transaction(async (tx) => {
      const made = [];
      for (const d of items) made.push(await tx.storeProduct.create({ data: productData(d, store.id), include: productInclude }));
      return made;
    });
    await refreshPublicStore(store.slug);
    return NextResponse.json({ products }, { status: 201 });
  }
  const d = productCreateSchema.parse(json);
  await assertCategory(store.id, d.categoryId);
  const product = await db.storeProduct.create({ data: productData(d, store.id), include: productInclude });
  await refreshPublicStore(store.slug);
  return NextResponse.json({ product }, { status: 201 });
});

export const PATCH = route(async (req) => {
  const store = await requireStore();
  const json = await req.json().catch(() => {
    throw new ApiError(400, "Request body must be valid JSON.");
  });
  if (json && typeof json === "object" && Array.isArray((json as { ids?: unknown }).ids)) {
    const { ids } = z.object({ ids: z.array(z.string().min(1).max(60)).min(1).max(500) }).parse(json);
    await db.$transaction(
      ids.map((id, sortOrder) => db.storeProduct.updateMany({ where: { id, storeId: store.id }, data: { sortOrder } })),
    );
    await refreshPublicStore(store.slug);
    return NextResponse.json({ ok: true });
  }
  const { id, ...d } = productUpdateSchema.parse(json);
  const existing = await db.storeProduct.findFirst({ where: { id, storeId: store.id } });
  if (!existing) throw new ApiError(404, "This product was deleted.");
  await assertCategory(store.id, d.categoryId);
  const price = d.price ?? existing.price;
  const product = await db.storeProduct.update({
    where: { id: existing.id },
    data: {
      name: d.name,
      price,
      compareAtPrice: mrp(price, d.compareAtPrice === undefined ? existing.compareAtPrice : d.compareAtPrice),
      isAvailable: d.isAvailable,
      ...(d.stock !== undefined ? { stock: d.stock } : {}),
      ...(d.description !== undefined ? { description: d.description || null } : {}),
      ...(d.categoryId !== undefined ? { categoryId: d.categoryId || null } : {}),
      ...(d.images ? { images: d.images } : {}),
      ...(d.variants ? { variants: [...new Set(d.variants)] } : {}),
    },
    include: productInclude,
  });
  if (d.images) await deleteStoreImages(store.orgId, existing.images.filter((url) => !d.images!.includes(url)));
  await refreshPublicStore(store.slug);
  return NextResponse.json({ product });
});

/** Past orders keep the product's name and price */
export const DELETE = route(async (req) => {
  const store = await requireStore();
  const id = req.nextUrl.searchParams.get("id");
  if (!id) throw new ApiError(400, "Product id required.");
  const existing = await db.storeProduct.findFirst({ where: { id, storeId: store.id }, select: { id: true, images: true } });
  if (existing) {
    await db.storeProduct.delete({ where: { id: existing.id } });
    await deleteStoreImages(store.orgId, existing.images);
    await refreshPublicStore(store.slug);
  }
  return NextResponse.json({ ok: true });
});

import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, parseBody, requireApiOrg, route } from "@/lib/api";
import { db } from "@/lib/db";
import { canAttachToParent, type CategoryNode } from "@/lib/store/categories";
import { refreshPublicStore } from "@/lib/store/public";

const categorySchema = z.object({
  name: z.string().trim().min(1, "Enter the category name.").max(60),
  parentId: z.string().trim().min(1).max(60).nullable().optional(),
});
// \p{L}\p{M}\p{N}: names in Hindi and other scripts get their own slug too
const toSlug = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "category";

export const POST = route(async (req) => {
  const session = await requireApiOrg("ADMIN");
  const store = await db.store.findUnique({ where: { orgId: session.org.id }, select: { id: true, slug: true } });
  if (!store) throw new ApiError(400, "Save your store settings first.");
  const { name, parentId: rawParentId } = await parseBody(req, categorySchema);
  const parentId = rawParentId || null;

  const existingCats = await db.storeCategory.findMany({
    where: { storeId: store.id },
    select: { id: true, name: true, slug: true, parentId: true },
  });
  const byId = new Map<string, CategoryNode>(existingCats.map((c) => [c.id, c]));
  const check = canAttachToParent(parentId, byId);
  if (!check.ok) {
    throw new ApiError(
      400,
      check.reason === "not_found"
        ? "Parent category not found in your store."
        : "Maximum 3 category levels allowed (e.g. Clothes › Winter Wear › Hoodie).",
    );
  }

  const baseSlug = toSlug(name).slice(0, 60);
  const existingSameParent = existingCats.find((c) => c.slug === baseSlug && c.parentId === parentId);
  const parentSlug = parentId ? existingCats.find((c) => c.id === parentId)?.slug : null;
  const candidateSlug =
    !existingSameParent && existingCats.some((c) => c.slug === baseSlug) && parentSlug
      ? `${parentSlug}-${baseSlug}`.slice(0, 60)
      : baseSlug;
  const slugConflict = existingCats.find((c) => c.slug === candidateSlug && c.parentId !== parentId);
  const slug = slugConflict
    ? `${candidateSlug.slice(0, 52)}-${Math.random().toString(36).slice(2, 8)}`
    : candidateSlug;

  const category = await db.storeCategory.upsert({
    where: { storeId_slug: { storeId: store.id, slug } },
    update: { name, ...(rawParentId !== undefined ? { parentId } : {}) },
    create: { storeId: store.id, name, slug, parentId },
  });
  await refreshPublicStore(store.slug);
  return NextResponse.json({ category }, { status: 201 });
});

const reorderSchema = z.object({
  ids: z.array(z.string().min(1).max(60)).min(1).max(200),
});

export const PATCH = route(async (req) => {
  const session = await requireApiOrg("ADMIN");
  const store = await db.store.findUnique({ where: { orgId: session.org.id }, select: { id: true, slug: true } });
  if (!store) throw new ApiError(404, "Store not found.");
  const { ids } = await parseBody(req, reorderSchema);
  await db.$transaction(
    ids.map((id, sortOrder) => db.storeCategory.updateMany({ where: { id, storeId: store.id }, data: { sortOrder } })),
  );
  await refreshPublicStore(store.slug);
  return NextResponse.json({ ok: true });
});

export const DELETE = route(async (req) => {
  const session = await requireApiOrg("ADMIN");
  const id = req.nextUrl.searchParams.get("id");
  if (!id) throw new ApiError(400, "Category id required.");
  const store = await db.store.findUnique({ where: { orgId: session.org.id }, select: { id: true, slug: true } });
  if (!store) throw new ApiError(404, "Store not found.");
  await db.storeCategory.deleteMany({ where: { id, storeId: store.id } });
  await refreshPublicStore(store.slug);
  return NextResponse.json({ ok: true });
});

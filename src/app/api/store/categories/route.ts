import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, parseBody, requireApiOrg, route } from "@/lib/api";
import { db } from "@/lib/db";
import { refreshPublicStore } from "@/lib/store/public";

const categorySchema = z.object({ name: z.string().trim().min(1, "Enter the category name.").max(60) });
// \p{L}\p{M}\p{N}: names in Hindi and other scripts get their own slug too
const toSlug = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "category";

export const POST = route(async (req) => {
  const session = await requireApiOrg("ADMIN");
  const store = await db.store.findUnique({ where: { orgId: session.org.id }, select: { id: true, slug: true } });
  if (!store) throw new ApiError(400, "Save your store settings first.");
  const { name } = await parseBody(req, categorySchema);
  const slug = toSlug(name);
  const category = await db.storeCategory.upsert({
    where: { storeId_slug: { storeId: store.id, slug } },
    update: { name },
    create: { storeId: store.id, name, slug },
  });
  refreshPublicStore(store.slug);
  return NextResponse.json({ category }, { status: 201 });
});

export const DELETE = route(async (req) => {
  const session = await requireApiOrg("ADMIN");
  const id = req.nextUrl.searchParams.get("id");
  if (!id) throw new ApiError(400, "Category id required.");
  const store = await db.store.findUnique({ where: { orgId: session.org.id }, select: { id: true, slug: true } });
  if (!store) throw new ApiError(404, "Store not found.");
  await db.storeCategory.deleteMany({ where: { id, storeId: store.id } });
  refreshPublicStore(store.slug);
  return NextResponse.json({ ok: true });
});

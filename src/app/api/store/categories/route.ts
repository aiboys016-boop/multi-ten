import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, requireApiOrg, route } from "@/lib/api";
import { db } from "@/lib/db";

const catSchema = z.object({ name: z.string().trim().min(1).max(60) });
const toSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "category";

export const POST = route(async (req: NextRequest) => {
  const session = await requireApiOrg("ADMIN");
  const store = await db.store.findUnique({ where: { orgId: session.org.id }, select: { id: true } });
  if (!store) throw new ApiError(400, "Save your store settings first");
  const parsed = catSchema.safeParse(await req.json());
  if (!parsed.success) throw new ApiError(400, "Category name is required");
  const slug = toSlug(parsed.data.name);
  const category = await db.storeCategory.upsert({
    where: { storeId_slug: { storeId: store.id, slug } },
    update: { name: parsed.data.name },
    create: { storeId: store.id, name: parsed.data.name, slug },
  });
  return NextResponse.json({ category }, { status: 201 });
});

export const DELETE = route(async (req: NextRequest) => {
  const session = await requireApiOrg("ADMIN");
  const id = req.nextUrl.searchParams.get("id");
  if (!id) throw new ApiError(400, "Category id required");
  const store = await db.store.findUnique({ where: { orgId: session.org.id }, select: { id: true } });
  if (!store) throw new ApiError(404, "Store not found");
  await db.storeCategory.deleteMany({ where: { id, storeId: store.id } });
  return NextResponse.json({ ok: true });
});

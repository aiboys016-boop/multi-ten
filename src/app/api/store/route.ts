import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, requireApiOrg, route } from "@/lib/api";
import { db } from "@/lib/db";

const storeSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers, and hyphens"),
  description: z.string().trim().max(300).optional().nullable(),
  whatsappNumber: z.string().trim().min(8).max(20),
  currency: z.string().trim().min(3).max(3).default("INR"),
  logoUrl: z.string().trim().max(500).optional().nullable(),
  coverUrl: z.string().trim().max(500).optional().nullable(),
  isActive: z.boolean().default(true),
});

export const GET = route(async () => {
  const session = await requireApiOrg("AGENT");
  const store = await db.store.findUnique({
    where: { orgId: session.org.id },
    include: {
      categories: { orderBy: { name: "asc" }, include: { _count: { select: { products: true } } } },
      products: { orderBy: { createdAt: "desc" }, include: { category: { select: { id: true, name: true } } } },
      orders: {
        orderBy: { createdAt: "desc" },
        take: 100,
        include: { items: { include: { product: { select: { name: true } } } } },
      },
    },
  });
  return NextResponse.json({ store, orgName: session.org.name, orgSlug: session.org.slug });
});

export const PUT = route(async (req: NextRequest) => {
  const session = await requireApiOrg("ADMIN");
  const parsed = storeSchema.safeParse(await req.json());
  if (!parsed.success) throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid store settings");
  const data = parsed.data;
  const cleanPhone = data.whatsappNumber.replace(/\D/g, "");
  if (cleanPhone.length < 10) throw new ApiError(400, "Enter a valid WhatsApp number with country code (e.g. 919876543210)");

  const taken = await db.store.findFirst({ where: { slug: data.slug, NOT: { orgId: session.org.id } }, select: { id: true } });
  if (taken) throw new ApiError(409, "This store link is already taken. Try another slug.");

  const store = await db.store.upsert({
    where: { orgId: session.org.id },
    update: {
      name: data.name,
      slug: data.slug,
      description: data.description || null,
      whatsappNumber: cleanPhone,
      currency: data.currency.toUpperCase(),
      logoUrl: data.logoUrl || null,
      coverUrl: data.coverUrl || null,
      isActive: data.isActive,
    },
    create: {
      orgId: session.org.id,
      name: data.name,
      slug: data.slug,
      description: data.description || null,
      whatsappNumber: cleanPhone,
      currency: data.currency.toUpperCase(),
      logoUrl: data.logoUrl || null,
      coverUrl: data.coverUrl || null,
      isActive: data.isActive,
    },
  });
  return NextResponse.json({ store });
});

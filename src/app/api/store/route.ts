import { NextResponse } from "next/server";
import { ApiError, parseBody, requireApiOrg, route } from "@/lib/api";
import { db } from "@/lib/db";
import { deleteStoreImages } from "@/lib/storage";
import { storeForDashboard } from "@/lib/store/dashboard";
import { refreshPublicStore } from "@/lib/store/public";
import { DEMO_STORE_PHONE, storePhone, storeSettingsSchema } from "@/lib/store/schema";

export const GET = route(async () => {
  const session = await requireApiOrg("AGENT");
  return NextResponse.json({ store: await storeForDashboard(session.org.id), orgName: session.org.name, orgSlug: session.org.slug });
});

/** Creates or updates the workspace's store */
export const PUT = route(async (req) => {
  const session = await requireApiOrg("ADMIN");
  const orgId = session.org.id;
  const input = await parseBody(req, storeSettingsSchema);
  const indian = input.currency === "INR";
  // The demo shop keeps its placeholder number when its other settings are saved
  const whatsappNumber = input.whatsappNumber === DEMO_STORE_PHONE ? DEMO_STORE_PHONE : storePhone(input.whatsappNumber, indian);
  if (!whatsappNumber) throw new ApiError(400, indian ? "Enter a valid 10-digit WhatsApp number, e.g. 98765 43210." : "Enter your WhatsApp number with its country code.");

  const taken = await db.store.findFirst({ where: { slug: input.slug, NOT: { orgId } }, select: { id: true } });
  if (taken) throw new ApiError(409, "This store link is already taken. Try another one.");

  const before = await db.store.findUnique({ where: { orgId }, select: { slug: true, logoUrl: true } });
  const data = {
    name: input.name,
    slug: input.slug,
    description: input.description || null,
    ...(input.city !== undefined ? { city: input.city || null } : {}),
    whatsappNumber,
    currency: input.currency,
    logoUrl: input.logoUrl || null,
    ...(input.coverUrl !== undefined ? { coverUrl: input.coverUrl || null } : {}),
    ...(input.language ? { language: input.language } : {}),
    // UPI pays in rupees only
    ...(!indian ? { upiId: null } : input.upiId !== undefined ? { upiId: input.upiId || null } : {}),
    ...(input.upiBusiness !== undefined ? { upiBusiness: input.upiBusiness } : {}),
    ...(input.boardColor ? { boardColor: input.boardColor } : {}),
    ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
  };
  const store = await db.store.upsert({ where: { orgId }, update: data, create: { orgId, ...data } });
  if (before && before.logoUrl !== store.logoUrl) await deleteStoreImages(orgId, [before.logoUrl]);
  refreshPublicStore(store.slug, ...(before ? [before.slug] : []));
  return NextResponse.json({ store });
});

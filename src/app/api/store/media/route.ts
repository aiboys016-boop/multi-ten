import { NextResponse } from "next/server";
import { ApiError, requireApiOrg, route } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { imageTypeOf, MAX_STORE_IMAGE_BYTES, saveStoreImage } from "@/lib/storage";

/** Upload a product photo or the shop logo; returns the public URL to save with the product or store */
export const POST = route(async (req) => {
  const session = await requireApiOrg("ADMIN");
  if (!rateLimit(`store-media:${session.org.id}`, 100, 10 * 60_000).ok) throw new ApiError(429, "Too many uploads. Wait a few minutes.");
  const form = await req.formData().catch(() => {
    throw new ApiError(400, "Choose a photo.");
  });
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) throw new ApiError(400, "Choose a photo.");
  if (file.size > MAX_STORE_IMAGE_BYTES) throw new ApiError(400, "The photo is larger than 5 MB.");
  const data = new Uint8Array(await file.arrayBuffer());
  const type = imageTypeOf(data);
  if (!type) throw new ApiError(400, "Use a JPG, PNG or WebP photo.");
  return NextResponse.json({ url: await saveStoreImage(session.org.id, data, type) }, { status: 201 });
});

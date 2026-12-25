import { NextResponse, type NextRequest } from "next/server";
import { readStoreImage } from "@/lib/storage";

const MIME: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

/** Product photos and logos of public stores. File names are random and never reused */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/public/store-media/[orgId]/[file]">) {
  const { orgId, file } = await ctx.params;
  const data = await readStoreImage(orgId, file);
  if (!data) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": MIME[file.split(".").pop()!]!,
      "Content-Length": String(data.length),
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

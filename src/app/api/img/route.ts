import { NextRequest } from "next/server";
import { DRIVE_FILE_ID } from "@/lib/store/drive";

export const runtime = "nodejs";

/**
 * SSRF-safe Google Drive image proxy.
 * GET /api/img?id=<driveFileId>&w=1200
 * Accepts only a bare Google Drive file ID — never arbitrary URLs.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = (searchParams.get("id") ?? "").trim();
  const requested = Number.parseInt(searchParams.get("w") ?? "1200", 10);
  const width = Number.isFinite(requested) ? Math.min(Math.max(requested, 64), 2000) : 1200;

  if (!DRIVE_FILE_ID.test(id)) {
    return new Response("Invalid image id", { status: 400 });
  }

  const upstream = `https://lh3.googleusercontent.com/d/${id}=w${width}`;

  try {
    const response = await fetch(upstream, {
      redirect: "follow",
      headers: { Accept: "image/*" },
      next: { revalidate: 86400 },
    });

    if (!response.ok) {
      return new Response("Image unavailable", { status: 404 });
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.startsWith("image/")) {
      return new Response("Not an image", { status: 415 });
    }

    return new Response(response.body, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
      },
    });
  } catch (err) {
    console.error("[api/img] Google Drive proxy failed:", err instanceof Error ? err.message : "unknown");
    return new Response("Upstream error", { status: 502 });
  }
}

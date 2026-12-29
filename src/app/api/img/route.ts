import { NextRequest } from "next/server";
import { clientIp } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { DRIVE_FILE_ID } from "@/lib/store/drive";

export const runtime = "nodejs";

const SAFE_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);
const ALLOWED_REDIRECT_HOSTS = new Set([
  "lh3.googleusercontent.com",
  "lh4.googleusercontent.com",
  "lh5.googleusercontent.com",
  "lh6.googleusercontent.com",
  "drive.usercontent.google.com",
  "drive.google.com",
]);
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

async function fetchSafeImage(initialUrl: string): Promise<Response | null> {
  let url = initialUrl;
  for (let hop = 0; hop < 3; hop++) {
    const res = await fetch(url, {
      redirect: "manual",
      headers: { Accept: "image/avif,image/webp,image/png,image/jpeg,image/gif" },
      signal: AbortSignal.timeout(10_000),
      next: { revalidate: 86400 },
    });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) return null;
      const nextUrl = new URL(loc, url);
      if (nextUrl.protocol !== "https:" || !ALLOWED_REDIRECT_HOSTS.has(nextUrl.hostname.toLowerCase())) {
        return null;
      }
      url = nextUrl.toString();
      continue;
    }
    return res;
  }
  return null;
}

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

  const rl = rateLimit(`img-proxy:${clientIp(req)}`, 60, 60_000);
  if (!rl.ok) {
    return new Response("Too many requests", {
      status: 429,
      headers: { "Retry-After": String(rl.retryAfterSec) },
    });
  }

  const upstream = `https://lh3.googleusercontent.com/d/${id}=w${width}`;

  try {
    const response = await fetchSafeImage(upstream);
    if (!response || !response.ok) {
      return new Response("Image unavailable", { status: 404 });
    }

    const contentType = (response.headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase();
    if (!SAFE_IMAGE_TYPES.has(contentType)) {
      return new Response("Unsupported image type", { status: 415 });
    }

    const len = Number.parseInt(response.headers.get("content-length") ?? "0", 10);
    if (Number.isFinite(len) && len > MAX_IMAGE_BYTES) {
      return new Response("Image too large", { status: 413 });
    }

    const reader = response.body?.getReader();
    let bytes: Uint8Array<ArrayBuffer>;
    if (reader) {
      const chunks: Uint8Array[] = [];
      let total = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_IMAGE_BYTES) {
          await reader.cancel().catch(() => {});
          return new Response("Image too large", { status: 413 });
        }
        chunks.push(value);
      }
      bytes = new Uint8Array(total);
      let offset = 0;
      for (const c of chunks) {
        bytes.set(c, offset);
        offset += c.byteLength;
      }
    } else {
      bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.byteLength > MAX_IMAGE_BYTES) {
        return new Response("Image too large", { status: 413 });
      }
    }

    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
      },
    });
  } catch (err) {
    console.error("[api/img] Google Drive proxy failed:", err instanceof Error ? err.message : "unknown");
    return new Response("Upstream error", { status: 502 });
  }
}

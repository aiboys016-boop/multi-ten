/**
 * Google Drive image link support (ported from dukaanlink).
 * Shopkeepers paste normal Drive share links; they are rewritten to the
 * SSRF-safe `/api/img?id=<fileId>&w=<width>` proxy instead of breaking <img>.
 */

const DRIVE_ID_PATTERNS = [
  /\/file\/d\/([A-Za-z0-9_-]{10,120})/,
  /\/d\/([A-Za-z0-9_-]{10,120})/,
  /[?&]id=([A-Za-z0-9_-]{10,120})/,
  /\/open\?id=([A-Za-z0-9_-]{10,120})/,
];

const DRIVE_HOSTS = new Set([
  "drive.google.com",
  "docs.google.com",
  "photos.google.com",
  "lh3.googleusercontent.com",
]);

export const DRIVE_FILE_ID = /^[A-Za-z0-9_-]{10,120}$/;

/** Extracts a bare Google Drive file ID from common share-link formats, or null */
export function driveFileId(url: string | null | undefined): string | null {
  const raw = String(url ?? "").trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (!DRIVE_HOSTS.has(parsed.hostname.toLowerCase())) return null;
  } catch {
    return null;
  }
  for (const pattern of DRIVE_ID_PATTERNS) {
    const match = raw.match(pattern);
    if (match?.[1] && DRIVE_FILE_ID.test(match[1])) return match[1];
  }
  return null;
}

/** Rewrites Google Drive share links into the cached local proxy URL; leaves other URLs intact */
export function resolveDriveImage(url: string | null | undefined, width = 1200): string {
  const raw = String(url ?? "").trim();
  if (!raw) return "";
  const id = driveFileId(raw);
  if (!id) return raw;
  const safeW = Math.min(Math.max(Math.round(width), 64), 2000);
  return `/api/img?id=${id}&w=${safeW}`;
}

export function resolveDriveImageOrNull(url: string | null | undefined, width = 1200): string | null {
  const out = resolveDriveImage(url, width);
  return out || null;
}

/** URL-safe slug for /bazaar/[category] landing pages */
export function categorySlug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

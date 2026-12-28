import { UserInputError } from "./errors";

export const MAX_STORE_IMAGE_BYTES = 5 * 1024 * 1024;
export type StoreImageType = "image/jpeg" | "image/png" | "image/webp";

const CLOUD_NAME_RE = /^[a-z0-9_-]+$/i;
const ORG_ID_RE = /^[a-z0-9_-]{2,64}$/i;

export async function cloudinarySignature(params: Record<string, string>, apiSecret: string): Promise<string> {
  const canonical = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(`${canonical}${apiSecret}`));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function imageTypeOf(data: Uint8Array): StoreImageType | null {
  if (data.length < 12) return null;
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return "image/jpeg";
  if (
    data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47 &&
    data[4] === 0x0d && data[5] === 0x0a && data[6] === 0x1a && data[7] === 0x0a
  ) return "image/png";
  if (
    data[0] === 0x52 && data[1] === 0x49 && data[2] === 0x46 && data[3] === 0x46 &&
    data[8] === 0x57 && data[9] === 0x45 && data[10] === 0x42 && data[11] === 0x50
  ) return "image/webp";
  return null;
}

/**
 * Cloudflare Workers has no persistent local disk. Prefers signed Cloudinary uploads
 * (CLOUDINARY_CLOUD_NAME + CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET) using Web Crypto SHA-1,
 * falling back to unsigned CLOUDINARY_UPLOAD_PRESET if configured.
 */
export async function saveStoreImage(orgId: string, data: Uint8Array<ArrayBufferLike>, type: StoreImageType): Promise<string> {
  if (data.byteLength === 0 || data.byteLength > MAX_STORE_IMAGE_BYTES) {
    throw new UserInputError("The photo is larger than 5 MB.");
  }
  const cloud = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  const preset = process.env.CLOUDINARY_UPLOAD_PRESET?.trim();
  const hasSigned = Boolean(cloud && apiKey && apiSecret);
  const hasUnsigned = Boolean(cloud && preset);

  if (!cloud || !CLOUD_NAME_RE.test(cloud) || (!hasSigned && !hasUnsigned)) {
    throw new UserInputError("Phone photo upload is currently unavailable. Paste a Google Drive or HTTPS photo link below.");
  }
  if (!ORG_ID_RE.test(orgId)) {
    throw new UserInputError("Invalid store workspace identifier.");
  }

  const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  const folder = `digidukaan/${orgId}`;
  const form = new FormData();
  const copy = new Uint8Array(new ArrayBuffer(data.byteLength));
  copy.set(data);
  form.append("file", new Blob([copy], { type }), `${orgId}.${ext}`);
  form.append("folder", folder);

  if (hasSigned && apiKey && apiSecret) {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = await cloudinarySignature({ folder, timestamp }, apiSecret);
    form.append("api_key", apiKey);
    form.append("timestamp", timestamp);
    form.append("signature", signature);
  } else if (preset) {
    form.append("upload_preset", preset);
  }

  const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud)}/image/upload`, {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    console.error("[storage] cloudinary upload failed", { status: res.status });
    throw new UserInputError("Could not upload photo right now. Paste a Google Drive or HTTPS link instead.");
  }
  const json = (await res.json()) as { secure_url?: unknown };
  if (typeof json.secure_url !== "string") {
    throw new UserInputError("Upload did not return a valid photo link.");
  }
  let parsed: URL;
  try {
    parsed = new URL(json.secure_url);
  } catch {
    throw new UserInputError("Upload did not return a valid photo link.");
  }
  if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com" || !parsed.pathname.startsWith(`/${cloud}/`)) {
    throw new UserInputError("Upload did not return a valid photo link.");
  }
  return parsed.toString();
}

/** No-op for external HTTPS / Drive / Cloudinary URLs (unsigned uploads cannot be deleted server-side). */
export async function deleteStoreImage(_orgId: string, _url: string | null | undefined): Promise<void> {
  return;
}

export async function deleteStoreImages(_orgId: string, _urls: (string | null | undefined)[]): Promise<void> {
  return;
}

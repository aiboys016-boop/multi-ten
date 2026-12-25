import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { STORAGE_ROOT } from "./paths";

/**
 * Media storage on local disk under storage/media. Keys look like
 * "<orgId>/<yyyy>/<mm>/<random>.<ext>" and are never built from user input directly.
 */
const ROOT = path.join(STORAGE_ROOT, "media");
export const MAX_UPLOAD_BYTES = 16 * 1024 * 1024;

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "video/mp4": "mp4",
  "video/3gpp": "3gp",
  "audio/ogg": "ogg",
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/aac": "aac",
  "audio/amr": "amr",
  "application/pdf": "pdf",
  "text/plain": "txt",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.ms-excel": "xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.ms-powerpoint": "ppt",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
};

export function extensionFor(mimeType: string | undefined, fileName?: string): string {
  const fromMime = mimeType ? EXT_BY_MIME[mimeType.split(";")[0].trim().toLowerCase()] : undefined;
  if (fromMime) return fromMime;
  const fromName = fileName?.split(".").pop()?.toLowerCase();
  return fromName && /^[a-z0-9]{1,8}$/.test(fromName) ? fromName : "bin";
}

function resolveKey(key: string): string {
  if (!/^[A-Za-z0-9_-]+(\/[A-Za-z0-9_.-]+)+$/.test(key) || key.includes("..")) throw new Error("Invalid storage key");
  const full = path.join(ROOT, key);
  if (!full.startsWith(ROOT + path.sep)) throw new Error("Invalid storage key");
  return full;
}

export async function saveMedia(orgId: string, data: Buffer, mimeType: string | undefined, fileName?: string): Promise<{ storageKey: string; size: number }> {
  const now = new Date();
  const key = `${orgId}/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${crypto.randomBytes(12).toString("hex")}.${extensionFor(mimeType, fileName)}`;
  const full = resolveKey(key);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, data);
  return { storageKey: key, size: data.length };
}

export async function readMedia(storageKey: string): Promise<Buffer> {
  return fs.readFile(resolveKey(storageKey));
}

export async function deleteMedia(storageKey: string): Promise<void> {
  await fs.rm(resolveKey(storageKey), { force: true });
}

// Store photos are public, so they live in their own folder: the public route can't reach chat
// attachments, which stay members-only.
const STORE_IMAGE_URL = "/api/public/store-media";
export const MAX_STORE_IMAGE_BYTES = 5 * 1024 * 1024;

/** JPG, PNG or WebP by the file's own bytes (the browser's type can be wrong or faked) */
export function imageTypeOf(data: Buffer): "jpg" | "png" | "webp" | null {
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "jpg";
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (data.toString("latin1", 0, 4) === "RIFF" && data.toString("latin1", 8, 12) === "WEBP") return "webp";
  return null;
}

/** Saves a product photo or logo and returns its public URL */
export async function saveStoreImage(orgId: string, data: Buffer, ext: "jpg" | "png" | "webp"): Promise<string> {
  const file = `${crypto.randomBytes(16).toString("hex")}.${ext}`;
  const full = resolveKey(`${orgId}/store/${file}`);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, data);
  return `${STORE_IMAGE_URL}/${orgId}/${file}`;
}

export const STORE_IMAGE_FILE = /^[a-f0-9]{32}\.(jpg|png|webp)$/;

export async function readStoreImage(orgId: string, file: string): Promise<Buffer | null> {
  if (!/^[A-Za-z0-9_-]+$/.test(orgId) || !STORE_IMAGE_FILE.test(file)) return null;
  return fs.readFile(resolveKey(`${orgId}/store/${file}`)).catch(() => null);
}

/** Removes uploaded photos that are no longer used; links to other sites or workspaces are left alone */
export async function deleteStoreImages(orgId: string, urls: (string | null)[]): Promise<void> {
  const prefix = `${STORE_IMAGE_URL}/${orgId}/`;
  for (const url of urls) {
    const file = url?.startsWith(prefix) ? url.slice(prefix.length) : "";
    if (STORE_IMAGE_FILE.test(file)) await deleteMedia(`${orgId}/store/${file}`).catch(() => {});
  }
}

/** WhatsApp message type for an uploaded file */
export function messageTypeForMime(mimeType: string): "IMAGE" | "VIDEO" | "AUDIO" | "DOCUMENT" {
  const m = mimeType.toLowerCase();
  if (["image/jpeg", "image/png", "image/webp"].includes(m)) return "IMAGE";
  if (m === "video/mp4" || m === "video/3gpp") return "VIDEO";
  if (m.startsWith("audio/")) return "AUDIO";
  return "DOCUMENT";
}

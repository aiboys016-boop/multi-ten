import { safeEqual } from "@/lib/crypto";

/**
 * Web Crypto PBKDF2-SHA-256 tuned to Cloudflare Workers' 100,000-iteration cap so login stays
 * comfortably under the Free plan's 10 ms CPU limit. Never hashes at module import time.
 * Stored format: pbkdf2$100000$<32 hex salt>$<64 hex hash>
 */
const ITERATIONS = 100_000;
const KEY_BYTES = 32;
const MAX_PASSWORD_LENGTH = 200;
const SALT_HEX_RE = /^[0-9a-f]{32}$/i;
const HASH_HEX_RE = /^[0-9a-f]{64}$/i;
const ITER_RE = /^\d+$/;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> | null {
  if (hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) return null;
  const out = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations = ITERATIONS): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, KEY_BYTES * 8);
  return new Uint8Array(bits);
}

export async function hashPassword(password: string): Promise<string> {
  if (typeof password !== "string" || password.length === 0 || password.length > MAX_PASSWORD_LENGTH) {
    throw new Error("Invalid password length.");
  }
  const salt = new Uint8Array(new ArrayBuffer(16));
  crypto.getRandomValues(salt);
  const hash = await derive(password, salt, ITERATIONS);
  return `pbkdf2$${ITERATIONS}$${toHex(salt)}$${toHex(hash)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  if (typeof password !== "string" || typeof stored !== "string" || password.length > MAX_PASSWORD_LENGTH) return false;
  const parts = stored.split("$");
  if (parts.length !== 4) return false;
  const [scheme, iterStr, saltHex, hashHex] = parts;
  if (scheme !== "pbkdf2" || !ITER_RE.test(iterStr) || !SALT_HEX_RE.test(saltHex) || !HASH_HEX_RE.test(hashHex)) return false;
  const iterations = Number(iterStr);
  if (!Number.isSafeInteger(iterations) || iterations < 10_000 || iterations > ITERATIONS) return false;
  const salt = fromHex(saltHex);
  const expected = fromHex(hashHex);
  if (!salt || !expected) return false;
  const actual = await derive(password, salt, iterations);
  return safeEqual(Buffer.from(actual), Buffer.from(expected));
}

// Static precomputed dummy PBKDF2 hash (16-byte salt, 32-byte hash) so unknown-email checks do not hash at import time
const DUMMY_HASH =
  "pbkdf2$100000$00112233445566778899aabbccddeeff$00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff";

export async function burnPasswordCheck(password: string): Promise<void> {
  await verifyPassword(typeof password === "string" ? password.slice(0, MAX_PASSWORD_LENGTH) : "", DUMMY_HASH);
}

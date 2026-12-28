import { describe, expect, it, afterEach, vi } from "vitest";
import { burnPasswordCheck, hashPassword, verifyPassword } from "@/lib/auth/password";
import { databaseProvider, isMysql } from "@/lib/db-provider";
import { isInstalled } from "@/lib/install-state";
import { sendMail, smtpConfigured } from "@/lib/mail";
import { cloudinarySignature, imageTypeOf, saveStoreImage } from "@/lib/storage";

afterEach(() => {
  vi.restoreAllMocks();
  delete process.env.CLOUDINARY_CLOUD_NAME;
  delete process.env.CLOUDINARY_API_KEY;
  delete process.env.CLOUDINARY_API_SECRET;
  delete process.env.CLOUDINARY_UPLOAD_PRESET;
  delete process.env.RESEND_API_KEY;
  delete process.env.RESEND_FROM;
  delete process.env.APP_INSTALLED;
});

describe("Web Crypto PBKDF2 password hashing", () => {
  it("hashes with pbkdf2$100000$ and verifies matching passwords", async () => {
    const hash = await hashPassword("StrongPass@2026");
    expect(hash).toMatch(/^pbkdf2\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    expect(await verifyPassword("StrongPass@2026", hash)).toBe(true);
    expect(await verifyPassword("WrongPass@2026", hash)).toBe(false);
  });

  it("uses unique random salts per hash", async () => {
    const a = await hashPassword("SamePassword1!");
    const b = await hashPassword("SamePassword1!");
    expect(a).not.toBe(b);
  });

  it("rejects legacy scrypt hashes, tampered hashes, out-of-range iterations, and invalid input", async () => {
    const valid = await hashPassword("ValidPass1!");
    const tampered = valid.slice(0, -1) + (valid.endsWith("0") ? "1" : "0");
    expect(await verifyPassword("ValidPass1!", tampered)).toBe(false);
    expect(await verifyPassword("ValidPass1!", "scrypt$0011$2233")).toBe(false);
    expect(await verifyPassword("ValidPass1!", "pbkdf2$1000$00112233445566778899aabbccddeeff$" + "ab".repeat(32))).toBe(false);
    expect(await verifyPassword("ValidPass1!", "pbkdf2$999999$00112233445566778899aabbccddeeff$" + "ab".repeat(32))).toBe(false);
    expect(await verifyPassword("ValidPass1!", "pbkdf2$1e5$00112233445566778899aabbccddeeff$" + "ab".repeat(32))).toBe(false);
    expect(await verifyPassword("ValidPass1!", "pbkdf2$100000$zzzz2233445566778899aabbccddeeff$" + "ab".repeat(32))).toBe(false);
    expect(await verifyPassword("ValidPass1!", "pbkdf2$100000$00112233$ab")).toBe(false);
    expect(await verifyPassword("x".repeat(201), valid)).toBe(false);
    await expect(hashPassword("x".repeat(201))).rejects.toThrow();
    expect(await verifyPassword("", "")).toBe(false);
    await expect(burnPasswordCheck("unknown-user-pass")).resolves.toBeUndefined();
  });
});

describe("Cloudflare storage magic-byte checks", () => {
  it("accepts JPEG, PNG, and WebP signatures and rejects SVG/HTML/short buffers", () => {
    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
    const svg = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'></svg>");
    expect(imageTypeOf(jpg)).toBe("image/jpeg");
    expect(imageTypeOf(png)).toBe("image/png");
    expect(imageTypeOf(webp)).toBe("image/webp");
    expect(imageTypeOf(svg)).toBeNull();
    expect(imageTypeOf(new Uint8Array([0xff, 0xd8]))).toBeNull();
  });

  it("blocks direct uploads gracefully when Cloudinary env vars are not set or oversized", async () => {
    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    await expect(saveStoreImage("org1", jpg, "image/jpeg")).rejects.toThrow(/Google Drive|HTTPS/i);
    await expect(saveStoreImage("org1", new Uint8Array(5 * 1024 * 1024 + 1), "image/jpeg")).rejects.toThrow(/5 MB/i);
  });

  it("signs Cloudinary uploads with Web Crypto SHA-1 and validates orgId + secure_url host", async () => {
    const sig = await cloudinarySignature({ timestamp: "1700000000", folder: "digidukaan/org1" }, "mysecret");
    expect(sig).toMatch(/^[0-9a-f]{40}$/);
    expect(sig).toBe(await cloudinarySignature({ folder: "digidukaan/org1", timestamp: "1700000000" }, "mysecret"));

    process.env.CLOUDINARY_CLOUD_NAME = "demo99";
    process.env.CLOUDINARY_API_KEY = "123456789012345";
    process.env.CLOUDINARY_API_SECRET = "mysecret";
    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    await expect(saveStoreImage("org1&evil=1", jpg, "image/jpeg")).rejects.toThrow(/Invalid store workspace/i);

    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ secure_url: "https://res.cloudinary.com/demo99/image/upload/v1/digidukaan/org1/pic.webp" }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const url = await saveStoreImage("org1", jpg, "image/jpeg");
    expect(url).toBe("https://res.cloudinary.com/demo99/image/upload/v1/digidukaan/org1/pic.webp");
    const sent = fetchMock.mock.calls[0]?.[1]?.body as FormData;
    expect(sent.get("api_key")).toBe("123456789012345");
    expect(sent.get("folder")).toBe("digidukaan/org1");
    expect(String(sent.get("signature"))).toMatch(/^[0-9a-f]{40}$/);
  });
});

describe("Cloudflare mail, db-provider, and install-state", () => {
  it("skips email delivery safely when Resend env vars are unset", async () => {
    expect(await smtpConfigured()).toBe(false);
    const res = await sendMail({ to: "a@b.test", subject: "Test", html: "<p>Hi</p>", text: "Hi" });
    expect(res).toEqual({ delivered: false });
  });

  it("locks db-provider to postgresql and fails closed unless APP_INSTALLED=true", () => {
    expect(databaseProvider({ DATABASE_URL: "mysql://x" })).toBe("postgresql");
    expect(isMysql()).toBe(false);
    expect(isInstalled()).toBe(false);
    process.env.APP_INSTALLED = "true";
    expect(isInstalled()).toBe(true);
  });
});

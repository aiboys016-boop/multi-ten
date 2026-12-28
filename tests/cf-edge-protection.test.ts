import { afterEach, describe, expect, it, vi } from "vitest";
import { cacheKeyUrl, purgeEdgeCache, readEdgeCache, writeEdgeCache } from "@/lib/cf-cache";
import { TURNSTILE_ORDER_ACTION, verifyTurnstile } from "@/lib/turnstile";
import { startOfToday } from "@/lib/store/dashboard";

describe("cf-cache regional Cache API helper", () => {
  afterEach(() => {
    delete (globalThis as { caches?: unknown }).caches;
  });

  it("gracefully no-ops in Node when caches.default is absent", async () => {
    expect(cacheKeyUrl("/public-store/sona-mahal")).toBe("https://edge-cache.digidukaan.internal/public-store/sona-mahal");
    await expect(readEdgeCache("public-store/sona-mahal")).resolves.toBeNull();
    await expect(writeEdgeCache("public-store/sona-mahal", { ok: true }, 30)).resolves.toBeUndefined();
    await expect(purgeEdgeCache("public-store/sona-mahal")).resolves.toBeUndefined();
  });

  it("reads, writes with TTL header, and purges entries when caches.default exists", async () => {
    const store = new Map<string, Response>();
    (globalThis as { caches?: unknown }).caches = {
      default: {
        match: async (req: Request) => store.get(req.url)?.clone(),
        put: async (req: Request, res: Response) => { store.set(req.url, res); },
        delete: async (req: Request) => store.delete(req.url),
      },
    };
    await writeEdgeCache("bazaar-directory", { stores: ["sona-mahal"] }, 60);
    const saved = store.get(cacheKeyUrl("bazaar-directory"));
    expect(saved?.headers.get("Cache-Control")).toBe("public, max-age=60");
    await expect(readEdgeCache<{ stores: string[] }>("bazaar-directory")).resolves.toEqual({ stores: ["sona-mahal"] });
    await purgeEdgeCache("bazaar-directory");
    await expect(readEdgeCache("bazaar-directory")).resolves.toBeNull();
  });
});

describe("verifyTurnstile server-side siteverify", () => {
  const origSecret = process.env.TURNSTILE_SECRET;
  const origHosts = process.env.TURNSTILE_HOSTNAMES;

  afterEach(() => {
    vi.restoreAllMocks();
    if (origSecret === undefined) delete process.env.TURNSTILE_SECRET;
    else process.env.TURNSTILE_SECRET = origSecret;
    if (origHosts === undefined) delete process.env.TURNSTILE_HOSTNAMES;
    else process.env.TURNSTILE_HOSTNAMES = origHosts;
  });

  it("skips when TURNSTILE_SECRET is unset", async () => {
    delete process.env.TURNSTILE_SECRET;
    await expect(verifyTurnstile("", "1.2.3.4", TURNSTILE_ORDER_ACTION)).resolves.toEqual({ ok: true, skipped: true });
  });

  it("fails closed when hostnames or token are missing", async () => {
    process.env.TURNSTILE_SECRET = "test-secret";
    delete process.env.TURNSTILE_HOSTNAMES;
    await expect(verifyTurnstile("tok", "1.2.3.4", TURNSTILE_ORDER_ACTION)).resolves.toEqual({ ok: false, reason: "misconfigured_hostnames" });

    process.env.TURNSTILE_HOSTNAMES = "shop.example.com";
    await expect(verifyTurnstile("", "1.2.3.4", TURNSTILE_ORDER_ACTION)).resolves.toEqual({ ok: false, reason: "missing_token" });
  });

  it("rejects wrong action, wrong hostname, failure, and network errors", async () => {
    process.env.TURNSTILE_SECRET = "test-secret";
    process.env.TURNSTILE_HOSTNAMES = "shop.example.com";

    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ success: true, action: "other", hostname: "shop.example.com" }))));
    await expect(verifyTurnstile("tok", "1.2.3.4", TURNSTILE_ORDER_ACTION)).resolves.toEqual({ ok: false, reason: "verification_failed" });

    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ success: true, action: TURNSTILE_ORDER_ACTION, hostname: "evil.example" }))));
    await expect(verifyTurnstile("tok", "1.2.3.4", TURNSTILE_ORDER_ACTION)).resolves.toEqual({ ok: false, reason: "verification_failed" });

    vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new Error("timeout")));
    await expect(verifyTurnstile("tok", "1.2.3.4", TURNSTILE_ORDER_ACTION)).resolves.toEqual({ ok: false, reason: "siteverify_error" });
  });

  it("accepts matching success, action, and hostname", async () => {
    process.env.TURNSTILE_SECRET = "test-secret";
    process.env.TURNSTILE_HOSTNAMES = "shop.example.com, www.shop.example.com";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ success: true, action: TURNSTILE_ORDER_ACTION, hostname: "www.shop.example.com" }))));
    await expect(verifyTurnstile("valid-token", "1.2.3.4", TURNSTILE_ORDER_ACTION)).resolves.toEqual({ ok: true });
  });
});

describe("startOfToday timezone midnight", () => {
  it("computes IST midnight accurately and falls back on invalid timezone", () => {
    // 2026-12-28 04:55 UTC === 10:25 IST; IST midnight is 2026-12-27 18:30 UTC
    const now = new Date("2026-12-28T04:55:00.000Z");
    expect(startOfToday("Asia/Kolkata", now).toISOString()).toBe("2026-12-27T18:30:00.000Z");
    expect(startOfToday("UTC", now).toISOString()).toBe("2026-12-28T00:00:00.000Z");
    expect(startOfToday("Invalid/Zone", now).toISOString()).toBe("2026-12-27T18:30:00.000Z");
  });
});

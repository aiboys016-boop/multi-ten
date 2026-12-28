/**
 * Regional Cloudflare Workers Cache API helper (`caches.default`).
 * Zero cost, no R2/card required, and gracefully no-ops in Node.js / Vitest / local dev.
 */

interface CfCacheStorage {
  default?: Cache;
}

const CACHE_ORIGIN = "https://edge-cache.digidukaan.internal/";

export function cacheKeyUrl(key: string): string {
  const clean = key.replace(/^\/+/, "");
  return `${CACHE_ORIGIN}${clean}`;
}

function getDefaultCache(): Cache | null {
  const storage = (globalThis as { caches?: CfCacheStorage }).caches;
  return storage?.default ?? null;
}

export async function readEdgeCache<T>(key: string): Promise<T | null> {
  const cache = getDefaultCache();
  if (!cache) return null;
  try {
    const match = await cache.match(new Request(cacheKeyUrl(key)));
    if (!match) return null;
    return (await match.json()) as T;
  } catch {
    return null;
  }
}

export async function writeEdgeCache<T>(key: string, value: T, ttlSec: number): Promise<void> {
  const cache = getDefaultCache();
  if (!cache || ttlSec <= 0) return;
  try {
    const res = new Response(JSON.stringify(value), {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": `public, max-age=${Math.floor(ttlSec)}`,
      },
    });
    await cache.put(new Request(cacheKeyUrl(key)), res);
  } catch {
    // Non-fatal: next request reads from source DB
  }
}

export async function purgeEdgeCache(...keys: string[]): Promise<void> {
  const cache = getDefaultCache();
  if (!cache || keys.length === 0) return;
  const unique = [...new Set(keys)];
  await Promise.allSettled(unique.map((k) => cache.delete(new Request(cacheKeyUrl(k)))));
}

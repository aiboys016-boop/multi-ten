/**
 * Fixed-window in-memory rate limiter with lazy pruning (no module-scope setInterval for workerd).
 * Note: isolate-local on Cloudflare Workers — pair critical endpoints with edge WAF/Rate Limiting rules.
 */
export const MAX_RATE_LIMIT_BUCKETS = 20_000;
const buckets = new Map<string, { count: number; resetAt: number }>();
let lastPruneAt = 0;

function pruneExpired(now: number) {
  if (now - lastPruneAt < 60_000) return;
  lastPruneAt = now;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfterSec: number } {
  const now = Date.now();
  pruneExpired(now);
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    if (!bucket && buckets.size >= MAX_RATE_LIMIT_BUCKETS) {
      // Evict the oldest entry so distributed key cardinality cannot exhaust process memory
      const oldest = buckets.keys().next().value;
      if (oldest !== undefined) buckets.delete(oldest);
    }
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterSec: 0 };
  }
  bucket.count++;
  if (bucket.count > limit) return { ok: false, retryAfterSec: Math.ceil((bucket.resetAt - now) / 1000) };
  return { ok: true, retryAfterSec: 0 };
}

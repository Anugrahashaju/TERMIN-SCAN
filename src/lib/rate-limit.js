const WINDOW_MS = 5 * 60 * 1000;
const MAX_REQUESTS = 12;

const buckets = globalThis.__terminscanRateLimitBuckets || new Map();
globalThis.__terminscanRateLimitBuckets = buckets;

export function consumeRateLimit(key, limit = MAX_REQUESTS, windowMs = WINDOW_MS) {
  const now = Date.now();
  const bucketKey = String(key || "anonymous");
  const bucket = buckets.get(bucketKey);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(bucketKey, {
      count: 1,
      resetAt: now + windowMs,
    });
    return { ok: true, remaining: limit - 1, resetAt: now + windowMs };
  }

  if (bucket.count >= limit) {
    return { ok: false, remaining: 0, resetAt: bucket.resetAt };
  }

  bucket.count += 1;
  return { ok: true, remaining: limit - bucket.count, resetAt: bucket.resetAt };
}

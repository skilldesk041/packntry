import "server-only";
import { getServerEnv } from "@/config/env";

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

const MAX_BUCKET_COUNT = 5000;
const buckets = new Map<string, RateLimitBucket>();

function pruneExpired(now: number): void {
  if (buckets.size < MAX_BUCKET_COUNT) {
    return;
  }
  for (const [key, bucket] of buckets.entries()) {
    if (bucket.resetAt <= now) {
      buckets.delete(key);
    }
  }
  if (buckets.size >= MAX_BUCKET_COUNT) {
    const oldestKey = buckets.keys().next().value;
    if (oldestKey) {
      buckets.delete(oldestKey);
    }
  }
}

/**
 * Bounded process-local sliding-window rate limiter.
 * Note: Sufficient for single-instance/local dev; multi-instance production
 * requires a shared distributed store.
 */
export function checkRateLimit(
  key: string,
  options?: { windowMs?: number; maxAttempts?: number; now?: number }
): RateLimitResult {
  const env = getServerEnv();
  const windowMs = options?.windowMs ?? env.RATE_LIMIT_WINDOW_MS;
  const maxAttempts = options?.maxAttempts ?? env.RATE_LIMIT_MAX_ATTEMPTS;
  const now = options?.now ?? Date.now();

  pruneExpired(now);

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: Math.max(0, maxAttempts - 1),
      resetAt,
    };
  }

  existing.count += 1;
  const allowed = existing.count <= maxAttempts;
  return {
    allowed,
    remaining: Math.max(0, maxAttempts - existing.count),
    resetAt: existing.resetAt,
  };
}

export function resetRateLimit(key: string): void {
  buckets.delete(key);
}

export function resetRateLimitBuckets(): void {
  buckets.clear();
}

interface RateEntry {
  count: number;
  resetAt: number;
  blockedUntil: number;
}

const store = new Map<string, RateEntry>();

/**
 * Rate limiter sederhana berbasis memori untuk mencegah brute-force & spam API.
 */
export function checkRateLimit(
  key: string,
  options: { maxAttempts: number; windowMs: number; blockMs?: number }
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = store.get(key);

  if (entry && entry.blockedUntil > now) {
    return {
      allowed: false,
      retryAfterSec: Math.ceil((entry.blockedUntil - now) / 1000),
    };
  }

  if (!entry || entry.resetAt <= now) {
    store.set(key, {
      count: 1,
      resetAt: now + options.windowMs,
      blockedUntil: 0,
    });
    return { allowed: true, retryAfterSec: 0 };
  }

  entry.count += 1;
  if (entry.count > options.maxAttempts) {
    const blockDuration = options.blockMs ?? options.windowMs;
    entry.blockedUntil = now + blockDuration;
    store.set(key, entry);
    return {
      allowed: false,
      retryAfterSec: Math.ceil(blockDuration / 1000),
    };
  }

  store.set(key, entry);
  return { allowed: true, retryAfterSec: 0 };
}

export function resetRateLimit(key: string): void {
  store.delete(key);
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return headers.get("x-real-ip") || "unknown";
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAtMs: number;
}

const buckets = new Map<string, number[]>();

/**
 * In-memory sliding-window rate limiter suitable for single-instance/dev deployments.
 * For horizontally scaled production environments, back this interface with Redis/Upstash.
 */
export function checkRateLimit(
  key: string,
  options: { limit: number; windowMs: number; nowMs?: number },
): RateLimitResult {
  const now = options.nowMs ?? Date.now();
  const windowStart = now - options.windowMs;
  const timestamps = (buckets.get(key) ?? []).filter((ts) => ts > windowStart);

  if (timestamps.length >= options.limit) {
    const oldest = timestamps[0] ?? now;
    buckets.set(key, timestamps);
    return {
      allowed: false,
      remaining: 0,
      resetAtMs: oldest + options.windowMs,
    };
  }

  timestamps.push(now);
  buckets.set(key, timestamps);
  return {
    allowed: true,
    remaining: Math.max(0, options.limit - timestamps.length),
    resetAtMs: now + options.windowMs,
  };
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headers.get("x-real-ip")?.trim() || "unknown";
}

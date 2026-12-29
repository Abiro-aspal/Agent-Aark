import { consumeSharedCounter, peekSharedCounter, resetSharedCounter } from './sharedRedis';

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const MAX_KEYS = 10_000;

function prune(now: number) {
  if (buckets.size < MAX_KEYS) return;
  for (const [k, b] of buckets) {
    if (b.resetAt <= now) buckets.delete(k);
  }
  // Still over capacity: drop oldest entries so an attacker can't exhaust memory with unique keys.
  while (buckets.size >= MAX_KEYS) {
    const first = buckets.keys().next().value;
    if (first === undefined) break;
    buckets.delete(first);
  }
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/** Local fixed-window counter, retained for deterministic unit tests and development fallback. */
export function consume(key: string, limit: number, windowMs: number, now = Date.now()): RateLimitResult {
  prune(now);
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }
  existing.count += 1;
  const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
  return { allowed: existing.count <= limit, remaining: Math.max(0, limit - existing.count), retryAfterSeconds };
}

export async function consumeRateLimit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  const shared = await consumeSharedCounter(key, limit, windowMs);
  return shared || consume(key, limit, windowMs);
}

/** Checks the current state without counting an attempt. */
export function peek(key: string, limit: number, now = Date.now()): RateLimitResult {
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) return { allowed: true, remaining: limit, retryAfterSeconds: 0 };
  return {
    allowed: b.count < limit,
    remaining: Math.max(0, limit - b.count),
    retryAfterSeconds: Math.max(1, Math.ceil((b.resetAt - now) / 1000)),
  };
}

export async function peekRateLimit(key: string, limit: number): Promise<RateLimitResult> {
  const shared = await peekSharedCounter(key, limit);
  return shared || peek(key, limit);
}

export function reset(key: string) {
  buckets.delete(key);
}

export async function resetRateLimit(key: string): Promise<void> {
  const shared = await resetSharedCounter(key);
  if (!shared) reset(key);
}

export function clientIp(headers: Headers): string {
  // Only trust the proxy-set header when explicitly told the app sits behind one.
  if (process.env.TRUST_PROXY === 'true') {
    const fwd = headers.get('x-forwarded-for');
    if (fwd) return fwd.split(',')[0].trim().slice(0, 64);
  }
  return 'direct';
}

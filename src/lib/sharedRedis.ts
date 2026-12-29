import { createClient } from 'redis';

type RedisClient = ReturnType<typeof createClient>;

const SESSION_IDLE_TTL_MS = 30 * 60 * 1000;
const SESSION_KEY_PREFIX = 'agent-aark:session:';
const RATE_LIMIT_KEY_PREFIX = 'agent-aark:rate-limit:';
const APPROVAL_KEY_PREFIX = 'agent-aark:approval:';

// Stored on globalThis because Next.js dev compiles middleware and route handlers into separate module instances.
const globalForSessions = globalThis as typeof globalThis & { __aarkLocalSessions?: Map<string, number> };
const localSessions = (globalForSessions.__aarkLocalSessions ??= new Map<string, number>());
let client: RedisClient | undefined;
let connection: Promise<RedisClient> | undefined;

const consumeScript = `
local count = redis.call('INCR', KEYS[1])
if count == 1 or redis.call('PTTL', KEYS[1]) < 0 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
return { count, redis.call('PTTL', KEYS[1]) }
`;

const peekScript = `
local count = tonumber(redis.call('GET', KEYS[1]) or '0')
return { count, redis.call('PTTL', KEYS[1]) }
`;

const touchSessionScript = `
if redis.call('EXISTS', KEYS[1]) == 0 then return 0 end
redis.call('PEXPIRE', KEYS[1], ARGV[1])
return 1
`;

const consumeApprovalScript = `
local raw = redis.call('GET', KEYS[1])
if not raw then return '' end
local approval = cjson.decode(raw)
if approval.recordNumber ~= ARGV[1] then return '' end
redis.call('DEL', KEYS[1])
return raw
`;

async function getClient(): Promise<RedisClient | null> {
  const url = process.env.RATE_LIMIT_REDIS_URL;
  if (!url) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('RATE_LIMIT_REDIS_URL must be configured in production.');
    }
    return null;
  }

  if (!client) {
    client = createClient({ url });
    client.on('error', (error) => {
      console.error('[sharedRedis] Redis client error:', error.message);
    });
  }
  if (!client.isOpen) {
    if (!connection) {
      const currentClient = client;
      connection = currentClient.connect().then(
        () => currentClient,
        (error: unknown) => {
          connection = undefined;
          throw new Error('Unable to connect to the shared Redis store.', { cause: error });
        },
      );
    }
    return connection;
  }
  return client;
}

function getCounterResult(value: unknown): { count: number; retryAfterSeconds: number } {
  if (!Array.isArray(value) || typeof value[0] !== 'number' || typeof value[1] !== 'number') {
    throw new Error('Redis returned an invalid rate-limit counter response.');
  }
  const count = value[0];
  const ttl = value[1];
  return {
    count,
    retryAfterSeconds: ttl > 0 ? Math.max(1, Math.ceil(ttl / 1000)) : 0,
  };
}

export async function consumeSharedCounter(
  key: string,
  limit: number,
  windowMs: number,
): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number } | null> {
  const redis = await getClient();
  if (!redis) return null;

  const value = await redis.eval(consumeScript, {
    keys: [`${RATE_LIMIT_KEY_PREFIX}${key}`],
    arguments: [String(windowMs)],
  });
  const result = getCounterResult(value);
  return {
    allowed: result.count <= limit,
    remaining: Math.max(0, limit - result.count),
    retryAfterSeconds: result.retryAfterSeconds,
  };
}

export async function peekSharedCounter(
  key: string,
  limit: number,
): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number } | null> {
  const redis = await getClient();
  if (!redis) return null;

  const value = await redis.eval(peekScript, {
    keys: [`${RATE_LIMIT_KEY_PREFIX}${key}`],
    arguments: [],
  });
  const result = getCounterResult(value);
  return {
    allowed: result.count < limit,
    remaining: Math.max(0, limit - result.count),
    retryAfterSeconds: result.retryAfterSeconds,
  };
}

export async function resetSharedCounter(key: string): Promise<boolean> {
  const redis = await getClient();
  if (!redis) return false;
  await redis.del(`${RATE_LIMIT_KEY_PREFIX}${key}`);
  return true;
}

export async function registerActiveSession(jti: string, expiresAt: number): Promise<void> {
  const ttl = Math.min(SESSION_IDLE_TTL_MS, expiresAt - Date.now());
  if (ttl <= 0) throw new Error('Cannot register an expired session.');

  const redis = await getClient();
  if (!redis) {
    localSessions.set(jti, Date.now() + ttl);
    return;
  }
  await redis.set(`${SESSION_KEY_PREFIX}${jti}`, '1', { PX: ttl });
}

export async function touchActiveSession(jti: string, expiresAt: number): Promise<boolean> {
  const ttl = Math.min(SESSION_IDLE_TTL_MS, expiresAt - Date.now());
  if (ttl <= 0) return false;

  const redis = await getClient();
  if (!redis) {
    const expires = localSessions.get(jti);
    if (!expires || expires <= Date.now()) {
      localSessions.delete(jti);
      return false;
    }
    localSessions.set(jti, Date.now() + ttl);
    return true;
  }
  const refreshed = await redis.eval(touchSessionScript, {
    keys: [`${SESSION_KEY_PREFIX}${jti}`],
    arguments: [String(ttl)],
  });
  if (refreshed !== 0 && refreshed !== 1) {
    throw new Error('Redis returned an invalid session response.');
  }
  return refreshed === 1;
}

export async function revokeActiveSession(jti: string): Promise<void> {
  const redis = await getClient();
  if (!redis) {
    localSessions.delete(jti);
    return;
  }
  await redis.del(`${SESSION_KEY_PREFIX}${jti}`);
}

export async function storeSharedApproval(key: string, value: string, ttlMs: number): Promise<boolean | undefined> {
  const redis = await getClient();
  if (!redis) return undefined;
  const result = await redis.set(`${APPROVAL_KEY_PREFIX}${key}`, value, { NX: true, PX: ttlMs });
  return result === 'OK';
}

export async function consumeSharedApproval(key: string, recordNumber: string): Promise<string | null | undefined> {
  const redis = await getClient();
  if (!redis) return undefined;
  const result = await redis.eval(consumeApprovalScript, {
    keys: [`${APPROVAL_KEY_PREFIX}${key}`],
    arguments: [recordNumber],
  });
  if (typeof result === 'string') return result.length ? result : null;
  if (result === null || result === false) return null;
  throw new Error('Redis returned an invalid remediation approval response.');
}

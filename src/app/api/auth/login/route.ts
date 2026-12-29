import { NextRequest, NextResponse } from 'next/server';
import { verifyCredentials, createSessionToken, registerSessionToken, SESSION_COOKIE_NAME, SESSION_TTL_MS } from '@/lib/auth';
import { consumeRateLimit, peekRateLimit, resetRateLimit, clientIp } from '@/lib/rateLimit';
import { getLogger } from '@/lib/logger';
import { z } from 'zod';
import { parseJsonBody } from '@/lib/apiSecurity';

const loginSchema = z.object({
  email: z.string().min(1).max(254),
  password: z.string().min(1).max(256),
});
const MAX_FAILURES = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
const IP_LIMIT = 30;
const IP_WINDOW_MS = 15 * 60 * 1000;

function tooMany(retryAfterSeconds: number) {
  return NextResponse.json(
    { error: 'Too many attempts. Try again later.' },
    { status: 429, headers: { 'Retry-After': String(retryAfterSeconds) } },
  );
}

export async function POST(req: NextRequest) {
  const logger = getLogger();
  const ip = clientIp(req.headers);

  let ipState;
  try {
    ipState = await consumeRateLimit(`login:ip:${ip}`, IP_LIMIT, IP_WINDOW_MS);
  } catch (error) {
    logger.error({ err: error, event: 'security.rate_limit_store_unavailable' }, 'Shared rate-limit store is unavailable');
    return NextResponse.json({ error: 'Security service temporarily unavailable' }, { status: 503 });
  }
  if (!ipState.allowed) {
    logger.warn({ event: 'auth.rate_limited', scope: 'ip' }, 'Login rate limit exceeded');
    return tooMany(ipState.retryAfterSeconds);
  }

  const parsed = await parseJsonBody(req, loginSchema, 4 * 1024);
  if ('response' in parsed) return parsed.response;
  const { email, password } = parsed.data;

  // Lock by account so distributed guessing against one user is also throttled.
  const accountKey = `login:acct:${email.trim().toLowerCase()}`;
  let lock;
  try {
    lock = await peekRateLimit(accountKey, MAX_FAILURES);
  } catch (error) {
    logger.error({ err: error, event: 'security.rate_limit_store_unavailable' }, 'Shared rate-limit store is unavailable');
    return NextResponse.json({ error: 'Security service temporarily unavailable' }, { status: 503 });
  }
  if (!lock.allowed) {
    logger.warn({ event: 'auth.locked_out' }, 'Login attempted on locked account');
    return tooMany(lock.retryAfterSeconds);
  }

  const user = verifyCredentials(email, password);
  if (!user) {
    try {
      await consumeRateLimit(accountKey, MAX_FAILURES, LOCKOUT_MS);
    } catch (error) {
      logger.error({ err: error, event: 'security.rate_limit_store_unavailable' }, 'Shared rate-limit store is unavailable');
      return NextResponse.json({ error: 'Security service temporarily unavailable' }, { status: 503 });
    }
    logger.warn({ event: 'auth.login_failed' }, 'Failed login attempt');
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
  }

  try {
    await resetRateLimit(accountKey);
  } catch (error) {
    logger.error({ err: error, event: 'security.rate_limit_store_unavailable' }, 'Shared rate-limit store is unavailable');
    return NextResponse.json({ error: 'Security service temporarily unavailable' }, { status: 503 });
  }
  logger.info({ event: 'auth.login_success', userId: user.id }, 'Login succeeded');

  const token = createSessionToken(user);
  try {
    await registerSessionToken(token);
  } catch (error) {
    logger.error({ err: error, event: 'security.session_store_unavailable' }, 'Shared session store is unavailable');
    return NextResponse.json({ error: 'Authentication service temporarily unavailable' }, { status: 503 });
  }
  const res = NextResponse.json({ user });
  res.headers.set('Cache-Control', 'no-store');
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
  return res;
}

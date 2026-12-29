import { NextRequest, NextResponse } from 'next/server';
import { createSessionToken, registerSessionToken, SESSION_COOKIE_NAME, SESSION_TTL_MS } from '@/lib/auth';
import { DEMO_PROFILES } from '@/lib/demoProfiles';
import { consumeRateLimit, clientIp } from '@/lib/rateLimit';
import { getLogger } from '@/lib/logger';
import { z } from 'zod';
import { parseJsonBody } from '@/lib/apiSecurity';

const demoLoginSchema = z.object({ email: z.string().email().max(254) });

export async function POST(req: NextRequest) {
  const logger = getLogger();
  // Password-free login must never be reachable in production, regardless of the flag.
  if (process.env.NODE_ENV === 'production' || process.env.DEMO_LOGIN_ENABLED !== 'true') {
    return NextResponse.json({ error: 'Demo login is disabled' }, { status: 403 });
  }

  let limit;
  try {
    limit = await consumeRateLimit(`demo:ip:${clientIp(req.headers)}`, 30, 15 * 60 * 1000);
  } catch (error) {
    logger.error({ err: error, event: 'security.rate_limit_store_unavailable' }, 'Shared rate-limit store is unavailable');
    return NextResponse.json({ error: 'Security service temporarily unavailable' }, { status: 503 });
  }
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } });
  }

  const parsed = await parseJsonBody(req, demoLoginSchema, 4 * 1024);
  if ('response' in parsed) return parsed.response;
  const body = parsed.data;

  const email = (body.email || '').trim().toLowerCase();
  const user = DEMO_PROFILES.find((p) => p.email === email);
  if (!user) {
    return NextResponse.json({ error: 'Unknown demo profile' }, { status: 404 });
  }

  const token = createSessionToken(user);
  try {
    await registerSessionToken(token);
  } catch (error) {
    logger.error({ err: error, event: 'security.session_store_unavailable' }, 'Shared session store is unavailable');
    return NextResponse.json({ error: 'Authentication service temporarily unavailable' }, { status: 503 });
  }
  const res = NextResponse.json({ user });
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: false, // demo login is unreachable in production
    sameSite: 'strict',
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
  return res;
}

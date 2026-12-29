import { NextRequest, NextResponse } from 'next/server';
import { hashPassword, createSessionToken, registerSessionToken, SESSION_COOKIE_NAME, SESSION_TTL_MS, isReservedEmail } from '@/lib/auth';
import { createStoredUser } from '@/lib/userStore';
import { validateEmail, validateName, validatePassword } from '@/lib/validation';
import { consumeRateLimit, clientIp } from '@/lib/rateLimit';
import { getLogger } from '@/lib/logger';
import { z } from 'zod';
import { parseJsonBody } from '@/lib/apiSecurity';

const signupSchema = z.object({
  email: z.string().max(254),
  name: z.string().max(100),
  password: z.string().max(256),
});

export async function POST(req: NextRequest) {
  const logger = getLogger();

  let limit;
  try {
    limit = await consumeRateLimit(`signup:ip:${clientIp(req.headers)}`, 5, 60 * 60 * 1000);
  } catch (error) {
    logger.error({ err: error, event: 'security.rate_limit_store_unavailable' }, 'Shared rate-limit store is unavailable');
    return NextResponse.json({ error: 'Security service temporarily unavailable' }, { status: 503 });
  }
  if (!limit.allowed) {
    logger.warn({ event: 'auth.signup_rate_limited' }, 'Signup rate limit exceeded');
    return NextResponse.json(
      { error: 'Too many sign-up attempts. Try again later.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
    );
  }

  const parsed = await parseJsonBody(req, signupSchema, 4 * 1024);
  if ('response' in parsed) return parsed.response;
  const body = parsed.data;

  const emailErr = validateEmail(body.email);
  const nameErr = validateName(body.name);
  if (emailErr || nameErr) return NextResponse.json({ error: emailErr || nameErr }, { status: 400 });

  const email = body.email.trim().toLowerCase();
  const name = body.name.trim();
  const pwErr = validatePassword(body.password, email, name);
  if (pwErr) return NextResponse.json({ error: pwErr }, { status: 400 });

  if (isReservedEmail(email)) {
    return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 });
  }

  let user;
  try {
    user = createStoredUser({ email, name, passwordHash: hashPassword(body.password) });
  } catch (error) {
    logger.error({ err: error, event: 'auth.signup_storage_unavailable' }, 'Signup storage is unavailable');
    return NextResponse.json({ error: 'Account registration is temporarily unavailable' }, { status: 503 });
  }
  if (!user) {
    return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 });
  }

  logger.info({ event: 'auth.signup', userId: user.id }, 'Account created');

  const sessionUser = { id: user.id, email: user.email, name: user.name, isAdmin: false };
  const token = createSessionToken(sessionUser);
  try {
    await registerSessionToken(token);
  } catch (error) {
    logger.error({ err: error, event: 'security.session_store_unavailable' }, 'Shared session store is unavailable');
    return NextResponse.json({ error: 'Authentication service temporarily unavailable' }, { status: 503 });
  }
  const res = NextResponse.json({ user: sessionUser }, { status: 201 });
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

import { NextRequest, NextResponse } from 'next/server';
import { revokeSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';
import { getLogger } from '@/lib/logger';

export async function POST(req: NextRequest) {
  const logger = getLogger();
  let status = 200;
  try {
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    await revokeSessionToken(token);
  } catch (error) {
    logger.error({ err: error, event: 'security.session_store_unavailable' }, 'Shared session store is unavailable');
    status = 503;
  }
  const res = NextResponse.json(
    status === 200 ? { success: true } : { error: 'Authentication service temporarily unavailable' },
    { status },
  );
  res.headers.set('Cache-Control', 'no-store');
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  });
  return res;
}

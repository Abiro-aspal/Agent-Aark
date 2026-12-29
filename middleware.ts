import { NextRequest, NextResponse } from 'next/server';
import { touchActiveSession } from './lib/sharedRedis';

const SESSION_COOKIE_NAME = 'aark_session';

const publicRoutes = new Set([
  'GET /api/auth/me',
  'POST /api/auth/login',
  'POST /api/auth/signup',
  'POST /api/auth/demo',
  'POST /api/auth/logout',
  'GET /api/health',
  'GET /api/sns',
  'POST /api/sns',
  'POST /api/servicenow/webhook',
]);

function decodeBase64Url(value: string): Uint8Array | null {
  try {
    const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

async function getValidSession(token: string | undefined, secret: string): Promise<{ jti: string; exp: number } | null> {
  if (!token || token.length > 8192) return null;
  const [encodedPayload, encodedSignature, ...extra] = token.split('.');
  if (!encodedPayload || !encodedSignature || extra.length) return null;
  const payloadBytes = decodeBase64Url(encodedPayload);
  const signature = decodeBase64Url(encodedSignature);
  if (!payloadBytes || !signature) return null;

  try {
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const validSignature = await crypto.subtle.verify(
      'HMAC',
      key,
      toArrayBuffer(signature),
      new TextEncoder().encode(encodedPayload),
    );
    if (!validSignature) return null;

    const payload = JSON.parse(new TextDecoder().decode(payloadBytes));
    if (
      typeof payload.id === 'string' &&
      typeof payload.email === 'string' &&
      typeof payload.name === 'string' &&
      typeof payload.isAdmin === 'boolean' &&
      typeof payload.jti === 'string' &&
      typeof payload.iat === 'number' &&
      typeof payload.exp === 'number' &&
      Date.now() <= payload.exp &&
      payload.exp > payload.iat &&
      payload.exp - payload.iat <= 8 * 60 * 60 * 1000
    ) return { jti: payload.jti, exp: payload.exp };
    return null;
  } catch {
    return null;
  }
}

function matchesInternalToken(provided: string | null, expected: string | undefined): boolean {
  if (!provided || !expected) return false;
  const providedBytes = new TextEncoder().encode(provided);
  const expectedBytes = new TextEncoder().encode(expected);
  if (providedBytes.length !== expectedBytes.length) return false;
  let mismatch = 0;
  for (let i = 0; i < providedBytes.length; i++) mismatch |= providedBytes[i] ^ expectedBytes[i];
  return mismatch === 0;
}

export async function middleware(req: NextRequest) {
  const routeKey = `${req.method} ${req.nextUrl.pathname}`;
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (publicRoutes.has(routeKey) && !(routeKey === 'GET /api/auth/me' && token)) return NextResponse.next();

  const authorization = req.headers.get('authorization');
  if (authorization?.startsWith('Bearer ') &&
      matchesInternalToken(authorization.slice('Bearer '.length).trim(), process.env.INTERNAL_API_TOKEN)) {
    return NextResponse.next();
  }

  const secret = process.env.SESSION_SECRET;
  const session = secret && secret.length >= 32 ? await getValidSession(token, secret) : null;
  if (session) {
    try {
      if (await touchActiveSession(session.jti, session.exp)) {
        return NextResponse.next();
      }
    } catch (error) {
      console.error('[middleware] Shared session store is unavailable:', error instanceof Error ? error.name : 'unknown error');
      return NextResponse.json({ error: 'Authentication service temporarily unavailable' }, { status: 503 });
    }
  }

  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

export const config = {
  matcher: '/api/:path*',
  runtime: 'nodejs',
};

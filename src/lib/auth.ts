import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { findStoredUser } from './userStore';
import { DEMO_PROFILES } from './demoProfiles';
import { registerActiveSession, revokeActiveSession } from './sharedRedis';

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  isAdmin: boolean;
}

export interface SessionClaims {
  user: SessionUser;
  jti: string;
  iat: number;
  exp: number;
}

interface AuthUserConfig {
  id?: string;
  email: string;
  /** Format produced by hashPassword(): scrypt$N$r$p$saltHex$hashHex. Plaintext passwords are not accepted. */
  passwordHash: string;
  name?: string;
  isAdmin?: boolean;
}

export const SESSION_COOKIE_NAME = 'aark_session';
export const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // absolute session lifetime: 8 hours

const SCRYPT_N = 32768;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;
const SCRYPT_MAXMEM = 128 * 1024 * 1024;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P, maxmem: SCRYPT_MAXMEM });
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString('hex')}$${hash.toString('hex')}`;
}

function verifyPasswordHash(password: string, stored: string): boolean {
  const parts = stored.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [, n, r, p, saltHex, hashHex] = parts;
  try {
    const expected = Buffer.from(hashHex, 'hex');
    const actual = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length, {
      N: Number(n), r: Number(r), p: Number(p), maxmem: SCRYPT_MAXMEM,
    });
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

// Verified against when the email is unknown so response time doesn't reveal which accounts exist.
const DUMMY_HASH = hashPassword(crypto.randomBytes(16).toString('hex'));

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET must be set to a random value of at least 32 characters.');
  }
  return secret;
}

function getConfiguredUsers(): AuthUserConfig[] {
  const raw = process.env.AUTH_USERS;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    console.error('[auth] AUTH_USERS environment variable is not valid JSON.');
    return [];
  }
}

function sign(payload: string): string {
  return crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/** Emails that self-signup must not claim: env-configured accounts and the demo profiles. */
export function isReservedEmail(email: string): boolean {
  const e = email.trim().toLowerCase();
  return (
    getConfiguredUsers().some((u) => typeof u.email === 'string' && u.email.toLowerCase() === e) ||
    DEMO_PROFILES.some((p) => p.email === e)
  );
}

/** Validates email/password against AUTH_USERS, then the self-signup user store. Returns null on any mismatch. */
export function verifyCredentials(email: string, password: string): SessionUser | null {
  const normalized = email.trim().toLowerCase();
  const envUser = getConfiguredUsers().find((u) => typeof u.email === 'string' && u.email.toLowerCase() === normalized);
  const stored = envUser ? undefined : findStoredUser(normalized);
  const hash = envUser?.passwordHash || stored?.passwordHash || DUMMY_HASH;
  const passwordOk = verifyPasswordHash(password, hash);
  if (!passwordOk) return null;
  if (envUser) {
    return {
      id: envUser.id || `user-${envUser.email}`,
      email: envUser.email,
      name: envUser.name || envUser.email,
      isAdmin: !!envUser.isAdmin,
    };
  }
  if (stored) return { id: stored.id, email: stored.email, name: stored.name, isAdmin: stored.isAdmin };
  return null;
}

export function createSessionToken(user: SessionUser): string {
  const payload = JSON.stringify({ ...user, jti: crypto.randomUUID(), iat: Date.now(), exp: Date.now() + SESSION_TTL_MS });
  const encodedPayload = Buffer.from(payload).toString('base64url');
  return `${encodedPayload}.${sign(encodedPayload)}`;
}

export function verifySessionToken(token: string | undefined | null): SessionUser | null {
  return verifySessionClaims(token)?.user || null;
}

export function verifySessionClaims(token: string | undefined | null): SessionClaims | null {
  if (!token) return null;
  const [encodedPayload, signature, ...extra] = token.split('.');
  if (!encodedPayload || !signature || extra.length) return null;
  if (!timingSafeEqualStr(signature, sign(encodedPayload))) return null;
  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf-8'));
    if (
      typeof payload.id !== 'string' ||
      typeof payload.email !== 'string' ||
      typeof payload.name !== 'string' ||
      typeof payload.isAdmin !== 'boolean' ||
      typeof payload.jti !== 'string' ||
      typeof payload.iat !== 'number' ||
      typeof payload.exp !== 'number' ||
      Date.now() > payload.exp ||
      payload.exp <= payload.iat ||
      payload.exp - payload.iat > SESSION_TTL_MS
    ) return null;
    return {
      user: { id: payload.id, email: payload.email, name: payload.name, isAdmin: payload.isAdmin },
      jti: payload.jti,
      iat: payload.iat,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}

export async function registerSessionToken(token: string): Promise<void> {
  const claims = verifySessionClaims(token);
  if (!claims) throw new Error('Cannot register an invalid session token.');
  await registerActiveSession(claims.jti, claims.exp);
}

export async function revokeSessionToken(token: string | undefined | null): Promise<void> {
  const claims = verifySessionClaims(token);
  if (claims) await revokeActiveSession(claims.jti);
}

/** Accepts either a valid session cookie (browser UI) or an INTERNAL_API_TOKEN bearer header (service-to-service). */
export function authenticateRequest(req: NextRequest): SessionUser | null {
  const authHeader = req.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    const expected = process.env.INTERNAL_API_TOKEN;
    if (expected && token && timingSafeEqualStr(token, expected)) {
      return { id: 'service-account', email: 'service@internal', name: 'Service Account', isAdmin: true };
    }
    return null;
  }
  return verifySessionToken(req.cookies.get(SESSION_COOKIE_NAME)?.value);
}

export function requireAuth(req: NextRequest): { user: SessionUser } | { response: NextResponse } {
  const user = authenticateRequest(req);
  if (!user) {
    return { response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }
  return { user };
}

export function requireAdmin(req: NextRequest): { user: SessionUser } | { response: NextResponse } {
  const result = requireAuth(req);
  if ('response' in result) return result;
  if (!result.user.isAdmin) {
    return { response: NextResponse.json({ error: 'Forbidden: admin privileges required' }, { status: 403 }) };
  }
  return result;
}

/** Constant-time shared-secret check for external webhooks (ServiceNow, SNS) that can't hold a session cookie. */
export function verifySharedSecret(provided: string | null | undefined, envVarName: string): boolean {
  const expected = process.env[envVarName];
  if (!expected || !provided) return false;
  return timingSafeEqualStr(provided, expected);
}

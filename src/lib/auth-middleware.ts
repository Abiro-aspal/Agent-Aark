import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getLogger } from './logger';

const INTERNAL_API_TOKEN = process.env.INTERNAL_API_TOKEN;
const WEBHOOK_SECRET = process.env.SERVICENOW_WEBHOOK_SECRET;

/**
 * Validates Bearer token for internal API calls
 * Returns error response if invalid, null if valid
 */
export function requireInternalAuth(request: NextRequest) {
  const logger = getLogger();
  const authHeader = request.headers.get('authorization');

  if (!authHeader) {
    logger.warn('Missing authorization header');
    return NextResponse.json(
      { error: 'Missing authorization header' },
      { status: 401 }
    );
  }

  if (!authHeader.startsWith('Bearer ')) {
    logger.warn('Invalid authorization header format');
    return NextResponse.json(
      { error: 'Authorization header must be Bearer <token>' },
      { status: 401 }
    );
  }

  const token = authHeader.slice(7); // Remove "Bearer "

  if (!INTERNAL_API_TOKEN) {
    logger.error('INTERNAL_API_TOKEN environment variable not configured');
    return NextResponse.json(
      { error: 'Server misconfigured' },
      { status: 500 }
    );
  }

  // Timing-safe comparison to prevent timing attacks
  if (!timingSafeEqual(token, INTERNAL_API_TOKEN)) {
    logger.warn({ providedLength: token.length }, 'Invalid API token');
    return NextResponse.json(
      { error: 'Invalid or expired token' },
      { status: 403 }
    );
  }

  logger.debug('API token validated successfully');
  return null; // Success
}

/**
 * Verifies webhook signature from ServiceNow
 */
export function verifyWebhookSignature(request: NextRequest, body: string): boolean {
  const logger = getLogger();
  const signature = request.headers.get('x-servicenow-signature');

  if (!signature) {
    logger.warn('Missing webhook signature header');
    return false;
  }

  if (!WEBHOOK_SECRET) {
    logger.error('SERVICENOW_WEBHOOK_SECRET environment variable not configured');
    return false;
  }

  try {
    const hash = crypto
      .createHmac('sha256', WEBHOOK_SECRET)
      .update(body)
      .digest('hex');

    const signatureBuffer = Buffer.from(signature, 'hex');
    const hashBuffer = Buffer.from(hash, 'hex');

    if (signatureBuffer.length !== hashBuffer.length) {
      logger.warn('Webhook signature length mismatch');
      return false;
    }

    const isValid = crypto.timingSafeEqual(signatureBuffer, hashBuffer);
    if (!isValid) {
      logger.warn('Webhook signature verification failed');
    } else {
      logger.debug('Webhook signature verified');
    }

    return isValid;
  } catch (error) {
    logger.error(
      { error: error instanceof Error ? error.message : String(error) },
      'Webhook signature verification error'
    );
    return false;
  }
}

/**
 * Timing-safe string comparison to prevent timing attacks
 */
function timingSafeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);

  if (bufferA.length !== bufferB.length) {
    return false;
  }

  try {
    return crypto.timingSafeEqual(bufferA, bufferB);
  } catch {
    return false;
  }
}

/**
 * Extract user ID from authenticated request
 */
export function getUserIdFromAuth(request: NextRequest): string | null {
  // TODO: Implement JWT parsing if using JWT tokens
  // For now, return a generic user ID
  return 'api-caller';
}

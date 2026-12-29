import { NextRequest, NextResponse } from 'next/server';
import type { ZodType } from 'zod';
import { consumeRateLimit } from '@/lib/rateLimit';
import { getLogger } from '@/lib/logger';

export const DEFAULT_MAX_BODY_BYTES = 256 * 1024;

type Parsed<T> = { data: T } | { response: NextResponse };

/** Reads a JSON body with a size cap and validates it against a zod schema. */
export async function parseJsonBody<T>(
  req: NextRequest,
  schema: ZodType<T>,
  maxBytes = DEFAULT_MAX_BODY_BYTES,
): Promise<Parsed<T>> {
  const declared = Number(req.headers.get('content-length') || 0);
  if (declared > maxBytes) {
    return { response: NextResponse.json({ error: 'Request too large' }, { status: 413 }) };
  }
  const reader = req.body?.getReader();
  if (!reader) return { response: NextResponse.json({ error: 'Invalid request body' }, { status: 400 }) };
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        return { response: NextResponse.json({ error: 'Request too large' }, { status: 413 }) };
      }
      chunks.push(value);
    }
  } catch {
    return { response: NextResponse.json({ error: 'Invalid request body' }, { status: 400 }) };
  }
  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const raw = new TextDecoder().decode(bytes);
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { response: NextResponse.json({ error: 'Invalid request body' }, { status: 400 }) };
  }
  const result = schema.safeParse(json);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue?.path.join('.') || 'body';
    return { response: NextResponse.json({ error: `Invalid value for "${field}"` }, { status: 400 }) };
  }
  return { data: result.data };
}

/** Per-user rate limit; returns a 429 response when exceeded, otherwise null. */
export async function rateLimitUser(
  userId: string,
  bucket: string,
  limit: number,
  windowMs: number,
): Promise<NextResponse | null> {
  let result;
  try {
    result = await consumeRateLimit(`user:${bucket}:${userId}`, limit, windowMs);
  } catch (error) {
    getLogger().error({ err: error, event: 'security.rate_limit_store_unavailable' }, 'Shared rate-limit store is unavailable');
    return NextResponse.json({ error: 'Security service temporarily unavailable' }, { status: 503 });
  }
  if (result.allowed) return null;
  return NextResponse.json(
    { error: 'Too many requests. Please slow down.' },
    { status: 429, headers: { 'Retry-After': String(result.retryAfterSeconds) } },
  );
}

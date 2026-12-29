import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ingestDocument } from '../../../../lib/vectorStore';
import { requireAdmin } from '../../../../lib/auth';
import { parseJsonBody, rateLimitUser } from '../../../../lib/apiSecurity';

const ingestSchema = z.object({
  title: z.string().max(200).optional(),
  content: z.string().trim().min(1).max(500_000),
  category: z.string().max(100).optional(),
  filename: z.string().max(255).optional(),
  severity: z.enum(['P1 - CRITICAL', 'P2 - HIGH', 'P3 - MEDIUM', 'P4 - LOW']).optional(),
});

export async function POST(req: NextRequest) {
  const startTime = performance.now();

  const auth = requireAdmin(req);
  if ('response' in auth) return auth.response;

  const limited = await rateLimitUser(auth.user.id, 'kb-ingest', 20, 60 * 60 * 1000);
  if (limited) return limited;

  try {
    const parsed = await parseJsonBody(req, ingestSchema, 600 * 1024);
    if ('response' in parsed) return parsed.response;
    const { title, content, category, filename, severity } = parsed.data;

    const docTitle = (title || filename || 'Untitled Runbook').trim();



    const result = await ingestDocument({
      title: docTitle,
      content,
      category,
      filename,
      severity
    });

    const elapsedMs = Math.round(performance.now() - startTime);

    return NextResponse.json({
      success: true,
      documentId: result.documentId,
      title: docTitle,
      chunkCount: result.chunkCount,
      storageEngine: result.storageEngine,
      elapsedMs
    });

  } catch (err: any) {
    console.error('Ingest error:', err);
    return NextResponse.json({ error: 'Failed to ingest document' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
<<<<<<< HEAD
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
=======
import { ingestDocument } from '../../../../lib/vectorStore';
>>>>>>> origin/main

export async function POST(req: NextRequest) {
  const startTime = performance.now();

<<<<<<< HEAD
  const auth = requireAdmin(req);
  if ('response' in auth) return auth.response;

  const limited = await rateLimitUser(auth.user.id, 'kb-ingest', 20, 60 * 60 * 1000);
  if (limited) return limited;

  try {
    const parsed = await parseJsonBody(req, ingestSchema, 600 * 1024);
    if ('response' in parsed) return parsed.response;
    const { title, content, category, filename, severity } = parsed.data;
=======
  try {
    const body = await req.json();
    const { title, content, category, filename, severity, userName, isAdmin } = body;

    // RBAC: Priya acts as a user (blocked from SOP ingestion), Alex Morgan acts as Admin
    if (userName?.toLowerCase().includes('priya') || isAdmin === false) {
      return NextResponse.json({
        error: 'Forbidden: Standard users (Priya) cannot ingest or upload SOPs. Only Admin (Alex Morgan) has ingestion privileges.'
      }, { status: 403 });
    }

    if (!content || !content.trim()) {
      return NextResponse.json({ error: 'Document content is required' }, { status: 400 });
    }
>>>>>>> origin/main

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
<<<<<<< HEAD
    return NextResponse.json({ error: 'Failed to ingest document' }, { status: 500 });
=======
    return NextResponse.json({ error: err.message || 'Failed to ingest document' }, { status: 500 });
>>>>>>> origin/main
  }
}

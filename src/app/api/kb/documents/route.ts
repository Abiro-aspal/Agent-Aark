import { NextRequest, NextResponse } from 'next/server';
import { getStoredDocuments, isSupabaseConfigured } from '../../../../lib/vectorStore';
import { requireAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if ('response' in auth) return auth.response;
  try {
    const docs = await getStoredDocuments();
    return NextResponse.json({
      documents: docs,
      supabaseConnected: isSupabaseConfigured(),
      count: docs.length
    });
  } catch (err: any) {
    console.error('[KB documents GET Error]:', err);
    return NextResponse.json({ error: 'Failed to list documents' }, { status: 500 });
  }
}

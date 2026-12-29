<<<<<<< HEAD
import { NextRequest, NextResponse } from 'next/server';
import { getStoredDocuments, isSupabaseConfigured } from '../../../../lib/vectorStore';
import { requireAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if ('response' in auth) return auth.response;
=======
import { NextResponse } from 'next/server';
import { getStoredDocuments, isSupabaseConfigured } from '../../../../lib/vectorStore';

export async function GET() {
>>>>>>> origin/main
  try {
    const docs = await getStoredDocuments();
    return NextResponse.json({
      documents: docs,
      supabaseConnected: isSupabaseConfigured(),
      count: docs.length
    });
  } catch (err: any) {
<<<<<<< HEAD
    console.error('[KB documents GET Error]:', err);
    return NextResponse.json({ error: 'Failed to list documents' }, { status: 500 });
=======
    return NextResponse.json({ error: err.message }, { status: 500 });
>>>>>>> origin/main
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { fetchClosedRecords } from '@/lib/dashboard/service';
import { requireAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if ('response' in auth) return auth.response;
  try {
    const { searchParams } = new URL(req.url);
    const rangeParam = searchParams.get('range') as '7d' | '30d' | 'all' | null;
    const range = rangeParam || '30d';
    const refresh = searchParams.get('refresh') === 'true';

    const closed = await fetchClosedRecords(range, refresh);
    return NextResponse.json(closed);
  } catch (error: any) {
    console.error('[API /api/dashboard/closed GET Error]:', error);
    return NextResponse.json(
      {
        success: false,
        range: '30d',
        users: [],
        total_incidents_closed: 0,
        total_tasks_closed: 0,
        total_closed: 0,
        error: 'Internal server error',
      },
      { status: 500 }
    );
  }
}

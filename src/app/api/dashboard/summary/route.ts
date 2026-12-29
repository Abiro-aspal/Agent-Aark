import { NextRequest, NextResponse } from 'next/server';
import { fetchDashboardSummary } from '@/lib/dashboard/service';
import { requireAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if ('response' in auth) return auth.response;
  try {
    const { searchParams } = new URL(req.url);
    const refresh = searchParams.get('refresh') === 'true';
    const summary = await fetchDashboardSummary(refresh);
    return NextResponse.json(summary);
  } catch (error: any) {
    console.error('[API /api/dashboard/summary GET Error]:', error);
    return NextResponse.json(
      {
        success: false,
        users: [],
        total_open_incidents: 0,
        total_open_tasks: 0,
        total_open: 0,
        unassigned_count: 0,
        error: 'Internal server error',
      },
      { status: 500 }
    );
  }
}

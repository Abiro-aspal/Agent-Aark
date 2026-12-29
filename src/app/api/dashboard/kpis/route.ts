import { NextRequest, NextResponse } from 'next/server';
import { fetchDashboardKPIs } from '@/lib/dashboard/service';
import { requireAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if ('response' in auth) return auth.response;
  try {
    const { searchParams } = new URL(req.url);
    const refresh = searchParams.get('refresh') === 'true';
    const kpis = await fetchDashboardKPIs(refresh);
    return NextResponse.json(kpis);
  } catch (error: any) {
    console.error('[API /api/dashboard/kpis GET Error]:', error);
    return NextResponse.json(
      {
        success: false,
        total_open_incidents: 0,
        total_open_tasks: 0,
        p1_p2_open_count: 0,
        unassigned_count: 0,
        created_today: 0,
        closed_today: 0,
        by_state: [],
        by_priority: [],
        cachedAt: new Date().toLocaleTimeString(),
        error: 'Internal server error',
      },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { fetchUserDrilldown } from '@/lib/dashboard/service';
import { requireAuth } from '@/lib/auth';

export async function GET(
  req: NextRequest,
  props: { params: Promise<{ sys_id: string }> }
) {
  const auth = requireAuth(req);
  if ('response' in auth) return auth.response;
  try {
    const resolvedParams = await props.params;
    const sysId = resolvedParams.sys_id;

    if (!sysId || !/^([a-f0-9]{32}|unassigned|null)$/i.test(sysId)) {
      return NextResponse.json(
        { success: false, error: 'A valid user sys_id parameter is required' },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(req.url);
    const typeParam = searchParams.get('type');
    if (typeParam !== null && !['incident', 'task', 'all'].includes(typeParam)) {
      return NextResponse.json({ success: false, error: 'Invalid type parameter' }, { status: 400 });
    }
    const type = (typeParam || 'all') as 'incident' | 'task' | 'all';

    const drilldown = await fetchUserDrilldown(sysId, type);
    return NextResponse.json(drilldown);
  } catch (error: any) {
    console.error('[API /api/dashboard/user/[sys_id] GET Error]:', error);
    return NextResponse.json(
      {
        success: false,
        user_sys_id: '',
        user_name: '',
        type: 'all',
        count: 0,
        records: [],
        error: 'Internal server error',
      },
      { status: 500 }
    );
  }
}

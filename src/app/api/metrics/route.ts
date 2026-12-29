import { NextRequest, NextResponse } from 'next/server';
import { getMetrics, getMetricsContentType } from '../../../lib/metrics';
import { getLogger } from '../../../lib/logger';
import { requireAuth } from '@/lib/auth';

/**
 * Prometheus metrics endpoint (requires a session or INTERNAL_API_TOKEN bearer token).
 * Exposes metrics in Prometheus text format
 */
export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if ('response' in auth) return auth.response;
  const logger = getLogger();

  try {
    const metrics = await getMetrics();
    logger.debug('Metrics endpoint accessed');

    return new NextResponse(metrics, {
      headers: {
        'Content-Type': getMetricsContentType(),
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
    });
  } catch (error) {
    logger.error(
      { error: error instanceof Error ? error.message : String(error) },
      'Failed to generate metrics'
    );

    return NextResponse.json(
      { error: 'Failed to generate metrics' },
      { status: 500 }
    );
  }
}

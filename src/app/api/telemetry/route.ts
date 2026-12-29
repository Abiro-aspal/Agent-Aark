import { NextRequest, NextResponse } from 'next/server';
import { otelTracer } from '@/lib/observability/otel';
import { requireAuth } from '@/lib/auth';
import { z } from 'zod';
import { parseJsonBody } from '@/lib/apiSecurity';

export const dynamic = 'force-dynamic';

const feedbackSchema = z.object({
  traceId: z.string().min(1).max(128),
  rating: z.enum(['positive', 'negative']).optional(),
  helpfulnessScore: z.number().min(0).max(100).optional(),
  grounded: z.boolean().optional(),
  taskCompleted: z.boolean().optional(),
  escalationRequired: z.boolean().optional(),
  feedbackComment: z.string().max(10_000).optional(),
  source: z.enum(['user_feedback', 'sre_reviewer', 'automated_ragas']).optional(),
  ragasMetrics: z.record(z.string(), z.unknown()).optional(),
});
const telemetryQuerySchema = z.object({
  type: z.enum(['overview', 'trace', 'traces', 'services', 'export']),
  traceId: z.string().max(128).optional(),
  limit: z.number().int().min(1).max(500),
  errorsOnly: z.boolean(),
});

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if ('response' in auth) return auth.response;
  const searchParams = new URL(req.url).searchParams;
  const query = telemetryQuerySchema.safeParse({
    type: searchParams.get('type') || 'overview',
    traceId: searchParams.get('traceId') || undefined,
    limit: Number(searchParams.get('limit') || 50),
    errorsOnly: searchParams.get('errorsOnly') === 'true',
  });
  if (!query.success) return NextResponse.json({ success: false, error: 'Invalid telemetry query parameters' }, { status: 400 });
  try {
    const { type, traceId, limit, errorsOnly } = query.data;

    if (type === 'trace' && traceId) {
      const traceDetail = otelTracer.getTraceDetail(traceId);
      if (!traceDetail) {
        return NextResponse.json({ success: false, error: 'Trace not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, trace: traceDetail });
    }

    if (type === 'traces') {
      const traces = otelTracer.getTraces(limit, errorsOnly);
      return NextResponse.json({
        success: true,
        count: traces.length,
        traces,
      });
    }

    if (type === 'services') {
      const topology = otelTracer.getServiceTopology();
      return NextResponse.json({
        success: true,
        ...topology,
      });
    }

    if (type === 'export') {
      // OTLP JSON Export compliant with standard OpenTelemetry Collector format
      const spans = otelTracer.getSpans();
      return NextResponse.json({
        resourceSpans: [
          {
            resource: {
              attributes: [
                { key: 'service.name', value: { stringValue: 'agent-aark' } },
                { key: 'service.version', value: { stringValue: '1.0.0' } },
                { key: 'telemetry.sdk.language', value: { stringValue: 'typescript' } },
                { key: 'telemetry.sdk.name', value: { stringValue: 'opentelemetry' } },
              ],
            },
            scopeSpans: [
              {
                scope: { name: 'agent-aark-tracer', version: '1.0.0' },
                spans: spans.map((s) => ({
                  traceId: s.traceId,
                  spanId: s.spanId,
                  parentSpanId: s.parentSpanId,
                  name: s.name,
                  kind: s.kind,
                  startTimeUnixNano: s.startTimeMs * 1000000,
                  endTimeUnixNano: s.endTimeMs * 1000000,
                  attributes: Object.entries(s.attributes).map(([k, v]) => ({
                    key: k,
                    value: typeof v === 'number' ? { doubleValue: v } : { stringValue: String(v) },
                  })),
                  status: { code: s.statusCode === 'ERROR' ? 2 : 1, message: s.statusMessage },
                })),
              },
            ],
          },
        ],
      });
    }

    // Default: 'overview'
    const metrics = otelTracer.getMetrics();
    const recentTraces = otelTracer.getTraces(15);
    const topology = otelTracer.getServiceTopology();

    return NextResponse.json({
      success: true,
      metrics,
      recentTraces,
      topology,
    });
  } catch (error: any) {
    console.error('[OpenTelemetry API Error]:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process OpenTelemetry request' },
      { status: 500 }
    );
  }
}

/**
 * Record user feedback, evaluations, or quality assessments associated with a trace
 */
export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if ('response' in auth) return auth.response;
  const parsed = await parseJsonBody(req, feedbackSchema);
  if ('response' in parsed) return parsed.response;
  const body = parsed.data;

  try {
    const {
      traceId,
      rating,
      helpfulnessScore,
      grounded,
      taskCompleted,
      escalationRequired,
      feedbackComment,
      source = 'user_feedback',
      ragasMetrics,
    } = body;

    if (!traceId) {
      return NextResponse.json({ success: false, error: 'traceId is required' }, { status: 400 });
    }

    otelTracer.recordEvaluation({
      traceId,
      timestampMs: Date.now(),
      source,
      rating: rating === 'positive' || rating === 'negative' ? rating : undefined,
      helpfulnessScore: typeof helpfulnessScore === 'number' ? helpfulnessScore : undefined,
      grounded: typeof grounded === 'boolean' ? grounded : undefined,
      taskCompleted: typeof taskCompleted === 'boolean' ? taskCompleted : undefined,
      escalationRequired: typeof escalationRequired === 'boolean' ? escalationRequired : undefined,
      feedbackComment: typeof feedbackComment === 'string' ? feedbackComment : undefined,
      ragasMetrics: typeof ragasMetrics === 'object' && ragasMetrics !== null ? ragasMetrics : undefined,
    });

    return NextResponse.json({
      success: true,
      message: 'Evaluation & feedback successfully associated with trace',
      traceId,
    });
  } catch (error: any) {
    console.error('[Telemetry Feedback POST Error]:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to record feedback' },
      { status: 500 }
    );
  }
}

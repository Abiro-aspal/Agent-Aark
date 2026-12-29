import { NextRequest, NextResponse } from 'next/server';
import { otelTracer } from '@/lib/observability/otel';
import { sanitizeDiagnostics } from '@/lib/sanitizer';
import { verifySharedSecret } from '@/lib/auth';
import { z } from 'zod';
import { parseJsonBody } from '@/lib/apiSecurity';

export const dynamic = 'force-dynamic';

const serviceNowWebhookSchema = z.object({
  number: z.union([z.string().max(100), z.number()]).optional(),
  sys_id: z.string().max(100).optional(),
  short_description: z.string().max(10_000).optional(),
  description: z.string().max(10_000).optional(),
  state: z.union([z.string().max(50), z.number()]).optional(),
  incident_state: z.union([z.string().max(50), z.number()]).optional(),
  priority: z.union([z.string().max(50), z.number()]).optional(),
});

/**
 * Inbound ServiceNow Webhook Listener
 * Receives real-time push events from ServiceNow Business Rules / Outbound REST
 * whenever an Incident, RITM, or SCTASK is created or updated.
 */
export async function POST(req: NextRequest) {
  const startTime = Date.now();
  const signature = req.headers.get('x-servicenow-signature');
  if (!verifySharedSecret(signature, 'SERVICENOW_WEBHOOK_SECRET')) {
    return NextResponse.json({ error: 'Unauthorized: invalid or missing webhook signature' }, { status: 401 });
  }
  try {
    const parsed = await parseJsonBody(req, serviceNowWebhookSchema, 64 * 1024);
    if ('response' in parsed) return parsed.response;
    const rawBody = parsed.data;
    const eventType = (req.headers.get('x-servicenow-event') || 'incident_update').slice(0, 100);

    // Extract core record payload
    const recordNumber = rawBody.number || rawBody.sys_id || 'UNKNOWN';
    const shortDesc = rawBody.short_description || rawBody.description || '';
    const state = rawBody.state || rawBody.incident_state || '1';
    const priority = rawBody.priority || '3';

    // Sanitize inbound payload
    const { sanitizedText } = sanitizeDiagnostics(shortDesc);

    // Record OpenTelemetry span
    const traceId = `trace_webhook_${Math.random().toString(16).substring(2, 10)}`;
    const spanId = `span_${Math.random().toString(16).substring(2, 10)}`;
    otelTracer.recordManualSpan({
      traceId,
      spanId,
      name: `POST /api/servicenow/webhook [${recordNumber}]`,
      kind: 'SERVER',
      startTimeMs: startTime,
      endTimeMs: Date.now(),
      durationMs: Date.now() - startTime,
      statusCode: 'OK',
      attributes: {
        'service.name': 'agent-aark',
        'http.route': '/api/servicenow/webhook',
        'servicenow.record_number': recordNumber,
        'servicenow.state': state,
        'servicenow.priority': priority,
        'servicenow.event_type': eventType,
      },
      events: [
        { name: 'webhook_received', timestampMs: startTime },
        { name: 'sanitized_and_processed', timestampMs: Date.now() },
      ],
    });

    return NextResponse.json({
      success: true,
      message: `Successfully ingested real-time event for ${recordNumber}`,
      record: {
        number: recordNumber,
        state,
        priority,
        short_description: sanitizedText,
        receivedAt: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    console.error('[ServiceNow Webhook Error]:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process webhook' },
      { status: 500 }
    );
  }
}

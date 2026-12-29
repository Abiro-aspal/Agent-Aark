import { NextRequest, NextResponse } from 'next/server';
import { verifySharedSecret } from '@/lib/auth';
import { isTrustedSnsSubscribeUrl } from '@/lib/snsValidation';
import { z } from 'zod';
import { parseJsonBody } from '@/lib/apiSecurity';

const snsMessageSchema = z.object({
  Type: z.string().max(100).optional(),
  TopicArn: z.string().max(500).optional(),
  SubscribeURL: z.string().max(2_000).optional(),
  Subject: z.string().max(1_000).optional(),
  Message: z.string().max(100_000).optional(),
  Timestamp: z.string().max(100).optional(),
});

export async function GET() {
  return NextResponse.json({ status: 'online' });
}

export async function POST(req: NextRequest) {
  try {
    const token = new URL(req.url).searchParams.get('token');
    if (!verifySharedSecret(token, 'AWS_SNS_WEBHOOK_TOKEN')) {
      return NextResponse.json({ error: 'Unauthorized: invalid or missing token' }, { status: 401 });
    }

    const parsed = await parseJsonBody(req, snsMessageSchema, 128 * 1024);
    if ('response' in parsed) return parsed.response;
    const body = parsed.data;

    const messageType = req.headers.get('x-amz-sns-message-type') || body.Type;

    console.log(`[AWS SNS Webhook Received] Type: ${messageType}, Topic: ${body.TopicArn}`);

    // 1. Subscription Confirmation Handshake
    if (messageType === 'SubscriptionConfirmation' || body.Type === 'SubscriptionConfirmation') {
      const subscribeUrl = body.SubscribeURL;
      console.log('[AWS SNS] Received SubscriptionConfirmation. SubscribeURL:', subscribeUrl);

      if (isTrustedSnsSubscribeUrl(subscribeUrl)) {
        // Confirm the AWS SNS subscription
        const confirmRes = await fetch(subscribeUrl, { redirect: 'error', signal: AbortSignal.timeout(10_000) });
        console.log(`[AWS SNS] Subscription confirmation response status: ${confirmRes.status}`);
      } else if (subscribeUrl) {
        console.warn('[AWS SNS] Rejected SubscribeURL that is not a trusted AWS SNS host');
        return NextResponse.json({ error: 'Untrusted SubscribeURL' }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        action: 'confirmed',
        topicArn: body.TopicArn,
      });
    }

    // 2. Incident Alert Notification
    if (messageType === 'Notification' || body.Type === 'Notification') {
      const subject = body.Subject || 'AWS SNS Incident Alert';
      const message = body.Message || '';
      console.log(`[AWS SNS Alert] Subject: ${subject}`);
      console.log(`[AWS SNS Alert] Message: ${message}`);

      // Forward to local triage or log alert
      return NextResponse.json({
        success: true,
        action: 'alert_ingested',
        subject,
        timestamp: body.Timestamp,
      });
    }

    // 3. Unsubscribe confirmation or other events
    return NextResponse.json({ success: true, action: 'received', type: messageType });
  } catch (error: any) {
    console.error('[AWS SNS Webhook Error]:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process SNS payload' },
      { status: 500 }
    );
  }
}

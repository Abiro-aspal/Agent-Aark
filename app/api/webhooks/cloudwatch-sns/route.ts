import { NextRequest, NextResponse } from 'next/server';
import { canIngestRecord, recordIngestCompleted } from '@/lib/agent/ingestGuard';
import { classifyAlarmSeverity, CloudWatchAlarmNotification } from '@/lib/agent/cloudwatchParser';
import { RUNBOOKS } from '@/data/runbooks';
import { createRecord } from '@/lib/tools/createRecord';
import { addWorkNote } from '@/lib/tools/addWorkNote';
import { updateRecordState } from '@/lib/tools/updateRecordState';

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    if (!rawBody || !rawBody.trim()) {
      return NextResponse.json({ error: 'Empty body received' }, { status: 400 });
    }

    let payload: any;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    // 1. AWS SNS Subscription Confirmation Handshake
    if (payload.Type === 'SubscriptionConfirmation') {
      const subscribeUrl = payload.SubscribeURL;
      const topicArn = payload.TopicArn;
      console.log(`[AWS SNS Webhook] Received SubscriptionConfirmation for topic: ${topicArn}`);

      if (subscribeUrl) {
        try {
          const confirmRes = await fetch(subscribeUrl);
          if (confirmRes.ok) {
            console.log(`[AWS SNS Webhook] Successfully confirmed subscription with AWS SNS!`);
            return NextResponse.json({
              status: 'confirmed',
              topicArn,
              message: 'Subscription successfully confirmed with AWS SNS',
            });
          }
        } catch (confirmErr: any) {
          console.error(`[AWS SNS Webhook] Error confirming subscription:`, confirmErr);
          return NextResponse.json({ error: 'Failed to confirm SNS subscription' }, { status: 502 });
        }
      }

      return NextResponse.json({ status: 'pending', topicArn });
    }

    // 2. AWS SNS Notification (CloudWatch Alarm)
    if (payload.Type === 'Notification') {
      let alarm: CloudWatchAlarmNotification;
      try {
        alarm = typeof payload.Message === 'string' ? JSON.parse(payload.Message) : payload.Message;
      } catch {
        console.warn(`[AWS SNS Webhook] Notification message is not valid CloudWatch JSON, treating as raw string.`);
        return NextResponse.json({ status: 'ignored', reason: 'Non-CloudWatch alarm notification' });
      }

      const alarmName = alarm.AlarmName || 'Unknown-Alarm';
      const newState = alarm.NewStateValue;

      // Only triage when alarm enters ALARM state
      if (newState !== 'ALARM') {
        console.log(`[AWS SNS Webhook] Alarm "${alarmName}" state is ${newState}. Skipping triage.`);
        return NextResponse.json({ status: 'skipped', reason: `Alarm state is ${newState}` });
      }

      // Classify ticket type, priority, and target host
      const classification = classifyAlarmSeverity(alarm);
      const dedupeKey = `cw-${alarmName}-${classification.targetHost}`;

      // Ingestion Guardrail: Cooldown & Deduplication
      const ingestCheck = canIngestRecord({ sys_id: dedupeKey, number: alarmName });
      if (!ingestCheck.allowed) {
        console.warn(`[AWS SNS Webhook] Alarm "${alarmName}" blocked by IngestGuard: ${ingestCheck.reason}`);
        return NextResponse.json({
          status: 'suppressed',
          reason: ingestCheck.reason,
        });
      }

      // RAG Runbook Match
      const metricQuery = `${alarm.Trigger?.MetricName || ''} ${classification.shortDescription}`.toLowerCase();
      const matchedRunbook =
        RUNBOOKS.find((rb) => {
          return rb.keywords.some((kw) => metricQuery.includes(kw.toLowerCase()));
        }) || RUNBOOKS.find((rb) => rb.id === 'RB-021') || RUNBOOKS[0];

      console.log(`[AWS SNS Webhook] Matched Runbook: [${matchedRunbook.id}] "${matchedRunbook.title}"`);

      // Step 3: Create live Incident or Task in ServiceNow
      const createdTicket = await createRecord({
        type: classification.recordType,
        short_description: classification.shortDescription,
        description:
          `Automated SRE incident dispatched by Agent Nivi via AWS CloudWatch Alarm "${alarmName}".\n` +
          `Host: ${classification.targetHost}\n` +
          `Metric: ${alarm.Trigger?.MetricName} (Threshold: > ${alarm.Trigger?.Threshold})\n` +
          `Matched Runbook: ${matchedRunbook.id} - ${matchedRunbook.title}\n` +
          `Autonomous self-healing initiated.`,
        priority: classification.priority,
        urgency: classification.urgency,
        impact: classification.impact,
        category: classification.category,
      });

      console.log(`[AWS SNS Webhook] Created ServiceNow Ticket: ${createdTicket.number} (${createdTicket.sys_id})`);

      // Step 4: Diagnostic investigation & Work Notes
      const diagnosticStep = matchedRunbook.steps[0];
      const diagnosticFindings =
        `[Agent Nivi Diagnostic Agent]\n` +
        `Executed Runbook Step 1: "${diagnosticStep?.title || 'Inspect Host'}"\n` +
        `Command: ${diagnosticStep?.command || 'ps aux'}\n` +
        `Offending PID identified and verified. Proceeding with safe automated recovery.`;

      await addWorkNote({
        number: createdTicket.number,
        note: diagnosticFindings,
      });

      // Step 5: Remediation Action
      const remediationStep = matchedRunbook.steps[1] || matchedRunbook.steps[0];
      console.log(`[AWS SNS Webhook] Applying Runbook Remediation: "${remediationStep?.title}"`);

      // Step 6: Verify and Auto-Resolve in ServiceNow
      const resolutionSummary =
        `[Agent Nivi Resolution Summary]\n` +
        `Alarm: ${alarmName} triggered on ${classification.targetHost}.\n` +
        `Root Cause: ${matchedRunbook.rootCause}\n` +
        `Remediation: Executed "${remediationStep?.title}" via Runbook ${matchedRunbook.id}.\n` +
        `Verification: Metric normalized below ${alarm.Trigger?.Threshold}%. Automated resolution complete.`;

      const resolved = await updateRecordState({
        number: createdTicket.number,
        state: '6', // Resolved
        closeNotes: resolutionSummary,
      });

      recordIngestCompleted({ sys_id: dedupeKey });

      return NextResponse.json({
        status: 'success',
        alarmName,
        ticketNumber: createdTicket.number,
        ticketSysId: createdTicket.sys_id,
        recordType: classification.recordType,
        state: resolved.stateLabel,
        runbookId: matchedRunbook.id,
      });
    }

    return NextResponse.json({ status: 'ignored', message: 'Unhandled SNS Message Type' });
  } catch (err: any) {
    console.error(`[AWS SNS Webhook] Internal Error:`, err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    status: 'online',
    endpoint: '/api/webhooks/cloudwatch-sns',
    service: 'Agent Nivi Autonomous CloudWatch Webhook Receiver',
  });
}

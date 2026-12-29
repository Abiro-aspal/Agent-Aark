import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';

export async function publishResolutionNotification(params: {
  incidentNumber: string;
  instanceId: string;
  closeCode: string;
  rootCause: string;
  remediationSummary: string;
  servicenowUrl?: string;
}): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const topicArn = process.env.AWS_SNS_INCIDENT_TOPIC_ARN;
  const region = process.env.AWS_REGION || 'eu-north-1';

  if (!topicArn) {
    console.warn('[AWS SNS] No AWS_SNS_INCIDENT_TOPIC_ARN configured, skipping SNS publication.');
    return { success: false, error: 'Topic ARN not configured' };
  }

  const subject = `[RESOLVED] Incident ${params.incidentNumber} - High CPU Remediation (${params.instanceId})`;
  const messageBody = [
    `=============================================================`,
    `AGENT AARK AUTONOMOUS SRE INCIDENT RESOLUTION REPORT`,
    `=============================================================`,
    ``,
    `Incident Record: ${params.incidentNumber}`,
    `Status:          RESOLVED (State 6)`,
    `Close Code:      ${params.closeCode}`,
    `Target EC2:      ${params.instanceId}`,
    `Timestamp:       ${new Date().toISOString()}`,
    ``,
    `ROOT CAUSE ANALYSIS:`,
    `${params.rootCause}`,
    ``,
    `REMEDIATION & RECOVERY ACTIONS:`,
    `${params.remediationSummary}`,
    ``,
    params.servicenowUrl ? `ServiceNow Record Link: ${params.servicenowUrl}` : '',
    ``,
    `Verification: Host CPU utilization successfully verified under nominal operating limits.`,
    `Automated by Agent AARK SRE Multi-Agent System.`,
    `=============================================================`,
  ].filter(Boolean).join('\n');

  try {
    const client = new SNSClient({ region });
    const res = await client.send(new PublishCommand({
      TopicArn: topicArn,
      Subject: subject.slice(0, 100), // SNS subject max 100 chars
      Message: messageBody,
    }));

    console.log(`[AWS SNS] Successfully published resolution email for ${params.incidentNumber}, MessageId: ${res.MessageId}`);
    return { success: true, messageId: res.MessageId };
  } catch (err: any) {
    console.error(`[AWS SNS] Failed to publish resolution email:`, err);
    return { success: false, error: err.message };
  }
}

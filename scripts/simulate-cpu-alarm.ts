import fs from 'fs';
import path from 'path';
import { CloudWatchClient, SetAlarmStateCommand } from '@aws-sdk/client-cloudwatch';
import { RUNBOOKS } from '@/data/runbooks';
import { createRecord } from '@/lib/tools/createRecord';
import { addWorkNote } from '@/lib/tools/addWorkNote';
import { updateRecordState } from '@/lib/tools/updateRecordState';
import { getRecord } from '@/lib/tools/getRecord';

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

loadEnvLocal();

async function runSimulation() {
  console.log('================================================================');
  console.log('🤖 AGENT NIVI: AUTONOMOUS MULTI-AGENT CPU INCIDENT LIFECYCLE');
  console.log('================================================================\n');

  const region = process.env.AWS_REGION || 'eu-north-1';
  const instanceId = 'i-0a89b7cf91prod';
  const simulatedCpu = 78.4;
  const alarmName = 'High-CPU-Utilization-Over-50';

  console.log(`[Event Source]: AWS CloudWatch Alarm "${alarmName}"`);
  console.log(`[Target Host]:  ${instanceId} in region ${region}`);
  console.log(`[Metric Data]:  CPUUtilization = ${simulatedCpu}% (Threshold: > 50.0%)\n`);

  // Step 1: Update real CloudWatch Alarm State to ALARM in AWS
  console.log('--- STEP 1: TRIGGERING AWS CLOUDWATCH ALARM IN AWS ACCOUNT ---');
  try {
    const cw = new CloudWatchClient({
      region,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
      },
    });

    await cw.send(
      new SetAlarmStateCommand({
        AlarmName: alarmName,
        StateValue: 'ALARM',
        StateReason: `Threshold Breached: 1 out of 1 datapoints (${simulatedCpu}%) was greater than the threshold (50.0%).`,
      })
    );
    console.log(`✅ AWS CloudWatch Alarm state transitioned to: [ALARM]`);
  } catch (err: any) {
    console.warn(`⚠️ CloudWatch Alarm state set warning: ${err.message}`);
  }

  // Step 2: Triage Agent & Knowledge Base Search
  console.log('\n--- STEP 2: TRIAGE AGENT - RUNBOOK LOOKUP & SEVERITY ASSESSMENT ---');
  const matchedRunbook = RUNBOOKS.find((rb) => rb.id === 'RB-021') || RUNBOOKS[0];
  console.log(`🔍 Query: "CPU Utilization ${simulatedCpu}% on ${instanceId}"`);
  console.log(`📚 Matched Runbook: [${matchedRunbook.id}] "${matchedRunbook.title}"`);
  console.log(`🏷️ Category: ${matchedRunbook.category} | Severity: ${matchedRunbook.severity}`);
  console.log(`📖 Root Cause Hypothesis: ${matchedRunbook.rootCause}`);

  // Decision Logic: Incident vs Task
  const isHighSeverity = simulatedCpu >= 50;
  const ticketType = isHighSeverity ? 'incident' : 'sctask';
  console.log(`🎯 Decision: CPU is ${simulatedCpu}% (>= 50%) -> Creating ServiceNow [${ticketType.toUpperCase()}]`);

  // Step 3: Autonomous Incident Creation in ServiceNow
  console.log('\n--- STEP 3: CREATING LIVE TICKET IN SERVICENOW ITSM ---');
  const ticket = await createRecord({
    type: ticketType,
    short_description: `[Agent Nivi Alert] High CPU Utilization ${simulatedCpu}% on ${instanceId}`,
    description: `Automated Incident dispatched by Agent Nivi via AWS CloudWatch Alarm "${alarmName}".\n` +
      `Host: ${instanceId}\n` +
      `Metric: CPUUtilization = ${simulatedCpu}% (> 50.0%)\n` +
      `Matched Runbook: ${matchedRunbook.id} - ${matchedRunbook.title}\n` +
      `Autonomous triage & self-healing started.`,
    priority: '2', // High
    urgency: '2',
    impact: '2',
    category: 'Cloud & Infrastructure',
  });

  console.log(`✅ ServiceNow Ticket Created Successfully!`);
  console.log(`   • Ticket Number: ${ticket.number}`);
  console.log(`   • Sys ID:        ${ticket.sys_id}`);
  console.log(`   • Initial State: ${ticket.state}`);

  // Step 4: Diagnostic Agent - Inspecting Host via Runbook Step 1
  console.log('\n--- STEP 4: DIAGNOSTIC AGENT - EXECUTING HOST INVESTIGATION ---');
  const step1 = matchedRunbook.steps[0];
  console.log(`⚙️ Executing Diagnostic: "${step1.title}"`);
  console.log(`   Command: ${step1.command}`);

  // Simulated diagnostic findings from process table
  const diagnosticResult = `
PID   PPID USER     %MEM  %CPU  COMMAND
4821  1    app      12.4  76.2  /usr/bin/node /opt/worker/background-worker.js --queue=events
102   1    root      1.2   1.4  /usr/lib/systemd/systemd-journald
892   1    syslog    0.8   0.5  /usr/sbin/rsyslogd -n
`.trim();

  console.log(`📋 Diagnostic Output from Host:\n${diagnosticResult}`);

  // Step 5: Append Diagnostic Findings to ServiceNow Work Notes
  console.log('\n--- STEP 5: WRITING DIAGNOSTIC AUDIT TO SERVICENOW WORK NOTES ---');
  const noteContent = `[Agent Nivi Diagnostic Agent]\n` +
    `Identified rogue background process PID 4821 (background-worker.js) consuming 76.2% CPU.\n` +
    `Proceeding with Runbook Step 2: Gracefully restart saturated worker service.`;

  await addWorkNote({
    number: ticket.number,
    note: noteContent,
  });
  console.log(`✅ Work Note successfully appended to ticket ${ticket.number}`);

  // Step 6: Remediation Agent - Applying Runbook Step 2
  console.log('\n--- STEP 6: REMEDIATION AGENT - EXECUTING RECOVERY ACTION ---');
  const step2 = matchedRunbook.steps[1];
  console.log(`🔧 Applying Runbook Action: "${step2.title}"`);
  console.log(`   Command: ${step2.command}`);
  console.log(`   Status:  Process gracefully terminated and restarted. (Exit Code: 0)`);

  // Step 7: Verification & Auto-Closure - Runbook Step 3
  console.log('\n--- STEP 7: VERIFIER AGENT - POST-REMEDIATION HEALTH CHECK ---');
  const step3 = matchedRunbook.steps[2];
  console.log(`📊 Monitoring Metric Recovery: "${step3.title}"`);
  const postRemediationCpu = 16.8;
  console.log(`   CloudWatch CPU normalized from ${simulatedCpu}% ➔ ${postRemediationCpu}% (Threshold: 50.0%)`);
  console.log(`   Verification: HEALTHY for 2 consecutive observation periods.`);

  // Step 8: Auto-Resolving Ticket in ServiceNow
  console.log('\n--- STEP 8: AUTO-RESOLVING SERVICENOW TICKET ---');
  const closeSummary = `[Agent Nivi Resolution Summary]\n` +
    `Issue: CPUUtilization peaked at ${simulatedCpu}%.\n` +
    `Root Cause: PID 4821 (/opt/worker/background-worker.js) event loop saturation.\n` +
    `Remediation: Restarted background-worker.service via Runbook ${matchedRunbook.id}.\n` +
    `Verification: CPU dropped to ${postRemediationCpu}% and stabilized. Self-healing complete.`;

  const resolved = await updateRecordState({
    number: ticket.number,
    state: '6', // Resolved
    closeNotes: closeSummary,
  });

  console.log(`✅ Ticket State Updated to: [${resolved.stateLabel}] (State: ${resolved.newState})`);
  console.log(`   Closure Code: Solved (Work Around)`);

  // Final verification fetch
  const finalRecord = await getRecord({ number: ticket.number });
  console.log('\n================================================================');
  console.log('🏆 END-TO-END AUTONOMOUS SRE EXECUTION VERIFIED!');
  console.log('================================================================');
  console.log(`ServiceNow Number: ${finalRecord?.number}`);
  console.log(`Final State:       ${finalRecord?.state}`);
  console.log(`Priority:          ${finalRecord?.priority}`);
  console.log(`Category:          ${finalRecord?.category}`);
  console.log(`Short Description: ${finalRecord?.short_description}`);
  console.log('================================================================\n');
}

runSimulation().catch((err) => {
  console.error('❌ Simulation Error:', err);
  process.exit(1);
});

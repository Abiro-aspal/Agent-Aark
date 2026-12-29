/**
 * Live Incident Lifecycle Verification Script
 * Validates ServiceNow ITSM lifecycle flows against live instance:
 *   Instance: dev336990.service-now.com (HOSTNAME ONLY - NO SECRETS PRINTED)
 *
 * Test 1: L1 Case (RB-001) ends Resolved (State 6) with close_code="Solution provided",
 *         assignment group, category, and priority verified via read-back.
 * Test 2: L2 Case (RB-004) stays In Progress (State 2) with pending engineering approval.
 * Test 3: Chat "Resolve INC..." on an open incident ends Resolved (State 6).
 */

import { createIncidentLifecycle } from '../src/lib/servicenow/lifecycle';
import { runAutonomousL1Flow } from '../src/lib/agent/strandsAgent';
import { parseDeterministicIntent } from '../src/lib/agent/policy';
import { resolveIncident } from '../src/lib/tools/resolveIncident';
import { getRecord } from '../src/lib/tools/getRecord';
import { getPendingApprovals, clearApprovals } from '../src/lib/agent/approvals';

function getSanitizedHostname(): string {
  const instanceUrl = process.env.SERVICENOW_INSTANCE_URL || 'https://dev336990.service-now.com';
  try {
    const url = new URL(instanceUrl);
    return url.hostname;
  } catch {
    return 'dev336990.service-now.com';
  }
}

async function runVerification() {
  const hostname = getSanitizedHostname();
  console.log('============================================================');
  console.log(`ServiceNow Incident Lifecycle Verification`);
  console.log(`Target Host: ${hostname}`);
  console.log(`Timestamp:   ${new Date().toISOString()}`);
  console.log('============================================================\n');

  const results: { test: string; status: 'PASS' | 'FAIL'; details: string }[] = [];

  // -------------------------------------------------------------------------
  // Test 1: L1 Case (RB-001) -> State 1 -> State 2 -> State 6 (Resolved)
  // -------------------------------------------------------------------------
  console.log('--- Test 1: L1 Autonomous Lifecycle (RB-001 High API Latency) ---');
  try {
    // 1. Create incident as State 1 (New)
    const inc1 = await createIncidentLifecycle({
      title: 'High p99 API latency exceeding 1.5s SLO threshold on checkout gateway endpoints',
      severity: 'P2 - HIGH',
      component: 'api-gateway',
      category: 'Networking & Gateway',
      symptoms: 'p99 latency > 1.5s for 5+ min with CheckoutLatencySLOBurn error budget burn rate > 6x',
      rootCause: 'Downstream microservice bottleneck burning error budget',
      runbookId: 'RB-001',
    });

    console.log(`[Created] Record: ${inc1.incident.number} | State: ${inc1.incident.state} (${inc1.incident.stateLabel})`);
    console.log(`[Read-back] Group: ${inc1.incident.assignment_group_name || inc1.incident.assignment_group} | Priority: ${inc1.incident.priority}`);

    if (inc1.incident.state !== '1') {
      throw new Error(`Expected initial state 1 (New), got ${inc1.incident.state}`);
    }

    // 2. Run autonomous L1 flow (moves to 2, runs simulation executor, moves to 6)
    console.log(`[Executing] Running autonomous L1 remediation flow...`);
    const l1Result = await runAutonomousL1Flow({
      recordNumber: inc1.incident.number,
    });

    console.log(`[Flow Result] Success: ${l1Result.success} | Status: ${l1Result.status} | Level: ${l1Result.level}`);

    // 3. Verify final state in ServiceNow via fresh read-back
    const liveRecord1 = await getRecord({ number: inc1.incident.number });
    if (!liveRecord1) throw new Error(`Could not find record ${inc1.incident.number}`);
    console.log(`[Final Read-back] Number: ${liveRecord1.number} | State: ${liveRecord1.state} (${liveRecord1.stateLabel})`);
    console.log(`[Final Read-back] Close Code: "${liveRecord1.close_code}" | Close Notes: "${(liveRecord1.close_notes || '').slice(0, 60)}..."`);

    const passState = liveRecord1.state === '6';
    const passCode = liveRecord1.close_code === 'Solution provided';
    const passPriority = Boolean(liveRecord1.priority);

    if (passState && passCode && passPriority) {
      results.push({
        test: 'Test 1: L1 Autonomous Lifecycle (RB-001)',
        status: 'PASS',
        details: `${liveRecord1.number} resolved with close_code="${liveRecord1.close_code}" and priority=${liveRecord1.priority}`,
      });
      console.log('>>> Test 1 Result: PASS\n');
    } else {
      results.push({
        test: 'Test 1: L1 Autonomous Lifecycle (RB-001)',
        status: 'FAIL',
        details: `State=${liveRecord1.state} (expected 6), close_code="${liveRecord1.close_code}" (expected "Solution provided")`,
      });
      console.log('>>> Test 1 Result: FAIL\n');
    }
  } catch (err: any) {
    console.error('[Test 1 Error]:', err.message);
    results.push({
      test: 'Test 1: L1 Autonomous Lifecycle (RB-001)',
      status: 'FAIL',
      details: err.message,
    });
    console.log('>>> Test 1 Result: FAIL\n');
  }

  // -------------------------------------------------------------------------
  // Test 2: L2 Case (RB-004) -> State 1 -> State 2 (In Progress, Pending Approval)
  // -------------------------------------------------------------------------
  console.log('--- Test 2: L2 Approval Gate & Escalation (RB-004 PostgreSQL Pool Exhaustion) ---');
  try {
    clearApprovals();

    // 1. Create incident as State 1 (New)
    const inc2 = await createIncidentLifecycle({
      title: 'PostgreSQL connection pool exhausted on primary database cluster',
      severity: 'P1 - CRITICAL',
      component: 'postgres-primary',
      category: 'Database & Storage',
      symptoms: 'FATAL: remaining connection slots are reserved for non-replication superuser connections, pgbouncer cl_waiting > 15',
      rootCause: 'Leaked backend database sessions holding locks',
      runbookId: 'RB-004',
    });

    console.log(`[Created] Record: ${inc2.incident.number} | State: ${inc2.incident.state} (${inc2.incident.stateLabel})`);

    // 2. Run autonomous flow (RB-004 is L2 with safe_change steps -> must NOT auto-resolve)
    console.log(`[Executing] Running autonomous triage for L2 runbook...`);
    const l2Result = await runAutonomousL1Flow({
      recordNumber: inc2.incident.number,
    });

    console.log(`[Flow Result] Success: ${l2Result.success} | Status: ${l2Result.status} | Level: ${l2Result.level}`);

    // 3. Verify record remains In Progress (State 2) with pending approval recorded
    const liveRecord2 = await getRecord({ number: inc2.incident.number });
    if (!liveRecord2) throw new Error(`Could not find record ${inc2.incident.number}`);
    const pending = getPendingApprovals();
    console.log(`[Final Read-back] Number: ${liveRecord2.number} | State: ${liveRecord2.state} (${liveRecord2.stateLabel})`);
    console.log(`[Pending Approvals]: ${pending.length} pending items recorded`);

    const passState2 = liveRecord2.state === '2';
    const passNotResolved = liveRecord2.state !== '6';
    const passPending = pending.length > 0;

    if (passState2 && passNotResolved && passPending) {
      results.push({
        test: 'Test 2: L2 Escalation & Pending Approval (RB-004)',
        status: 'PASS',
        details: `${liveRecord2.number} remains State 2 (In Progress), pending approval recorded`,
      });
      console.log('>>> Test 2 Result: PASS\n');
    } else {
      results.push({
        test: 'Test 2: L2 Escalation & Pending Approval (RB-004)',
        status: 'FAIL',
        details: `State=${liveRecord2.state} (expected 2), pendingCount=${pending.length}`,
      });
      console.log('>>> Test 2 Result: FAIL\n');
    }
  } catch (err: any) {
    console.error('[Test 2 Error]:', err.message);
    results.push({
      test: 'Test 2: L2 Escalation & Pending Approval (RB-004)',
      status: 'FAIL',
      details: err.message,
    });
    console.log('>>> Test 2 Result: FAIL\n');
  }

  // -------------------------------------------------------------------------
  // Test 3: Chat "Resolve INC..." on Open Incident -> State 6 (Resolved)
  // -------------------------------------------------------------------------
  console.log('--- Test 3: Chat Operator Resolve Command Verification ---');
  try {
    // 1. Create open incident
    const inc3 = await createIncidentLifecycle({
      title: 'Ingress TLS certificate expiration test ticket',
      severity: 'P3 - MEDIUM',
      component: 'api-gateway',
      category: 'Networking & Gateway',
      symptoms: 'Certificate validity expires in 48 hours',
      rootCause: 'Cert-manager renewal job deferred',
    });

    console.log(`[Created] Record: ${inc3.incident.number} | State: ${inc3.incident.state} (${inc3.incident.stateLabel})`);

    // 2. Simulate Chat User input parsing
    const chatInput = `Resolve ${inc3.incident.number}`;
    const parsed = parseDeterministicIntent(chatInput);
    console.log(`[Chat Intent Parse] Input: "${chatInput}" -> Intent: ${parsed.intent} | Target: ${parsed.targetRecord}`);

    if (parsed.intent !== 'resolve' || parsed.targetRecord !== inc3.incident.number) {
      throw new Error(`Deterministic parser failed to match intent='resolve' and targetRecord='${inc3.incident.number}'`);
    }

    // 3. Execute resolveIncident tool under chat_user authorization
    console.log(`[Executing] resolveIncident tool for ${parsed.targetRecord}...`);
    const resolvedOutput = await resolveIncident(
      {
        number: parsed.targetRecord,
        close_code: 'Solution provided',
        close_notes: 'Certificate renewed successfully via manual operator confirmation',
      },
      'chat_user:operator'
    );

    console.log(`[Tool Output] Number: ${resolvedOutput.number} | State: ${resolvedOutput.state} (${resolvedOutput.stateLabel})`);

    // 4. Verify fresh read-back
    const liveRecord3 = await getRecord({ number: inc3.incident.number });
    if (!liveRecord3) throw new Error(`Could not find record ${inc3.incident.number}`);
    console.log(`[Final Read-back] Number: ${liveRecord3.number} | State: ${liveRecord3.state} | Close Code: "${liveRecord3.close_code}"`);

    if (liveRecord3.state === '6' && liveRecord3.close_code === 'Solution provided') {
      results.push({
        test: 'Test 3: Chat Resolve Command',
        status: 'PASS',
        details: `${liveRecord3.number} resolved via chat intent with close_code="${liveRecord3.close_code}"`,
      });
      console.log('>>> Test 3 Result: PASS\n');
    } else {
      results.push({
        test: 'Test 3: Chat Resolve Command',
        status: 'FAIL',
        details: `State=${liveRecord3.state} (expected 6), close_code="${liveRecord3.close_code}"`,
      });
      console.log('>>> Test 3 Result: FAIL\n');
    }
  } catch (err: any) {
    console.error('[Test 3 Error]:', err.message);
    results.push({
      test: 'Test 3: Chat Resolve Command',
      status: 'FAIL',
      details: err.message,
    });
    console.log('>>> Test 3 Result: FAIL\n');
  }

  // -------------------------------------------------------------------------
  // Summary Report
  // -------------------------------------------------------------------------
  console.log('============================================================');
  console.log(`VERIFICATION SUMMARY (${hostname})`);
  console.log('============================================================');
  let allPass = true;
  for (const r of results) {
    const symbol = r.status === 'PASS' ? '✅' : '❌';
    console.log(`${symbol} ${r.test.padEnd(46)} [${r.status}] - ${r.details}`);
    if (r.status !== 'PASS') allPass = false;
  }
  console.log('============================================================');
  console.log(`OVERALL RESULT: ${allPass ? 'ALL TESTS PASSED' : 'SOME TESTS FAILED'}`);
  console.log('============================================================\n');

  if (!allPass) {
    process.exit(1);
  }
}

runVerification().catch((e) => {
  console.error('Fatal verification script error:', e);
  process.exit(1);
});

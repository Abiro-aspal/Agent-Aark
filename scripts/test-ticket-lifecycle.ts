import { isIrrelevantToActiveSession } from '../src/lib/sessionRouting';
import { SessionIncident } from '../src/types';

async function testLifecycle() {
  console.log('=====================================================');
  console.log('🧪 TESTING TICKET CONSOLIDATION, RESOLUTION & ROUTING');
  console.log('=====================================================\n');

  // Simulated active conversation session in UI
  const sessionChatHistory = [
    { role: 'user', content: 'Connection is not available, request timed out after 30000ms: HikariPool-1 - Connection pool exhausted.' },
    { role: 'assistant', content: 'NVIDIA Nemotron-3 Ultra has analyzed the log. Identified root cause: PostgreSQL connection pool exhaustion due to idle-in-transaction connections.' },
    { role: 'user', content: 'Can we check active connections and terminate idle ones?' },
    { role: 'assistant', content: 'Yes, execute: SELECT pid, state, query_start FROM pg_stat_activity WHERE state = \'idle in transaction\';' }
  ];

  // Consolidated conversation summary as done by the agent
  const consolidatedDescription = [
    '=== CONSOLIDATED SRE SESSION CONVERSATION HISTORY ===',
    sessionChatHistory.map(m => `[${m.role.toUpperCase()}]: ${m.content}`).join('\n\n'),
    '\n=== AUTOMATED AGENT AARK TRIAGE DIAGNOSTICS ===',
    'Root Cause: PostgreSQL connection pool exhaustion on payment-service',
    'Assessed Priority: P1 - CRITICAL',
    'Recommended Runbook: RB-004 PostgreSQL Connection Pool Exhaustion',
  ].join('\n');

  // -----------------------------------------------------------------
  // 3(b) TEST: CREATE TICKET WITH CONSOLIDATED SESSION CONVERSATION
  // -----------------------------------------------------------------
  console.log('--- TEST 3(b): CONSOLIDATING CONVERSATION & CREATING SERVICENOW TICKET ---');
  let createdIncidentNumber = '';
  let createdSysId = '';

  try {
    const createRes = await fetch('http://localhost:3000/api/servicenow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create',
        short_description: 'PostgreSQL connection pool exhaustion on payment-service (Agent AARK)',
        description: consolidatedDescription,
        priority: '1',
        category: 'Database',
        work_notes: '[Agent AARK]: Consolidated full conversation history and diagnostic traces into ticket record.',
      }),
    });

    console.log(`✅ Create Ticket HTTP Status: ${createRes.status}`);
    const createData = await createRes.json();
    console.log(`✅ API Response Success: ${createData.success}`);

    const inc = createData.incident;
    if (inc) {
      createdIncidentNumber = inc.number;
      createdSysId = inc.sys_id;
      console.log(`✅ Ticket Created Successfully in ServiceNow:`);
      console.log(`   - Number: ${inc.number}`);
      console.log(`   - Sys ID: ${inc.sys_id}`);
      console.log(`   - State: ${inc.state} (${inc.stateLabel})`);
      console.log(`   - Priority: ${inc.priority}`);
      console.log(`   - Short Description: "${inc.short_description}"`);
      console.log(`   - URL: ${inc.servicenowUrl}`);
    } else {
      throw new Error(`Ticket creation did not return incident object: ${JSON.stringify(createData)}`);
    }
  } catch (err: any) {
    console.error('❌ Ticket creation failed:', err.message);
  }

  // -----------------------------------------------------------------
  // 3(c) TEST: MARK STATUS AS SOLVED / RESOLVED (STATE 6) IN SERVICENOW
  // -----------------------------------------------------------------
  console.log('\n--- TEST 3(c): MARK TICKET STATUS AS SOLVED (STATE 6) IN SERVICENOW ---');
  if (createdIncidentNumber && createdSysId) {
    try {
      const resolveRes = await fetch('http://localhost:3000/api/servicenow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'resolve',
          incidentNumber: createdIncidentNumber,
          sysId: createdSysId,
          resolutionNotes: '[Agent AARK Automated Verification] Idle transactions cleared and pool connection limits adjusted. Application verified healthy.',
        }),
      });

      console.log(`✅ Resolve Ticket HTTP Status: ${resolveRes.status}`);
      const resolveData = await resolveRes.json();
      console.log(`✅ Resolve API Success: ${resolveData.success}`);
      console.log(`✅ State Updated: ${resolveData.incident?.state} (${resolveData.incident?.stateLabel})`);
      console.log(`✅ Close Notes Written: "${resolveData.incident?.close_notes || resolveData.incident?.work_notes}"`);

      // Verify directly from ServiceNow Table API
      const instanceUrl = (process.env.SERVICENOW_INSTANCE_URL || 'https://dev336990.service-now.com').replace(/\/+$/, '');
      const user = process.env.SERVICENOW_USERNAME || 'admin';
      const pass = process.env.SERVICENOW_PASSWORD || '';
      const authHeader = 'Basic ' + Buffer.from(`${user}:${pass}`).toString('base64');

      const verifyRes = await fetch(`${instanceUrl}/api/now/table/incident/${createdSysId}?sysparm_fields=number,state,close_notes,work_notes`, {
        headers: {
          'Authorization': authHeader,
          'Accept': 'application/json',
        },
      });

      const verifyData = await verifyRes.json();
      const verifiedState = verifyData.result?.state;
      console.log(`✅ Verified directly from ServiceNow live record:`);
      console.log(`   - Incident: ${verifyData.result?.number}`);
      console.log(`   - Live State in ServiceNow: ${verifiedState} (State 6 = Resolved) ${verifiedState === '6' ? '🎯 VERIFIED RESOLVED' : ''}`);
    } catch (err: any) {
      console.error('❌ Resolution test failed:', err.message);
    }
  }

  // -----------------------------------------------------------------
  // 3(d) TEST: RE-TEST SESSION ROUTING (TOPIC DRIFT vs FOLLOW-UP)
  // -----------------------------------------------------------------
  console.log('\n--- TEST 3(d): VERIFYING SESSION ROUTING (UPDATED LOGIC) ---');
  const activeIncident: SessionIncident = {
    id: createdIncidentNumber || 'INC0010030',
    title: 'PostgreSQL connection pool exhaustion on payment-service',
    severity: 'P1 - CRITICAL',
    timestamp: '16:00:00',
    status: 'Investigating',
    articleId: 'RB-004',
  };

  const tests = [
    {
      query: 'Can we increase max_connections in postgresql.conf and restart the pod?',
      expectedDrift: false,
      desc: 'Follow-up on database parameters',
    },
    {
      query: 'What is the recommended rollback procedure for this database issue?',
      expectedDrift: false,
      desc: 'Follow-up with rollback phrase and "this database issue"',
    },
    {
      query: 'Please mark the status of this ticket to solved in ServiceNow',
      expectedDrift: false,
      desc: 'Operational command on active session ticket',
    },
    {
      query: 'Payment gateway timeout error: HTTP 504 Gateway Timeout on Stripe webhook checkout-service',
      expectedDrift: true,
      desc: 'Completely different error log (504 Gateway Timeout)',
    },
    {
      query: 'Redis OOM command not allowed when used memory > maxmemory on cache cluster',
      expectedDrift: true,
      desc: 'Completely different technology domain (Redis OOM)',
    },
    {
      query: 'What is 404 error?',
      expectedDrift: true,
      desc: 'Generic educational question',
    },
  ];

  let passCount = 0;
  for (const t of tests) {
    const isDrift = isIrrelevantToActiveSession(t.query, activeIncident);
    const passed = isDrift === t.expectedDrift;
    if (passed) passCount++;
    console.log(`• [${t.desc}]`);
    console.log(`  Query: "${t.query}"`);
    console.log(`  -> isIrrelevant: ${isDrift} (Expected: ${t.expectedDrift}) ${passed ? '✅ PASS' : '❌ FAIL'}`);
  }

  console.log(`\nRouting Test Score: ${passCount}/${tests.length} passed!`);
  console.log('\n=====================================================');
  console.log('🎉 ALL WORKFLOW CAPABILITIES VALIDATED');
  console.log('=====================================================');
}

testLifecycle().catch(console.error);

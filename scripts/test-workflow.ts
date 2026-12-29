import { hybridSearch } from '../src/lib/vectorStore';
import { isIrrelevantToActiveSession } from '../src/lib/sessionRouting';
import { SessionIncident } from '../src/types';

async function main() {
  console.log('=====================================================');
  console.log('🤖 AGENT AARK COMPREHENSIVE WORKFLOW & CONNECTIVITY TEST');
  console.log('=====================================================\n');

  // 1. SUPABASE CONNECTION & CHUNK RETRIEVAL
  console.log('--- TEST 1: SUPABASE PGVECTOR & CHUNK RETRIEVAL ---');
  try {
    const testQuery = 'PostgreSQL connection pool exhausted HikariPool';
    const result = await hybridSearch({ queryText: testQuery, topK: 5 });
    console.log(`✅ Supabase Query: "${testQuery}"`);
    console.log(`✅ Storage Engine: ${result.storageEngineUsed}`);
    console.log(`✅ Embedding Status: ${result.embeddingStatus}`);
    console.log(`✅ Chunks Retrieved: ${result.chunks.length}`);
    result.chunks.forEach((c, idx) => {
      console.log(`   [Chunk #${idx + 1}] Doc: ${c.documentTitle} | Section: ${c.sectionTitle} | Score: ${(c.score * 100).toFixed(1)}% | RawSim: ${(c.rawVectorSim || 0).toFixed(4)}`);
    });
  } catch (err: any) {
    console.error('❌ Supabase retrieval test failed:', err.message);
  }

  // 2. SERVICENOW CONNECTION
  console.log('\n--- TEST 2: SERVICENOW CONNECTION & AUTHENTICATION ---');
  const instanceUrl = (process.env.SERVICENOW_INSTANCE_URL || 'https://dev336990.service-now.com').replace(/\/+$/, '');
  const user = process.env.SERVICENOW_USERNAME || 'admin';
  const pass = process.env.SERVICENOW_PASSWORD || '';
  try {
    const authHeader = 'Basic ' + Buffer.from(`${user}:${pass}`).toString('base64');
    const res = await fetch(`${instanceUrl}/api/now/table/incident?sysparm_limit=2&sysparm_fields=sys_id,number,short_description,state,priority`, {
      headers: {
        'Authorization': authHeader,
        'Accept': 'application/json',
      },
    });
    console.log(`✅ ServiceNow HTTP Status: ${res.status} ${res.statusText}`);
    const snData = await res.json();
    const records = snData.result || [];
    console.log(`✅ ServiceNow Connected. Retrieved ${records.length} sample incident(s):`);
    records.forEach((r: any) => {
      console.log(`   - [${r.number}] (sys_id: ${r.sys_id}) State: ${r.state} | Prio: ${r.priority} | "${r.short_description}"`);
    });
  } catch (err: any) {
    console.error('❌ ServiceNow connection test failed:', err.message);
  }

  // 3a. L1 ENGINEER / LOG TRIAGE VIA API (/api/triage)
  console.log('\n--- TEST 3(a): L1 ENGINEER / LOG TRIAGE PIPELINE ---');
  try {
    const triageLog = 'Connection is not available, request timed out after 30000ms: HikariPool-1 - Connection pool exhausted. Too many active PostgreSQL connections.';
    console.log(`Querying /api/triage with log snippet...`);
    const triageRes = await fetch('http://localhost:3000/api/triage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        input: triageLog,
        stream: false,
      }),
    });
    console.log(`✅ /api/triage HTTP Status: ${triageRes.status}`);
    const triageJson = await triageRes.json();
    console.log(`✅ AI Powered: ${triageJson.isAiPowered}`);
    console.log(`✅ Model Used: ${triageJson.triageResult?.modelUsed || triageJson.modelUsed}`);
    console.log(`✅ Matched Title: ${triageJson.triageResult?.matchedArticle?.title}`);
    console.log(`✅ Severity Assessed: ${triageJson.triageResult?.severity}`);
    console.log(`✅ Root Cause: ${triageJson.triageResult?.matchedArticle?.rootCause?.slice(0, 100)}...`);
    console.log(`✅ Retrieved Citations: ${triageJson.triageResult?.retrievedSources?.length || 0}`);
    if (triageJson.triageResult?.retrievedSources) {
      triageJson.triageResult.retrievedSources.forEach((s: any, idx: number) => {
        console.log(`   [Citation #${idx + 1}] ${s.title || s.sopId} (Similarity: ${((s.similarity || 0) * 100).toFixed(1)}%)`);
      });
    }
    console.log(`✅ Remediation Steps Generated: ${triageJson.triageResult?.matchedArticle?.steps?.length || 0}`);
  } catch (err: any) {
    console.error('❌ 3(a) Log triage failed:', err.message);
  }

  // 3d. SESSION ROUTING: UNRELATED TOPIC vs FOLLOW-UP
  console.log('\n--- TEST 3(d): SESSION ROUTING (TOPIC DRIFT vs FOLLOW-UP) ---');
  const activeIncident: SessionIncident = {
    id: 'INC0010026',
    title: 'PostgreSQL Connection Pool Exhaustion on payment-service',
    severity: 'P1 - CRITICAL',
    timestamp: '16:00:00',
    status: 'Investigating',
    articleId: 'RB-004',
  };

  const followUp1 = 'Can we increase max_connections in postgresql.conf and restart the pod?';
  const followUp2 = 'What is the recommended rollback procedure for this database issue?';
  const unrelatedLog1 = 'Payment gateway timeout error: HTTP 504 Gateway Timeout on Stripe webhook checkout-service';
  const unrelatedLog2 = 'Redis OOM command not allowed when used memory > maxmemory on cache cluster';

  console.log(`Active Session Incident: [${activeIncident.id}] ${activeIncident.title}`);
  
  const isDriftF1 = isIrrelevantToActiveSession(followUp1, activeIncident);
  console.log(`• Follow-up 1: "${followUp1}"`);
  console.log(`  -> isIrrelevant: ${isDriftF1} (Expected: false -> STAYS IN SESSION) ${!isDriftF1 ? '✅ PASS' : '❌ FAIL'}`);

  const isDriftF2 = isIrrelevantToActiveSession(followUp2, activeIncident);
  console.log(`• Follow-up 2: "${followUp2}"`);
  console.log(`  -> isIrrelevant: ${isDriftF2} (Expected: false -> STAYS IN SESSION) ${!isDriftF2 ? '✅ PASS' : '❌ FAIL'}`);

  const isDriftU1 = isIrrelevantToActiveSession(unrelatedLog1, activeIncident);
  console.log(`• Unrelated Query 1: "${unrelatedLog1}"`);
  console.log(`  -> isIrrelevant: ${isDriftU1} (Expected: true -> AUTOMATICALLY SPAWNS NEW SESSION) ${isDriftU1 ? '✅ PASS' : '❌ FAIL'}`);

  const isDriftU2 = isIrrelevantToActiveSession(unrelatedLog2, activeIncident);
  console.log(`• Unrelated Query 2: "${unrelatedLog2}"`);
  console.log(`  -> isIrrelevant: ${isDriftU2} (Expected: true -> AUTOMATICALLY SPAWNS NEW SESSION) ${isDriftU2 ? '✅ PASS' : '❌ FAIL'}`);

  console.log('\n=====================================================');
  console.log('🎉 TESTS FINISHED');
  console.log('=====================================================');
}

main().catch(console.error);

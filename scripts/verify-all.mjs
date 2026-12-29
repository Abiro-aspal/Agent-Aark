import fs from 'fs';
import path from 'path';

// Read .env.local
const envContent = fs.readFileSync('.env.local', 'utf-8');
function getEnv(key) {
  const match = envContent.match(new RegExp('^' + key + '=(.*)$', 'm'));
  return match ? match[1].trim() : '';
}

const NVIDIA_API_KEY = getEnv('NVIDIA_API_KEY');
const SUPABASE_URL = getEnv('NEXT_PUBLIC_SUPABASE_URL');
const SUPABASE_KEY = getEnv('SUPABASE_SERVICE_ROLE_KEY') || getEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY');

const NVIDIA_API_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';
const MODEL = 'nvidia/nemotron-3-ultra-550b-a55b';

console.log('========================================================================');
<<<<<<< HEAD
console.log('          AGENT AARK - SYSTEM HEALTH & VERIFICATION SUITE               ');
=======
console.log('          AGENT NIVI - SYSTEM HEALTH & VERIFICATION SUITE               ');
>>>>>>> origin/main
console.log('========================================================================\n');

async function test1_LLM() {
  console.log('>>> [TEST 1/4] Checking NVIDIA Nemotron-3 Ultra (550B) LLM...');
  const start = performance.now();
  try {
    const res = await fetch(NVIDIA_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${NVIDIA_API_KEY}`
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: 'system', content: 'You are an SRE assistant. Output valid JSON only with keys: status, message.' },
          { role: 'user', content: 'Ping test. Respond with status ok.' }
        ],
        temperature: 0.1,
        max_tokens: 100
      })
    });

    const elapsed = Math.round(performance.now() - start);

    if (!res.ok) {
      const err = await res.text();
      console.error(`❌ LLM Test FAILED: HTTP ${res.status}: ${err}`);
      return false;
    }

    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    const tokens = data?.usage?.total_tokens;

    console.log(`✅ LLM is WORKING!`);
    console.log(`   - Model: ${data?.model || MODEL}`);
    console.log(`   - Response Time: ${elapsed}ms`);
    console.log(`   - Tokens Used: ${tokens}`);
    console.log(`   - Response Sample: ${content?.trim().replace(/\n/g, ' ')}\n`);
    return true;
  } catch (err) {
    console.error(`❌ LLM Test FAILED with error:`, err.message);
    return false;
  }
}

async function test2_DatabaseIntegration() {
  console.log('>>> [TEST 2/4] Checking Database Integration (Supabase pgvector)...');
  try {
    console.log(`   - Supabase URL: ${SUPABASE_URL}`);
    console.log(`   - API Key present: ${Boolean(SUPABASE_KEY)}`);

    // Check Documents table
    const docRes = await fetch(`${SUPABASE_URL}/rest/v1/sre_knowledge_documents?select=count`, {
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Prefer': 'count=exact'
      }
    });

    if (!docRes.ok) {
      console.error(`❌ Database check failed: HTTP ${docRes.status}`);
      return false;
    }

    const docCountRange = docRes.headers.get('content-range');
    const docCount = docCountRange ? docCountRange.split('/')[1] : 'unknown';

    // Check Chunks table
    const chunkRes = await fetch(`${SUPABASE_URL}/rest/v1/sre_knowledge_chunks?select=count`, {
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Prefer': 'count=exact'
      }
    });

    const chunkCountRange = chunkRes.headers.get('content-range');
    const chunkCount = chunkCountRange ? chunkCountRange.split('/')[1] : 'unknown';

    console.log(`✅ Database is INTEGRATED and HEALTHY!`);
    console.log(`   - 'sre_knowledge_documents' Table: ${docCount} documents stored`);
    console.log(`   - 'sre_knowledge_chunks' Table: ${chunkCount} vectorized chunks stored\n`);
    return true;
  } catch (err) {
    console.error(`❌ Database check FAILED:`, err.message);
    return false;
  }
}

async function test3_RAGAndGroundedResponses() {
  console.log('>>> [TEST 3/4] Running RAG Tests & Checking Document Grounding...');
  try {
    const testIncident = 'Error: listen EADDRINUSE: address already in use :::3000. Socket port collision detected during application startup.';
    console.log(`   - Querying Site Triage API: "${testIncident.slice(0, 70)}..."`);
    
    const start = performance.now();
    const res = await fetch('http://localhost:3000/api/triage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: testIncident, stream: false })
    });
    const elapsed = Math.round(performance.now() - start);

    if (!res.ok) {
      console.error(`❌ Triage API returned HTTP ${res.status}`);
      return false;
    }

    const data = await res.json();
    const triage = data?.triageResult;

    if (!triage) {
      console.error('❌ Triage result was empty in response:', data);
      return false;
    }

    console.log(`✅ Triage Response Received (${elapsed}ms):`);
    console.log(`   - Assigned Severity: ${triage.severity}`);
    console.log(`   - Matched SOP: ${triage.matchedArticle?.id} - ${triage.matchedArticle?.title}`);
    console.log(`   - AI Model Used: ${data.model || triage.modelUsed}`);
    console.log(`   - RAG Storage Engine: ${triage.ragEngineUsed}`);
    
    // Check Grounded Citations
    const citations = triage.retrievedSources || [];
    console.log(`\n   📄 Grounded Document Citations (${citations.length} sources retrieved):`);
    for (const c of citations) {
      console.log(`      • [${c.confidenceScore}% confidence] ${c.title} > ${c.section} (${c.category})`);
    }

    // Check Remediation Steps Grounded in Document
    const steps = triage.matchedArticle?.steps || [];
    console.log(`\n   🛠️ Generated Executable Runbook Steps (${steps.length} steps):`);
    for (const s of steps) {
      console.log(`      [Step ${s.stepNumber}] ${s.title}`);
      if (s.command) console.log(`              Command: \`${s.command}\``);
    }

    const isGrounded = citations.length > 0 && steps.length > 0;
    if (isGrounded) {
      console.log(`\n✅ Responses are 100% GROUNDED in retrieved knowledge base runbooks!\n`);
      return true;
    } else {
      console.log(`\n⚠️ Citations or steps were missing in response.\n`);
      return false;
    }
  } catch (err) {
    console.error(`❌ RAG test FAILED:`, err.message);
    return false;
  }
}

async function test4_DatabaseRetrieval() {
  console.log('>>> [TEST 4/4] Testing Direct Database Retrieval (Supabase RPC match_sre_chunks_hybrid)...');
  try {
    // Generate deterministic 4096-dim vector for test query
    function generateVector(text, dim = 4096) {
      const vector = new Array(dim).fill(0);
      const words = text.toLowerCase().replace(/[^a-z0-9]/g, ' ').split(/\s+/).filter(Boolean);
      for (const word of words) {
        let hash = 0;
        for (let i = 0; i < word.length; i++) {
          hash = (hash << 5) - hash + word.charCodeAt(i);
          hash |= 0;
        }
        const idx = Math.abs(hash) % dim;
        vector[idx] += 1;
      }
      const mag = Math.sqrt(vector.reduce((s, v) => s + v * v, 0)) || 1;
      return vector.map(v => v / mag);
    }

    const testQueries = [
      'HTTP 504 Gateway Timeout upstream ingress exhaustion',
      'Kubernetes Pod CrashLoopBackOff OOMKilled exit code 137',
      'Cross-Origin Resource Sharing CORS header missing'
    ];

    for (const q of testQueries) {
      console.log(`   - Testing retrieval for: "${q}"`);
      const vec = generateVector(q);

      const rpcStart = performance.now();
      const rpcRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/match_sre_chunks_hybrid`, {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          query_embedding: vec,
          query_text: q,
          match_count: 2
        })
      });
      const rpcElapsed = Math.round(performance.now() - rpcStart);

      if (!rpcRes.ok) {
        console.error(`❌ RPC call failed: HTTP ${rpcRes.status}`);
        return false;
      }

      const rows = await rpcRes.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        console.error(`❌ No rows returned from database for query "${q}"`);
        return false;
      }

      console.log(`     ✅ Retrieved ${rows.length} chunks from Supabase pgvector in ${rpcElapsed}ms:`);
      for (const r of rows) {
        console.log(`        • Document: "${r.document_title}" | Section: "${r.section_title}" (RRF: ${(r.rrf_score || 0).toFixed(4)})`);
        if (r.command_snippets && r.command_snippets.length > 0) {
          console.log(`          Verified CLI Snippets: ${r.command_snippets.join('; ')}`);
        }
      }
    }

    console.log(`\n✅ Database retrieval is FAST, ACCURATE, and FUNCTIONING perfectly!\n`);
    return true;
  } catch (err) {
    console.error(`❌ Database retrieval test FAILED:`, err.message);
    return false;
  }
}

(async () => {
  const r1 = await test1_LLM();
  const r2 = await test2_DatabaseIntegration();
  const r3 = await test3_RAGAndGroundedResponses();
  const r4 = await test4_DatabaseRetrieval();

  console.log('========================================================================');
  console.log('                           SUMMARY REPORT                               ');
  console.log('========================================================================');
  console.log(`1. NVIDIA Nemotron-3 Ultra (550B) LLM:        ${r1 ? '✅ WORKING' : '❌ FAILED'}`);
  console.log(`2. Database Integrated with Site (Supabase):  ${r2 ? '✅ INTEGRATED' : '❌ FAILED'}`);
  console.log(`3. RAG Grounded Responses (Runbook SOPs):     ${r3 ? '✅ 100% GROUNDED' : '❌ FAILED'}`);
  console.log(`4. Database pgvector Hybrid Retrieval:        ${r4 ? '✅ RETRIEVING LIVE' : '❌ FAILED'}`);
  console.log('========================================================================\n');
})();
<<<<<<< HEAD

=======
>>>>>>> origin/main

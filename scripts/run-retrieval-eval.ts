import fs from 'fs';
import path from 'path';
import { getQueryEmbedding, NV_EMBED_MODEL } from '../src/lib/embeddings';

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const url = rawUrl ? rawUrl.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '') : '';
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_KEY;

interface EvalCase {
  id: string;
  type: 'clear' | 'out_of_scope' | 'ambiguous' | 'noisy';
  query: string;
  expectedDocId: string | null;
}

interface EvalResult {
  id: string;
  type: 'clear' | 'out_of_scope' | 'ambiguous' | 'noisy';
  query: string;
  expectedDocId: string | null;
  topDocId: string | null;
  topDocTitle: string | null;
  topSectionTitle: string | null;
  vectorSimilarity: number;
  ftsRank: number;
  rrfScore: number;
  confidenceScore: number;
  isCorrect: boolean;
}

async function runEval() {
  if (!url || !key) {
    console.error('Supabase not configured');
    process.exit(1);
  }

  const casesPath = path.join(process.cwd(), 'tests', 'eval', 'retrieval-cases.json');
  const cases: EvalCase[] = JSON.parse(fs.readFileSync(casesPath, 'utf-8'));

  console.log('========================================================================');
  console.log(`RETRIEVAL EVALUATION: ${cases.length} Test Cases`);
  console.log('Embedding Model: ', NV_EMBED_MODEL);
  console.log('Cutoff Policy:   RETRIEVAL_MIN_SIM = 0.45, AUTORESOLVE_MIN_SIM = 0.55');
  console.log('Timestamp:       ', new Date().toISOString());
  console.log('========================================================================\n');

  const results: EvalResult[] = [];

  for (let i = 0; i < cases.length; i++) {
    const c = cases[i];
    process.stdout.write(`Evaluating [${i + 1}/${cases.length}] ${c.id} (${c.type})... `);

    // 1. Generate query embedding
    const queryEmbedding = await getQueryEmbedding(c.query);
    if (!queryEmbedding) {
      console.log('FAILED (Embedding returned null)');
      continue;
    }

    // 2. Call Supabase RPC
    const cleanFts = c.query.replace(/["'{}[\]()<>`]/g, ' ').replace(/\s+/g, ' ').trim();
    const rpcRes = await fetch(`${url}/rest/v1/rpc/match_sre_chunks_hybrid_v2`, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query_embedding: queryEmbedding,
        query_text: cleanFts,
        match_count: 3,
      }),
    });

    if (!rpcRes.ok) {
      console.log(`RPC ERROR ${rpcRes.status}`);
      continue;
    }

    const rows = await rpcRes.json();
    const top = rows[0];

    const rawSim = top ? Number(top.vector_similarity) : 0;
    const fts = top ? Number(top.fts_rank) : 0;
    const rrf = top ? Number(top.rrf_score) : 0;
    const topDocId = top ? top.document_id : null;
    const topTitle = top ? top.document_title : null;
    const topSection = top ? top.section_title : null;

    // Calculate display confidence score
    const confidence = top ? Math.min(99, Math.max(68, Math.round(50 + rawSim * 50))) : 0;

    let isCorrect = false;
    if (c.expectedDocId !== null) {
      // Clear runbook match: must match expected doc AND meet RETRIEVAL_MIN_SIM (0.45)
      isCorrect = topDocId === c.expectedDocId && rawSim >= 0.45;
    } else {
      // Negative / unindexed / out-of-scope / ambiguous: must remain below 0.45 cutoff
      isCorrect = rawSim < 0.45;
    }

    results.push({
      id: c.id,
      type: c.type,
      query: c.query,
      expectedDocId: c.expectedDocId,
      topDocId,
      topDocTitle: topTitle,
      topSectionTitle: topSection,
      vectorSimilarity: rawSim,
      ftsRank: fts,
      rrfScore: rrf,
      confidenceScore: confidence,
      isCorrect,
    });

    console.log(`Top: ${topDocId || 'NONE'} | Sim: ${rawSim.toFixed(4)} | Conf: ${confidence}% | ${isCorrect ? '✅' : '❌'}`);
  }

  // --- Aggregate Metrics ---
  const clearCases = results.filter((r) => r.type === 'clear');
  const oosCases = results.filter((r) => r.type === 'out_of_scope');
  const ambCases = results.filter((r) => r.type === 'ambiguous');
  const noisyCases = results.filter((r) => r.type === 'noisy');

  const top1Matches = clearCases.filter((r) => r.isCorrect).length;
  const top1Accuracy = (top1Matches / clearCases.length) * 100;

  const oosRejected = oosCases.filter((r) => r.vectorSimilarity < 0.45).length;
  const oosPrecision = (oosRejected / oosCases.length) * 100;

  const ambRejected = ambCases.filter((r) => r.vectorSimilarity < 0.45).length;
  const ambPrecision = (ambRejected / ambCases.length) * 100;

  const noisyCorrect = noisyCases.filter((r) => r.isCorrect).length;

  // False matches above 0.45 (negative cases that exceeded 0.45 or wrong doc >= 0.45)
  const falseMatches = results.filter(
    (r) => (r.expectedDocId === null && r.vectorSimilarity >= 0.45) ||
           (r.expectedDocId !== null && r.topDocId !== r.expectedDocId && r.vectorSimilarity >= 0.45)
  );

  // False unindexed below 0.45 (positive cases that failed to meet 0.45)
  const falseUnindexed = results.filter(
    (r) => r.expectedDocId !== null && r.vectorSimilarity < 0.45
  );

  const misclassified = results.filter((r) => !r.isCorrect);

  console.log('\n========================================================================');
  console.log('RETRIEVAL EVALUATION SUMMARY (60 CASES)');
  console.log('========================================================================');
  console.log(`Clear Matches Top-1 Accuracy:     ${top1Matches}/${clearCases.length} (${top1Accuracy.toFixed(1)}%)`);
  console.log(`Out-of-Scope Correct Rejection:   ${oosRejected}/${oosCases.length} (${oosPrecision.toFixed(1)}%)`);
  console.log(`Ambiguous Correct Rejection:       ${ambRejected}/${ambCases.length} (${ambPrecision.toFixed(1)}%)`);
  console.log(`Noisy Logs Correct Classification: ${noisyCorrect}/${noisyCases.length} (${((noisyCorrect/noisyCases.length)*100).toFixed(1)}%)`);
  console.log(`Total Correct:                    ${results.filter((r) => r.isCorrect).length}/${results.length} (${((results.filter((r) => r.isCorrect).length/results.length)*100).toFixed(1)}%)`);
  console.log(`False Matches (>= 0.45):          ${falseMatches.length}`);
  console.log(`False Unindexed (< 0.45):         ${falseUnindexed.length}`);
  console.log(`Total Misclassified Cases:        ${misclassified.length}`);

  // Score distributions
  const calcStats = (nums: number[]) => {
    if (nums.length === 0) return { min: 0, max: 0, mean: 0 };
    const sorted = [...nums].sort((a, b) => a - b);
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    const mean = sorted.reduce((sum, n) => sum + n, 0) / sorted.length;
    return { min, max, mean };
  };

  const clearSims = clearCases.map((r) => r.vectorSimilarity);
  const oosSims = oosCases.map((r) => r.vectorSimilarity);
  const ambSims = ambCases.map((r) => r.vectorSimilarity);
  const noisySims = noisyCases.map((r) => r.vectorSimilarity);

  const clearStats = calcStats(clearSims);
  const oosStats = calcStats(oosSims);
  const ambStats = calcStats(ambSims);
  const noisyStats = calcStats(noisySims);

  console.log('\n--- Cosine Vector Similarity Distributions ---');
  console.log(`Clear Matches (N=${clearCases.length}):`);
  console.log(`  Min:  ${clearStats.min.toFixed(4)} | Mean: ${clearStats.mean.toFixed(4)} | Max: ${clearStats.max.toFixed(4)}`);
  console.log(`Out-of-Scope (N=${oosCases.length}):`);
  console.log(`  Min:  ${oosStats.min.toFixed(4)} | Mean: ${oosStats.mean.toFixed(4)} | Max: ${oosStats.max.toFixed(4)}`);
  console.log(`Ambiguous (N=${ambCases.length}):`);
  console.log(`  Min:  ${ambStats.min.toFixed(4)} | Mean: ${ambStats.mean.toFixed(4)} | Max: ${ambStats.max.toFixed(4)}`);
  console.log(`Noisy Logs (N=${noisyCases.length}):`);
  console.log(`  Min:  ${noisyStats.min.toFixed(4)} | Mean: ${noisyStats.mean.toFixed(4)} | Max: ${noisyStats.max.toFixed(4)}`);

  console.log('\n========================================================================');
  console.log('DETAILED BREAKDOWN BY CASE');
  console.log('========================================================================');
  for (const r of results) {
    console.log(`[${r.id}] (${r.type.toUpperCase()})`);
    console.log(`  Query:       "${r.query.slice(0, 100)}${r.query.length > 100 ? '...' : ''}"`);
    console.log(`  Expected:    ${r.expectedDocId || 'NONE (Unindexed)'}`);
    console.log(`  Retrieved:   ${r.topDocId || 'NONE'} (${r.topSectionTitle || 'N/A'})`);
    console.log(`  Similarity:  ${r.vectorSimilarity.toFixed(4)} | Conf: ${r.confidenceScore}% | FTS: ${r.ftsRank.toFixed(4)}`);
    console.log(`  Status:      ${r.isCorrect ? 'PASS' : 'FAIL'}\n`);
  }
}

runEval().catch(err => {
  console.error('Fatal eval error:', err);
  process.exit(1);
});

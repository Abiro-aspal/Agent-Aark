import { getQueryEmbedding } from '../src/lib/embeddings';

async function test() {
  const query = '2026/10/20 04:12:01 [error] 1422#1422: *8912 upstream SSL certificate does not match "backend.internal" while SSL handshaking to upstream, client: 10.0.1.44, server: api.company.com, request: "GET /api/v1/orders HTTP/1.1", upstream: "https://10.0.2.15:8443/api/v1/orders", host: "api.company.com"';
  console.log('Query:', query);
  const qEmb = await getQueryEmbedding(query);
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const url = (rawUrl || '').trim().replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY;

  const res = await fetch(`${url}/rest/v1/rpc/match_sre_chunks_hybrid_v2`, {
    method: 'POST',
    headers: { apikey: key!, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query_embedding: qEmb, query_text: 'upstream SSL certificate does not match backend.internal', match_count: 5 })
  });
  const rows = await res.json();
  console.log('\nTop 5 chunks returned from match_sre_chunks_hybrid_v2:');
  for (const r of rows) {
    console.log(`- Doc: ${r.document_id} | Section: "${r.section_title}" | Cosine Sim: ${r.vector_similarity} | FTS Rank: ${r.fts_rank} | RRF Score: ${r.rrf_score}`);
  }
}

test().catch(console.error);

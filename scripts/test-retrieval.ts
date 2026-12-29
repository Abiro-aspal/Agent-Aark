import { getQueryEmbedding, NV_EMBED_MODEL } from '../src/lib/embeddings';

async function testRetrieval() {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const url = rawUrl ? rawUrl.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '') : '';
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_KEY;

  const query = 'PostgreSQL connection pool exhausted';
  console.log('Query:', query);
  console.log('Model:', NV_EMBED_MODEL);

  const queryEmbedding = await getQueryEmbedding(query);
  console.log('Query embedding generated, length:', queryEmbedding?.length);

  const res = await fetch(`${url}/rest/v1/rpc/match_sre_chunks_hybrid_v2`, {
    method: 'POST',
    headers: {
      apikey: key!,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      query_embedding: queryEmbedding,
      query_text: query,
      match_count: 5,
    }),
  });

  console.log('RPC status:', res.status);
  if (res.ok) {
    const rows = await res.json();
    console.log('Rows returned:', rows.length);
    for (const r of rows) {
      console.log(`  - [${r.document_id}] ${r.section_title} | sim: ${r.vector_similarity.toFixed(4)} | fts: ${r.fts_rank.toFixed(4)} | rrf: ${r.rrf_score.toFixed(4)} | model: ${r.embedding_model}`);
    }
  } else {
    console.error('RPC error:', await res.text());
  }
}

testRetrieval();

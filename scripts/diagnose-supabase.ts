import { isSupabaseConfigured } from '../src/lib/vectorStore';

async function main() {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const url = rawUrl ? rawUrl.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '') : '';
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_KEY;

  console.log('isSupabaseConfigured():', isSupabaseConfigured());
  console.log('Has URL:', Boolean(url), 'Has Key:', Boolean(key));

  if (!url || !key) {
    console.log('Supabase is not configured.');
    return;
  }

  try {
    const resDocs = await fetch(`${url}/rest/v1/sre_knowledge_documents?select=id,title`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` }
    });
    console.log('sre_knowledge_documents HTTP status:', resDocs.status);
    if (resDocs.ok) {
      const docs = await resDocs.json();
      console.log('sre_knowledge_documents count:', docs.length);
    } else {
      console.log('sre_knowledge_documents error:', (await resDocs.text()).slice(0, 200));
    }

    const resChunks = await fetch(`${url}/rest/v1/sre_knowledge_chunks?select=id,document_id,embedding&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` }
    });
    console.log('sre_knowledge_chunks HTTP status:', resChunks.status);
    if (resChunks.ok) {
      const chunks = await resChunks.json();
      console.log('sre_knowledge_chunks sample count:', chunks.length);
      if (chunks.length > 0) {
        const emb = chunks[0].embedding;
        if (typeof emb === 'string') {
          // parse string format "[0.1, 0.2, ...]"
          const parsed = JSON.parse(emb);
          console.log('Embedding type: string, parsed length (dimensions):', parsed.length);
        } else if (Array.isArray(emb)) {
          console.log('Embedding type: array, length (dimensions):', emb.length);
        } else {
          console.log('Embedding value is:', typeof emb);
        }
      }
    } else {
      console.log('sre_knowledge_chunks error:', (await resChunks.text()).slice(0, 200));
    }

    // Now test RPC match_sre_chunks_hybrid with 4096-dim dummy vector
    const dummy4096 = new Array(4096).fill(0.01);
    const rpcRes = await fetch(`${url}/rest/v1/rpc/match_sre_chunks_hybrid`, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        query_embedding: dummy4096,
        query_text: 'postgres pool exhausted',
        match_count: 5
      })
    });
    console.log('RPC match_sre_chunks_hybrid with 4096-dim vector HTTP status:', rpcRes.status);
    if (rpcRes.ok) {
      const rows = await rpcRes.json();
      console.log('RPC rows returned:', rows.length);
      if (rows.length > 0) {
        console.log('Top row similarity:', rows[0].vector_similarity, 'fts_rank:', rows[0].fts_rank);
      }
    } else {
      console.log('RPC error body:', (await rpcRes.text()).slice(0, 300));
    }

  } catch (err: any) {
    console.error('Fetch error:', err.message);
  }
}

main();

async function verify() {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const url = rawUrl ? rawUrl.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '') : '';
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_KEY;

  if (!url || !key) {
    console.error('Supabase not configured');
    process.exit(1);
  }

  // 1. Check if embedding_v2 and embedding_model columns exist
  const resChunks = await fetch(`${url}/rest/v1/sre_knowledge_chunks?select=id,embedding_v2,embedding_model&limit=1`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` }
  });
  console.log('Columns check status:', resChunks.status);
  if (resChunks.ok) {
    const data = await resChunks.json();
    console.log('Columns exist! Sample record keys:', Object.keys(data[0] || {}));
  } else {
    console.error('Columns check error:', await resChunks.text());
  }

  // 2. Check if match_sre_chunks_hybrid_v2 RPC exists
  const dummy2048 = new Array(2048).fill(0.01);
  const rpcRes = await fetch(`${url}/rest/v1/rpc/match_sre_chunks_hybrid_v2`, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      query_embedding: dummy2048,
      query_text: 'postgres pool',
      match_count: 2
    })
  });
  console.log('RPC match_sre_chunks_hybrid_v2 status:', rpcRes.status);
  if (rpcRes.ok) {
    const rows = await rpcRes.json();
    console.log('RPC works! Rows returned:', rows.length);
  } else {
    console.error('RPC check error:', await rpcRes.text());
  }
}

verify();

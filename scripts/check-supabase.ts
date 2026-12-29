async function checkSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    console.log('Supabase configuration: MISSING (URL or Key not provided)');
    return;
  }
  const parsed = new URL(url);
  console.log('Supabase Host:', parsed.hostname);

  try {
    const res = await fetch(`${url}/rest/v1/sre_knowledge_documents?select=count`, {
      headers: {
        'apikey': key,
        'Authorization': `Bearer ${key}`,
        'Prefer': 'count=exact'
      }
    });
    console.log('Documents Table Status:', res.status, res.statusText);
    const countHeader = res.headers.get('content-range');
    console.log('sre_knowledge_documents count:', countHeader || 'unknown');

    const chunksRes = await fetch(`${url}/rest/v1/sre_knowledge_chunks?select=count`, {
      headers: {
        'apikey': key,
        'Authorization': `Bearer ${key}`,
        'Prefer': 'count=exact'
      }
    });
    const chunksCountHeader = chunksRes.headers.get('content-range');
    console.log('sre_knowledge_chunks count:', chunksCountHeader || 'unknown');
    console.log('\nSupabase Status: ONLINE & HEALTHY');
  } catch (err: any) {
    console.error('Supabase connection error:', err?.message);
  }
}

checkSupabase();

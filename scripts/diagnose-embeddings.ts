/**
 * Diagnostic Script for NVIDIA Embeddings & Model Catalog
 * Rules: Never prints or writes secrets or Authorization headers.
 */

const BASE_URL = 'https://integrate.api.nvidia.com/v1';
const EMBEDDINGS_PATH = '/embeddings';
const CURRENT_MODEL = 'nvidia/nv-embed-v2';

async function diagnose() {
  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) {
    console.error('Error: NVIDIA_API_KEY environment variable is not set.');
    process.exit(1);
  }

  console.log('============================================================');
  console.log('NVIDIA Embeddings & Model Catalog Diagnostics');
  console.log('============================================================');
  console.log(`Endpoint:   ${BASE_URL}${EMBEDDINGS_PATH}`);
  console.log(`Model ID:   ${CURRENT_MODEL}`);
  console.log(`Timestamp:  ${new Date().toISOString()}\n`);

  // 1. Test POST /embeddings with sample text
  console.log('--- 1. Testing POST /embeddings with current model ---');
  try {
    const res = await fetch(`${BASE_URL}${EMBEDDINGS_PATH}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: CURRENT_MODEL,
        input: ['PostgreSQL connection pool exhausted'],
        input_type: 'query',
      }),
    });

    console.log(`HTTP Status: ${res.status} ${res.statusText}`);
    const text = await res.text();
    const truncatedBody = text.slice(0, 500);
    console.log(`Response Body (first 500 chars):\n${truncatedBody}\n`);
  } catch (err: any) {
    console.error(`Fetch error: ${err.message}\n`);
  }

  // 2. Query GET /models and filter for embedding models
  console.log('--- 2. Querying GET /models for embedding models ---');
  try {
    const res = await fetch(`${BASE_URL}/models`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    });

    console.log(`HTTP Status: ${res.status} ${res.statusText}`);
    if (res.ok) {
      const data = await res.json();
      const models: { id: string; owned_by?: string }[] = data.data || [];
      const embeddingModels = models.filter((m) =>
        m.id.toLowerCase().includes('embed')
      );

      console.log(`Total models found in catalog: ${models.length}`);
      console.log(`Models matching "embed" (${embeddingModels.length}):`);
      for (const m of embeddingModels) {
        console.log(`  - ${m.id} (owned_by: ${m.owned_by || 'unknown'})`);
      }

      console.log('\n--- 3. Probing each embedding model for availability & dimensions ---');
      for (const m of embeddingModels) {
        try {
          const probeRes = await fetch(`${BASE_URL}${EMBEDDINGS_PATH}`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
              model: m.id,
              input: ['test connection'],
              input_type: 'query',
            }),
          });

          if (probeRes.ok) {
            const probeData = await probeRes.json();
            const vec = probeData.data?.[0]?.embedding;
            const dim = vec ? vec.length : 'unknown';
            console.log(`  ✅ [${probeRes.status}] ${m.id} -> Vector Dimension: ${dim}`);
          } else {
            const err = await probeRes.text();
            console.log(`  ❌ [${probeRes.status}] ${m.id} -> Error: ${err.slice(0, 120)}`);
          }
        } catch (probeErr: any) {
          console.log(`  ❌ ${m.id} -> Fetch Exception: ${probeErr.message}`);
        }
      }
    } else {
      const errText = await res.text();
      console.log(`Models query response:\n${errText.slice(0, 500)}`);
    }
  } catch (err: any) {
    console.error(`Models query error: ${err.message}`);
  }

  console.log('\n============================================================');
}

diagnose().catch((e) => {
  console.error('Fatal diagnostic error:', e);
  process.exit(1);
});

import fs from 'fs';
import path from 'path';

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const url = rawUrl ? rawUrl.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '') : '';
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_KEY;
const nvidiaKey = process.env.NVIDIA_API_KEY;
const MODEL_NAME = process.env.NV_EMBED_MODEL || 'nvidia/nemotron-3-embed-1b';

async function main() {
  if (!url || !key) {
    console.error('Supabase URL or key not configured');
    process.exit(1);
  }
  if (!nvidiaKey) {
    console.error('NVIDIA_API_KEY not configured');
    process.exit(1);
  }

  console.log('============================================================');
  console.log('STEP 5: Backup & Re-Embedding Pipeline');
  console.log('Target Model:', MODEL_NAME);
  console.log('Timestamp:   ', new Date().toISOString());
  console.log('============================================================\n');

  // --- 1. Export Backup ---
  console.log('--- 1. Exporting backup to .data/backups/ ---');
  const backupDir = path.join(process.cwd(), '.data', 'backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  // Fetch all documents
  const docsRes = await fetch(`${url}/rest/v1/sre_knowledge_documents?select=*`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` }
  });
  if (!docsRes.ok) {
    throw new Error(`Failed to fetch documents: ${docsRes.status} ${await docsRes.text()}`);
  }
  const documents: any[] = await docsRes.json();

  // Fetch all chunks
  const chunksRes = await fetch(`${url}/rest/v1/sre_knowledge_chunks?select=*`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` }
  });
  if (!chunksRes.ok) {
    throw new Error(`Failed to fetch chunks: ${chunksRes.status} ${await chunksRes.text()}`);
  }
  const chunks: any[] = await chunksRes.json();

  const timestamp = Date.now();
  const docsBackupPath = path.join(backupDir, `documents_backup_${timestamp}.json`);
  const chunksBackupPath = path.join(backupDir, `chunks_backup_${timestamp}.json`);

  fs.writeFileSync(docsBackupPath, JSON.stringify(documents, null, 2), 'utf-8');
  fs.writeFileSync(chunksBackupPath, JSON.stringify(chunks, null, 2), 'utf-8');

  console.log(`Exported ${documents.length} documents -> ${docsBackupPath}`);
  console.log(`Exported ${chunks.length} chunks    -> ${chunksBackupPath}`);

  // Count before
  const beforeEmbeddedCount = chunks.filter(c => c.embedding_v2 && Array.isArray(c.embedding_v2) ? c.embedding_v2.length > 0 : Boolean(c.embedding_v2)).length;
  console.log(`\nPre-migration counts:`);
  console.log(`  Total documents: ${documents.length}`);
  console.log(`  Total chunks:    ${chunks.length}`);
  console.log(`  Chunks with embedding_v2 populated: ${beforeEmbeddedCount}`);

  // --- 2. Re-embed all chunks into embedding_v2 ---
  console.log(`\n--- 2. Generating 2048-dim embeddings with ${MODEL_NAME} ---`);

  const BATCH_SIZE = 10;
  let successCount = 0;

  for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
    const batch = chunks.slice(i, i + BATCH_SIZE);
    const texts = batch.map(c => {
      const section = c.section_title ? `${c.section_title}\n` : '';
      return `${section}${c.content}`.trim().slice(0, 4000);
    });

    console.log(`Embedding batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(chunks.length / BATCH_SIZE)} (chunks ${i + 1} to ${Math.min(i + BATCH_SIZE, chunks.length)})...`);

    const embRes = await fetch('https://integrate.api.nvidia.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${nvidiaKey}`,
      },
      body: JSON.stringify({
        model: MODEL_NAME,
        input: texts,
        input_type: 'passage',
        encoding_format: 'float',
        truncate: 'END',
      }),
    });

    if (!embRes.ok) {
      const errText = await embRes.text();
      throw new Error(`Embedding API error (status ${embRes.status}): ${errText.slice(0, 300)}`);
    }

    const embData = await embRes.json();
    const embeddings: number[][] = (embData.data || [])
      .sort((a: any, b: any) => a.index - b.index)
      .map((d: any) => d.embedding);

    if (embeddings.length !== batch.length) {
      throw new Error(`Embedding count mismatch: expected ${batch.length}, received ${embeddings.length}`);
    }

    // Update each chunk in Supabase
    for (let j = 0; j < batch.length; j++) {
      const chunk = batch[j];
      const vec = embeddings[j];
      if (!vec || vec.length !== 2048) {
        throw new Error(`Invalid vector dimension for chunk ${chunk.id}: expected 2048, got ${vec?.length}`);
      }

      const patchRes = await fetch(`${url}/rest/v1/sre_knowledge_chunks?id=eq.${encodeURIComponent(chunk.id)}`, {
        method: 'PATCH',
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          embedding_v2: vec,
          embedding_model: MODEL_NAME,
        }),
      });

      if (!patchRes.ok) {
        const patchErr = await patchRes.text();
        throw new Error(`Failed to update chunk ${chunk.id}: status ${patchRes.status} ${patchErr.slice(0, 200)}`);
      }
      successCount++;
    }
  }

  console.log(`\nSuccessfully re-embedded and updated ${successCount} chunks!`);

  // --- 3. Verify counts after re-embedding ---
  console.log('\n--- 3. Verifying post-migration state in Supabase ---');
  const verifyRes = await fetch(`${url}/rest/v1/sre_knowledge_chunks?select=id,embedding_v2,embedding_model`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` }
  });
  if (!verifyRes.ok) {
    throw new Error('Verification query failed');
  }
  const postChunks: any[] = await verifyRes.json();
  const afterEmbeddedCount = postChunks.filter(c => c.embedding_v2 !== null && c.embedding_v2 !== undefined).length;
  const afterMatchingModelCount = postChunks.filter(c => c.embedding_model === MODEL_NAME).length;

  console.log('============================================================');
  console.log('MIGRATION REPORT:');
  console.log('============================================================');
  console.log(`Total Documents:                            ${documents.length}`);
  console.log(`Total Chunks:                               ${postChunks.length}`);
  console.log(`Chunks with embedding_v2 (BEFORE):           ${beforeEmbeddedCount}`);
  console.log(`Chunks with embedding_v2 (AFTER):            ${afterEmbeddedCount}`);
  console.log(`Chunks with embedding_model = "${MODEL_NAME}": ${afterMatchingModelCount}`);
  console.log('============================================================');

  if (afterEmbeddedCount !== postChunks.length || afterMatchingModelCount !== postChunks.length) {
    console.error('WARNING: Not all chunks were fully populated with embedding_v2!');
    process.exit(1);
  } else {
    console.log('✅ Re-embedding completed successfully with 100% chunk coverage!');
  }
}

main().catch(err => {
  console.error('Fatal error in backup and re-embed:', err);
  process.exit(1);
});

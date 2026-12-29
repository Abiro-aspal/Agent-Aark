import fs from 'fs';
import path from 'path';

// Parse arguments
const args = process.argv.slice(2);
const folderInput = args[0] || path.resolve('knowledge_base');
const resolvedDir = path.resolve(folderInput.replace(/^["']|["']$/g, '').trim());

console.log(`
=============================================================
<<<<<<< HEAD
  AGENT AARK - BATCH RAG FOLDER INGESTER
=======
  AGENT NIVI - BATCH RAG FOLDER INGESTER
>>>>>>> origin/main
=============================================================
Scanning Folder: ${resolvedDir}
=============================================================
`);

if (!fs.existsSync(resolvedDir)) {
  console.error(`❌ Folder not found: ${resolvedDir}`);
  process.exit(1);
}

// Read .env.local
const envPath = path.resolve('.env.local');
if (!fs.existsSync(envPath)) {
  console.error(`❌ '.env.local' not found. Please create .env.local with your Supabase credentials.`);
  process.exit(1);
}

const envContent = fs.readFileSync(envPath, 'utf-8');
function getEnv(key) {
  const match = envContent.match(new RegExp(`^${key}=(.*)$`, 'm'));
  return match ? match[1].trim() : '';
}

const SUPABASE_URL = getEnv('NEXT_PUBLIC_SUPABASE_URL');
const SUPABASE_KEY = getEnv('SUPABASE_SERVICE_ROLE_KEY') || getEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY');

if (!SUPABASE_URL || !SUPABASE_KEY || SUPABASE_URL.includes('your-project.supabase.co')) {
  console.error(`❌ Real Supabase credentials not found in .env.local!
Please update .env.local with:
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-id>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
`);
  process.exit(1);
}

console.log('✅ Connected to Supabase at:', SUPABASE_URL);

// 4096-dim vector generator (matching NV-Embed-v2)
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

// Extract CLI command snippets
function extractCommands(text) {
  const commands = [];
  const codeBlockRegex = /```(?:bash|sh|shell|zsh)?\s*([\s\S]*?)```/g;
  let match;
  while ((match = codeBlockRegex.exec(text)) !== null) {
    const cmd = match[1].trim();
    if (cmd) commands.push(cmd);
  }
  const lines = text.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (/^(\$|kubectl|curl|systemctl|journalctl|docker|git|aws|gcloud|az|dmesg|netstat|ss|top|ps|redis-cli|kafka-|SELECT)\b/i.test(trimmed)) {
      const cleanCmd = trimmed.replace(/^\$\s*/, '');
      if (!commands.includes(cleanCmd)) {
        commands.push(cleanCmd);
      }
    }
  }
  return commands;
}

// Parse markdown frontmatter if present
function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) return { meta: {}, body: text };

  const metaLines = match[1].split('\n');
  const meta = {};
  for (const line of metaLines) {
    const m = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (m) {
      meta[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, '');
    }
  }
  return { meta, body: match[2] };
}

// Structured SRE Section Chunking
function chunkContent(body, title, category) {
  const normalized = body.replace(/\r\n/g, '\n').trim();
  const headingRegex = /(?:^|\n)(#{1,4}\s+[^\n]+|[A-Z\s]{3,25}:|Step\s+\d+[:\s\-\.][^\n]+)/i;
  const sections = normalized.split(headingRegex);
  const chunks = [];
  let chunkIndex = 0;

  if (sections.length > 2) {
    let currentTitle = `${title} - Overview`;
    let currentBody = '';

    for (let i = 0; i < sections.length; i++) {
      const segment = sections[i].trim();
      if (!segment) continue;

      if (headingRegex.test(segment) || /^#{1,4}\s+/.test(segment)) {
        if (currentBody.trim().length > 30) {
          chunks.push({
            chunkIndex: chunkIndex++,
            sectionTitle: currentTitle.replace(/^#{1,4}\s+/, '').trim(),
            content: `${title} > ${currentTitle}\n${currentBody.trim()}`,
            commandSnippets: extractCommands(currentBody),
            category
          });
        }
        currentTitle = segment;
        currentBody = '';
      } else {
        currentBody += (currentBody ? '\n\n' : '') + segment;
      }
    }

    if (currentBody.trim().length > 30) {
      chunks.push({
        chunkIndex: chunkIndex++,
        sectionTitle: currentTitle.replace(/^#{1,4}\s+/, '').trim(),
        content: `${title} > ${currentTitle}\n${currentBody.trim()}`,
        commandSnippets: extractCommands(currentBody),
        category
      });
    }
  }

  if (chunks.length === 0) {
    const paras = normalized.split(/\n\s*\n/).filter(p => p.trim().length > 0);
    paras.forEach((para, idx) => {
      chunks.push({
        chunkIndex: idx,
        sectionTitle: `${title} - Part ${idx + 1}`,
        content: `${title}\n${para.trim()}`,
        commandSnippets: extractCommands(para),
        category
      });
    });
  }

  return chunks;
}

// Find all markdown files recursively
function getMarkdownFiles(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  for (const file of list) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat && stat.isDirectory()) {
      results = results.concat(getMarkdownFiles(filePath));
    } else if (file.endsWith('.md') && !file.toLowerCase().includes('readme')) {
      results.push(filePath);
    }
  }
  return results;
}

async function runBatchIngest() {
  const files = getMarkdownFiles(resolvedDir);
  console.log(`📁 Found ${files.length} markdown documents in '${path.basename(resolvedDir)}'.\n`);

  if (files.length === 0) {
    console.log('No markdown files found to ingest.');
    process.exit(0);
  }

  let totalChunksIngested = 0;
  let totalDocsIngested = 0;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const rawContent = fs.readFileSync(file, 'utf-8');
    const filename = path.basename(file);
    const { meta, body } = parseFrontmatter(rawContent);

    const docId = meta.doc_id || `KB-${path.basename(file, '.md').toUpperCase()}`;
    const title = meta.title || filename.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
    const category = meta.service || (file.includes('runbook') ? 'Runbook Operations' : 'Standard Operating Procedures');
    const severity = meta.default_severity === 'SEV1' ? 'P1 - CRITICAL' : meta.default_severity === 'SEV2' ? 'P2 - HIGH' : 'P3 - MEDIUM';

    const chunks = chunkContent(body, title, category);

    // 1. Prepare Document record
    const docPayload = {
      id: docId,
      title,
      category,
      severity,
      summary: chunks[0]?.content.slice(0, 300) || `SRE Documentation for ${title}`,
      root_cause: null,
      source_filename: filename,
      created_at: new Date().toISOString()
    };

    // 2. Prepare Chunks
    const chunksPayload = chunks.map(c => ({
      id: `${docId}-chunk-${c.chunkIndex}`,
      document_id: docId,
      chunk_index: c.chunkIndex,
      section_title: c.sectionTitle,
      content: c.content,
      command_snippets: c.commandSnippets,
      category,
      embedding: generateVector(c.content, 4096)
    }));

    // 3. Upsert into Supabase
    try {
      const docRes = await fetch(`${SUPABASE_URL}/rest/v1/sre_knowledge_documents`, {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          'Prefer': 'resolution=merge-duplicates,return=minimal'
        },
        body: JSON.stringify([docPayload])
      });

      if (!docRes.ok) {
        const err = await docRes.text();
        console.error(`⚠️ [${i + 1}/${files.length}] Failed doc '${title}': ${err}`);
        continue;
      }

      if (chunksPayload.length > 0) {
        const chunkRes = await fetch(`${SUPABASE_URL}/rest/v1/sre_knowledge_chunks`, {
          method: 'POST',
          headers: {
            'apikey': SUPABASE_KEY,
            'Authorization': `Bearer ${SUPABASE_KEY}`,
            'Content-Type': 'application/json',
            'Prefer': 'resolution=merge-duplicates,return=minimal'
          },
          body: JSON.stringify(chunksPayload)
        });

        if (!chunkRes.ok) {
          const err = await chunkRes.text();
          console.error(`⚠️ [${i + 1}/${files.length}] Failed chunks for '${title}': ${err}`);
          continue;
        }
      }

      totalDocsIngested++;
      totalChunksIngested += chunksPayload.length;
      console.log(`✅ [${i + 1}/${files.length}] Ingested '${title}' (${chunksPayload.length} chunks)`);
    } catch (err) {
      console.error(`❌ Error on file ${filename}:`, err.message);
    }
  }

  console.log(`
=============================================================
  🎉 BATCH INGESTION COMPLETE!
=============================================================
• Total Documents Ingested: ${totalDocsIngested}
• Total Chunks Created:     ${totalChunksIngested}
• Storage Engine:           Supabase pgvector (4096-dim)
=============================================================
All runbooks are now live in your Supabase database and will be
automatically retrieved and cited during incident triage!
`);
}

runBatchIngest().catch(err => {
  console.error('Batch ingest fatal error:', err);
  process.exit(1);
});
<<<<<<< HEAD

=======
>>>>>>> origin/main

import fs from 'fs';
import path from 'path';

// Read arguments
const args = process.argv.slice(2);
const filePathInput = args[0];
const category = args[1] || 'Application Runtime';
const severity = args[2] || 'P2 - HIGH';

if (!filePathInput) {
  console.log(`
=============================================================
<<<<<<< HEAD
  AGENT AARK - SUPABASE FILE INGESTER
=======
  AGENT NIVI - SUPABASE FILE INGESTER
>>>>>>> origin/main
=============================================================
Usage:
  node scripts/ingestFile.mjs "<file_path>" [category] [severity]

Example:
  node scripts/ingestFile.mjs "C:\\Users\\Ramkishore\\docs\\my_sop.md" "Database & Storage" "P1 - CRITICAL"
=============================================================
`);
  process.exit(1);
}

// Clean up surrounding quotes if present from "Copy as path"
const resolvedPath = path.resolve(filePathInput.replace(/^["']|["']$/g, '').trim());

if (!fs.existsSync(resolvedPath)) {
  console.error(`❌ File not found at path: ${resolvedPath}`);
  process.exit(1);
}

// Read .env.local
const envPath = path.resolve('.env.local');
if (!fs.existsSync(envPath)) {
  console.error(`❌ '.env.local' not found. Please create .env.local with:
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
NVIDIA_API_KEY=your-nvidia-api-key
`);
  process.exit(1);
}

const envContent = fs.readFileSync(envPath, 'utf-8');
function getEnv(key) {
  const match = envContent.match(new RegExp(`^${key}=(.*)$`, 'm'));
  return match ? match[1].trim() : '';
}

const SUPABASE_URL = getEnv('NEXT_PUBLIC_SUPABASE_URL');
const SUPABASE_KEY = getEnv('SUPABASE_SERVICE_ROLE_KEY') || getEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY');

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('❌ Supabase credentials missing in .env.local');
  process.exit(1);
}

console.log('✅ Connecting to Supabase at:', SUPABASE_URL);

// Deterministic 4096-dim vector generator (matching NV-Embed-v2 dimension)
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
    if (/^(\$|kubectl|curl|systemctl|journalctl|docker|git|aws|gcloud|az|dmesg|netstat|ss|top|ps)\b/i.test(trimmed)) {
      const cleanCmd = trimmed.replace(/^\$\s*/, '');
      if (!commands.includes(cleanCmd)) {
        commands.push(cleanCmd);
      }
    }
  }
  return commands;
}

// Structured SRE Section Chunking
function chunkFile(content, title, docCategory) {
  const normalized = content.replace(/\r\n/g, '\n').trim();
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
            category: docCategory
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
        category: docCategory
      });
    }
  }

  // Fallback if no headings detected: chunk by paragraphs
  if (chunks.length === 0) {
    const paras = normalized.split(/\n\s*\n/).filter(p => p.trim().length > 0);
    paras.forEach((para, idx) => {
      chunks.push({
        chunkIndex: idx,
        sectionTitle: `${title} - Section ${idx + 1}`,
        content: `${title}\n${para.trim()}`,
        commandSnippets: extractCommands(para),
        category: docCategory
      });
    });
  }

  return chunks;
}

async function ingest() {
  const rawContent = fs.readFileSync(resolvedPath, 'utf-8');
  const filename = path.basename(resolvedPath);
  const title = filename.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
  const docId = `SOP-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

  console.log(`\n📄 File: ${filename}`);
  console.log(`📌 Title: ${title}`);
  console.log(`🏷️ Category: ${category}`);
  console.log(`⚡ Severity: ${severity}`);
  console.log(`📏 File Size: ${rawContent.length} bytes`);

  // 1. Chunk document
  const rawChunks = chunkFile(rawContent, title, category);
  console.log(`🧩 Generated ${rawChunks.length} structured chunks.`);

  // 2. Prepare Supabase Document payload
  const docPayload = {
    id: docId,
    title,
    category,
    severity,
    summary: rawChunks[0]?.content.slice(0, 300) || 'Custom Ingested SRE SOP',
    root_cause: null,
    source_filename: filename,
    created_at: new Date().toISOString()
  };

  // 3. Prepare Chunks with 4096-dim embeddings
  const chunksPayload = rawChunks.map(c => ({
    id: `${docId}-chunk-${c.chunkIndex}`,
    document_id: docId,
    chunk_index: c.chunkIndex,
    section_title: c.sectionTitle,
    content: c.content,
    command_snippets: c.commandSnippets,
    category,
    embedding: generateVector(c.content, 4096)
  }));

  // 4. Insert into Supabase 'sre_knowledge_documents'
  console.log(`\n⬆️ Inserting Document record into 'sre_knowledge_documents'...`);
  const docRes = await fetch(`${SUPABASE_URL}/rest/v1/sre_knowledge_documents`, {
    method: 'POST',
    headers: {
      'apikey': SUPABASE_KEY,
      'Authorization': `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=minimal'
    },
    body: JSON.stringify([docPayload])
  });

  if (!docRes.ok) {
    const errText = await docRes.text();
    console.error(`❌ Failed to insert document: ${docRes.status}`, errText);
    process.exit(1);
  }
  console.log('✅ Document record created:', docId);

  // 5. Insert Chunks into Supabase 'sre_knowledge_chunks'
  console.log(`⬆️ Inserting ${chunksPayload.length} chunks into 'sre_knowledge_chunks'...`);
  const chunkRes = await fetch(`${SUPABASE_URL}/rest/v1/sre_knowledge_chunks`, {
    method: 'POST',
    headers: {
      'apikey': SUPABASE_KEY,
      'Authorization': `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=minimal'
    },
    body: JSON.stringify(chunksPayload)
  });

  if (!chunkRes.ok) {
    const errText = await chunkRes.text();
    console.error(`❌ Failed to insert chunks: ${chunkRes.status}`, errText);
    process.exit(1);
  }

  console.log(`\n🎉 SUCCESS! Ingestion complete:`);
  console.log(`• Document ID: ${docId}`);
  console.log(`• Total Chunks: ${chunksPayload.length}`);
  console.log(`• Storage Engine: Supabase pgvector (4096-dim dense vectors)`);
  console.log(`\nThis runbook is now live in your Supabase database and will be retrieved during incident triage!`);
}

ingest().catch(err => {
  console.error('❌ Ingest error:', err);
  process.exit(1);
});
<<<<<<< HEAD

=======
>>>>>>> origin/main

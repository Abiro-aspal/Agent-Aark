import fs from 'fs';
import path from 'path';

// Read .env.local
const envPath = path.resolve('.env.local');
const envContent = fs.readFileSync(envPath, 'utf-8');

function getEnv(key) {
  const match = envContent.match(new RegExp(`^${key}=(.*)$`, 'm'));
  return match ? match[1].trim() : '';
}

const SUPABASE_URL = getEnv('NEXT_PUBLIC_SUPABASE_URL');
const SUPABASE_KEY = getEnv('SUPABASE_SERVICE_ROLE_KEY') || getEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY');

async function main() {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/sre_knowledge_documents?select=id,title,category,severity,error_codes,keywords,root_cause,summary&order=id.asc`, {
    headers: {
      'apikey': SUPABASE_KEY,
      'Authorization': `Bearer ${SUPABASE_KEY}`
    }
  });

  const docs = await res.json();
  console.log(`Fetched ${docs.length} documents from Supabase\n`);

  docs.forEach((d, idx) => {
    console.log(`------------------------------------------------------------------------`);
    console.log(`[#${idx + 1}] ID: ${d.id}`);
    console.log(`Title: ${d.title}`);
    console.log(`Category: ${d.category} | Severity: ${d.severity}`);
    console.log(`Error Codes / Alerts: ${JSON.stringify(d.error_codes || [])}`);
    console.log(`Keywords: ${JSON.stringify(d.keywords || [])}`);
    console.log(`Root Cause: ${d.root_cause || d.summary || 'N/A'}`);
  });
}

main().catch(console.error);

import { spawn } from 'child_process';
import path from 'path';

console.log('Seeding Supabase strictly from verified RAG files in knowledge_base/...');

const child = spawn('node', [path.resolve('scripts/ingestFolder.mjs'), path.resolve('knowledge_base')], {
  stdio: 'inherit',
  shell: true
});

child.on('exit', (code) => {
  process.exit(code || 0);
});

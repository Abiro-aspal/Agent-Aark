import fs from 'fs';
import path from 'path';

const auditDir = path.join(process.cwd(), '.data', 'audit');
const files = fs.readdirSync(auditDir).filter(f => f.endsWith('.jsonl'));

const targetRunIds = ['run_1792452556814', 'run_1792452546378'];

for (const f of files) {
  const p = path.join(auditDir, f);
  const lines = fs.readFileSync(p, 'utf8').split('\n');
  for (const l of lines) {
    if (!l.trim()) continue;
    try {
      const obj = JSON.parse(l);
      if (obj.ts && obj.ts.startsWith('2026-10-19T23:29')) {
        console.log(JSON.stringify(obj, null, 2));
      }
    } catch {}
  }
}

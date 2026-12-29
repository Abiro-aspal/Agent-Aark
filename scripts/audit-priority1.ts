import fs from 'fs';
import path from 'path';
import { serviceNowFetch } from '../src/lib/servicenow';

async function main() {
  const targetNumbers = ['INC0010016', 'INC0010017', 'INC0010018'];
  console.log('========================================================================');
  console.log('AUDIT PRIORITY 1a: Ticket Investigation for INC0010016, INC0010017, INC0010018');
  console.log('========================================================================\n');

  // 1. Fetch live records from ServiceNow incident table
  const query = encodeURIComponent(`numberIN${targetNumbers.join(',')}`);
  const incRes = await serviceNowFetch(`/api/now/table/incident?sysparm_query=${query}&sysparm_fields=sys_id,number,state,close_notes,close_code,sys_updated_by,sys_updated_on,sys_created_by,sys_created_on,short_description,assignment_group.name,category,priority`);
  
  if (!incRes.ok) {
    console.error(`Failed to fetch incident records: HTTP ${incRes.status}`);
    return;
  }

  const incData = await incRes.json();
  const incidents = incData.result || [];

  for (const inc of incidents) {
    console.log(`------------------------------------------------------------------------`);
    console.log(`INCIDENT: ${inc.number} (sys_id: ${inc.sys_id})`);
    console.log(`State:           ${inc.state}`);
    console.log(`Short Desc:      ${inc.short_description}`);
    console.log(`Priority:        ${inc.priority}`);
    console.log(`Category:        ${inc.category}`);
    console.log(`Assignment Grp:  ${inc['assignment_group.name'] || inc.assignment_group}`);
    console.log(`Created By:      ${inc.sys_created_by} at ${inc.sys_created_on}`);
    console.log(`Updated By:      ${inc.sys_updated_by} at ${inc.sys_updated_on}`);
    console.log(`Close Code:      ${inc.close_code || '(none)'}`);
    console.log(`Close Notes:     ${inc.close_notes || '(none)'}`);

    // Query sys_journal_field for all work notes
    const journalRes = await serviceNowFetch(`/api/now/table/sys_journal_field?sysparm_query=element_id=${inc.sys_id}^ORDERBYsys_created_on`);
    if (journalRes.ok) {
      const jData = await journalRes.json();
      const entries = jData.result || [];
      console.log(`\nWork Notes / Journal Entries (${entries.length}):`);
      entries.forEach((e: any, idx: number) => {
        console.log(`  [Note ${idx + 1}] ${e.sys_created_on} by ${e.sys_created_by} (${e.element}):`);
        console.log(`    ${e.value.replace(/\n/g, '\n    ')}`);
      });
    } else {
      console.log(`\n(Failed to query sys_journal_field: HTTP ${journalRes.status})`);
    }

    // 2. Audit Trail Events from local audit files
    console.log(`\nAudit Trail Events from .data/audit/*.jsonl for ${inc.number}:`);
    const auditDir = path.join(process.cwd(), '.data', 'audit');
    const auditFiles = fs.readdirSync(auditDir).filter(f => f.endsWith('.jsonl'));
    let matchCount = 0;

    for (const f of auditFiles) {
      const fullPath = path.join(auditDir, f);
      const lines = fs.readFileSync(fullPath, 'utf8').split('\n');
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const ev = JSON.parse(line);
          const rawStr = JSON.stringify(ev);
          if (rawStr.includes(inc.number)) {
            matchCount++;
            console.log(`  [Audit Event] File: ${f} | ts: ${ev.ts} | runId: ${ev.runId} | type: ${ev.type}`);
            if (ev.tool) console.log(`    tool: ${ev.tool}`);
            if (ev.outcome) console.log(`    outcome: ${ev.outcome}`);
            if (ev.resultSummary) console.log(`    resultSummary: ${ev.resultSummary}`);
            if (ev.args) console.log(`    args: ${JSON.stringify(ev.args)}`);
            if (ev.details) console.log(`    details: ${JSON.stringify(ev.details)}`);
          }
        } catch {}
      }
    }
    if (matchCount === 0) {
      console.log(`  (No direct audit entries matching "${inc.number}" found in .data/audit/)`);
    }
    console.log('\n');
  }
}

main().catch(console.error);

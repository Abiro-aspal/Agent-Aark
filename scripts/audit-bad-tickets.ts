import { serviceNowFetch } from '../src/lib/servicenow';
import { resolveRunbookMetadata, evaluateL1Eligibility } from '../src/data/knowledgeBase';

interface BadTicketAudit {
  number: string;
  sys_id: string;
  state: string;
  stateLabel: string;
  short_description: string;
  close_code?: string;
  close_notes?: string;
  work_notes: string[];
  runbookCited?: string;
  matchedLevel?: string;
  legitimate: boolean;
  legitimacyReason: string;
}

async function main() {
  console.log('Querying ServiceNow for incidents with automated resolution notes (DRY RUN)...\n');

  // Query sys_journal_field for work notes containing system_auto:L1_policy or [AGENT AARK Automated Resolution]
  const q1 = encodeURIComponent('valueLIKEsystem_auto:L1_policy^ORvalueLIKE[AGENT AARK Automated Resolution]');
  const journalRes = await serviceNowFetch(`/api/now/table/sys_journal_field?sysparm_query=${q1}&sysparm_fields=element_id,element,value,sys_created_on,sys_created_by`);
  
  if (!journalRes.ok) {
    console.error('Failed to query sys_journal_field:', journalRes.status);
    return;
  }

  const jData = await journalRes.json();
  const journals = jData.result || [];
  console.log(`Found ${journals.length} journal notes matching search terms.`);

  // Group by element_id (incident sys_id)
  const incMap = new Map<string, string[]>();
  for (const j of journals) {
    const list = incMap.get(j.element_id) || [];
    list.push(j.value);
    incMap.set(j.element_id, list);
  }

  // Also query incident table directly for INC0010016, INC0010017, INC0010018 specifically to review notes
  const targetIds = Array.from(incMap.keys());
  
  // Query all incidents matching targetIds or specific known targets
  const qInc = encodeURIComponent(`sys_idIN${targetIds.join(',')}^ORnumberININC0010016,INC0010017,INC0010018`);
  const incRes = await serviceNowFetch(`/api/now/table/incident?sysparm_query=${qInc}&sysparm_fields=sys_id,number,state,short_description,close_code,close_notes,sys_updated_on,sys_updated_by`);
  
  if (!incRes.ok) {
    console.error('Failed to query incidents:', incRes.status);
    return;
  }

  const incData = await incRes.json();
  const incidents = incData.result || [];
  console.log(`Found ${incidents.length} target incident records.\n`);

  const results: BadTicketAudit[] = [];

  for (const inc of incidents) {
    // Get all work notes for this incident
    const allNotesRes = await serviceNowFetch(`/api/now/table/sys_journal_field?sysparm_query=element_id=${inc.sys_id}^ORDERBYsys_created_on&sysparm_fields=element,value,sys_created_on,sys_created_by`);
    let allNotes: string[] = [];
    if (allNotesRes.ok) {
      const allNotesData = await allNotesRes.json();
      allNotes = (allNotesData.result || []).map((n: any) => `[${n.sys_created_on}] (${n.sys_created_by}): ${n.value}`);
    }

    const combinedText = `${inc.close_notes || ''}\n${allNotes.join('\n')}`;
    
    // Extract runbook cited
    const rbMatch = combinedText.match(/(?:Reference SOP\/Runbook|Remediation Runbook|runbook):\s*([A-Za-z0-9_-]+)/i);
    const runbookCited = rbMatch ? rbMatch[1] : (combinedText.includes('RB-004') ? 'RB-004' : combinedText.includes('RB-001') ? 'RB-001' : combinedText.includes('RB-006') ? 'RB-006' : undefined);

    const meta = resolveRunbookMetadata(runbookCited);
    const eligibility = evaluateL1Eligibility({ articleOrId: runbookCited });

    const legitimate = eligibility.eligible && meta.level === 'L1';
    const legitimacyReason = meta.level === 'L2'
      ? `ILLEGITIMATE: Runbook ${runbookCited || 'none'} is L2 (requires human engineer / approval), not L1.`
      : !eligibility.eligible
      ? `ILLEGITIMATE: Runbook ${runbookCited || 'none'} does not meet L1 eligibility (${eligibility.reason}).`
      : `LEGITIMATE: Runbook ${runbookCited} is L1 and auto-resolvable.`;

    const stateMap: Record<string, string> = {
      '1': 'New',
      '2': 'In Progress',
      '3': 'On Hold',
      '6': 'Resolved',
      '7': 'Closed',
      '8': 'Canceled'
    };

    results.push({
      number: inc.number,
      sys_id: inc.sys_id,
      state: inc.state,
      stateLabel: stateMap[inc.state] || `State ${inc.state}`,
      short_description: inc.short_description,
      close_code: inc.close_code,
      close_notes: inc.close_notes,
      work_notes: allNotes,
      runbookCited,
      matchedLevel: meta.level,
      legitimate,
      legitimacyReason,
    });
  }

  // Print results
  for (const r of results) {
    console.log('========================================================================');
    console.log(`INCIDENT: ${r.number} (sys_id: ${r.sys_id})`);
    console.log(`Current State:   ${r.state} (${r.stateLabel})`);
    console.log(`Short Desc:      ${r.short_description}`);
    console.log(`Close Code:      ${r.close_code || '(none)'}`);
    console.log(`Close Notes:     ${r.close_notes || '(none)'}`);
    console.log(`Runbook Cited:   ${r.runbookCited || '(none cited)'}`);
    console.log(`Runbook Level:   ${r.matchedLevel}`);
    console.log(`Legitimate?      ${r.legitimate ? 'YES' : 'NO'}`);
    console.log(`Verdict:         ${r.legitimacyReason}`);
    console.log(`Work Notes Count: ${r.work_notes.length}`);
    console.log('Work Notes:');
    r.work_notes.forEach(wn => console.log('  ' + wn.replace(/\n/g, '\n  ')));
    console.log('');
  }
}

main().catch(console.error);


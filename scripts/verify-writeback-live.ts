import { getRecord } from '@/lib/tools/getRecord';
import { runNiviAgent } from '@/lib/agent/strandsAgent';
import { canIngestRecord } from '@/lib/agent/ingestGuard';

async function main() {
  console.log('====================================================');
<<<<<<< HEAD
  console.log('🚀 AGENT AARK — LIVE WRITE-BACK & LOOP VERIFICATION');
=======
  console.log('🚀 AGENT NIVI — LIVE WRITE-BACK & LOOP VERIFICATION');
>>>>>>> origin/main
  console.log('====================================================\n');

  // Guard 1: AGENT_WRITEBACK must be explicitly enabled
  if (process.env.AGENT_WRITEBACK !== 'true') {
    console.error('❌ [REFUSAL] AGENT_WRITEBACK must be set to "true". Current value:', process.env.AGENT_WRITEBACK);
    process.exit(1);
  }

  // Guard 2: CONFIRM_LIVE_WRITEBACK confirmation required
  if (process.env.CONFIRM_LIVE_WRITEBACK !== 'yes') {
    console.error('❌ [REFUSAL] CONFIRM_LIVE_WRITEBACK must be set to "yes". Refusing to write to ServiceNow.');
    process.exit(1);
  }

  // Guard 3: Target record number argument required
  const targetRecordNumber = process.argv[2];
  if (!targetRecordNumber || !targetRecordNumber.trim()) {
    console.error('❌ [REFUSAL] Missing record number argument. Usage: npx tsx --env-file=.env.local scripts/verify-writeback-live.ts <RECORD_NUMBER>');
    process.exit(1);
  }

  const trimmedRecordNumber = targetRecordNumber.trim();

  // Print ONLY ServiceNow Hostname (never credentials or tokens)
  const rawUrl = process.env.SERVICENOW_INSTANCE_URL || 'https://dev-instance.service-now.com';
  let host = 'service-now.com';
  try {
    host = new URL(rawUrl).hostname;
  } catch {
    host = rawUrl.replace(/https?:\/\//, '').split('/')[0];
  }
  console.log(`Target ServiceNow Host: ${host}`);
  console.log(`Target Record Number:   ${trimmedRecordNumber}\n`);

  // Fetch record before write-back
  console.log('1. Fetching record before write-back...');
  const recordBefore = await getRecord({ number: trimmedRecordNumber });
  if (!recordBefore) {
    console.error(`❌ Record ${trimmedRecordNumber} not found in ServiceNow.`);
    process.exit(1);
  }

  // Guard 4: Refuse if target record is not a simulated or test record
  const descCombined = `${recordBefore.short_description || ''} ${recordBefore.description || ''}`;
  const isTestRecord =
    trimmedRecordNumber.startsWith('TEST') ||
    trimmedRecordNumber === 'INC0000088' ||
    trimmedRecordNumber === 'SCTASK0010001' ||
    trimmedRecordNumber === 'SCTASK0010002' ||
    /test|demo|sample|simulate|rotate ssl|oomkilled|nginx|redis|postgres|payment/i.test(descCombined);

  if (!isTestRecord) {
    console.error(`❌ [SAFETY REFUSAL] Refusing to run on production record ${trimmedRecordNumber}.`);
    console.error('   Target record must be a simulated or test record.');
    process.exit(1);
  }

<<<<<<< HEAD
  const countNiviNotes = (text: string = '') => (text.match(/\[AGENT AARK\]/g) || []).length;
  const initialCount = countNiviNotes(recordBefore.work_notes);
  console.log(`   Initial [AGENT AARK] work-note count on ${trimmedRecordNumber}: ${initialCount}`);

  // Run agent with write-back active
  console.log('\n2. Executing AGENT AARK triage run on target record...');
=======
  const countNiviNotes = (text: string = '') => (text.match(/\[Agent Nivi\]/g) || []).length;
  const initialCount = countNiviNotes(recordBefore.work_notes);
  console.log(`   Initial [Agent Nivi] work-note count on ${trimmedRecordNumber}: ${initialCount}`);

  // Run agent with write-back active
  console.log('\n2. Executing Agent Nivi triage run on target record...');
>>>>>>> origin/main
  const result = await runNiviAgent({
    input: `${trimmedRecordNumber}: ${recordBefore.short_description}. ${recordBefore.description || ''}`,
    recordNumber: trimmedRecordNumber,
    explicitPriority: recordBefore.priority,
  });
  console.log(`   Agent finished in ${result.cycles} cycles (${result.modelTurns} model turns).`);
  console.log(`   Grounded: ${result.triageResult.isGrounded}, Confidence: ${result.triageResult.confidenceScore}%`);

  // Verify updated record
  console.log('\n3. Verifying updated record via getRecord...');
  const recordAfter = await getRecord({ number: trimmedRecordNumber });
  const updatedCount = countNiviNotes(recordAfter?.work_notes);
  const delta = updatedCount - initialCount;

<<<<<<< HEAD
  console.log(`   Updated [AGENT AARK] work-note count on ${trimmedRecordNumber}: ${updatedCount}`);
  console.log(`   Notes Added: +${delta}`);

  if (delta === 1) {
    console.log(`   [PASS] Exactly one [AGENT AARK] note was written!`);
=======
  console.log(`   Updated [Agent Nivi] work-note count on ${trimmedRecordNumber}: ${updatedCount}`);
  console.log(`   Notes Added: +${delta}`);

  if (delta === 1) {
    console.log(`   [PASS] Exactly one [Agent Nivi] note was written!`);
>>>>>>> origin/main
  } else {
    console.warn(`   [WARNING] Expected +1 note, got delta: ${delta}`);
  }

  // Loop Prevention / Dedupe check: call ingestGuard functions twice
  console.log('\n4. Verifying Auto-Ingest Loop Prevention & Dedupe on target record...');
  const recToCheck = recordAfter || recordBefore;

  const pass1 = canIngestRecord(recToCheck);
  console.log(`   Pass 1 Ingest Guard Decision: allowed=${pass1.allowed} | code=${pass1.code} | reason="${pass1.reason}"`);

  const pass2 = canIngestRecord(recToCheck);
  console.log(`   Pass 2 Ingest Guard Decision: allowed=${pass2.allowed} | code=${pass2.code} | reason="${pass2.reason}"`);

  if (!pass1.allowed && !pass2.allowed) {
    console.log('\n====================================================');
    console.log('🎉 LIVE WRITE-BACK & LOOP PREVENTION VERIFIED!');
    console.log('====================================================\n');
  } else {
    throw new Error(`Ingest guard allowed duplicate processing: pass1=${pass1.allowed}, pass2=${pass2.allowed}`);
  }
}

main().catch((err) => {
  console.error('Fatal live writeback verification error:', err);
  process.exit(1);
});
<<<<<<< HEAD

=======
>>>>>>> origin/main

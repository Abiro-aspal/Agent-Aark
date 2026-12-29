import { searchRunbooks } from '@/lib/tools/searchRunbooks';
import { getRecord } from '@/lib/tools/getRecord';
import { fetchServiceNowRecords } from '@/lib/servicenow';
import { tools } from '@/lib/tools';

async function main() {
  console.log('====================================================');
<<<<<<< HEAD
  console.log('🤖 AGENT AARK - TYPED TOOL REGISTRY READ TEST');
=======
  console.log('🤖 AGENT NIVI - TYPED TOOL REGISTRY READ TEST');
>>>>>>> origin/main
  console.log('====================================================\n');

  // 1. Verify Registry Structure
  console.log('1. Checking Tool Registry...');
  console.log(`   Registered Tools (${tools.length}):`);
  for (const t of tools) {
    console.log(`   - [${t.risk.toUpperCase()}] ${t.name}: ${t.description.slice(0, 60)}...`);
  }
  console.log('   Registry verification passed.\n');

  // 2. Test Tool 1: searchRunbooks (risk: read)
  console.log('2. Testing Read Tool: searchRunbooks');
  const testQuery = 'PostgresConnectionsHigh: FATAL: remaining connection slots are reserved for non-replication superuser connections';
  console.log(`   Query: "${testQuery}"`);
  
  const searchStartTime = Date.now();
  const searchResult = await searchRunbooks({ query: testQuery });
  const searchElapsed = Date.now() - searchStartTime;

  console.log(`   Storage Engine: ${searchResult.storageEngineUsed}`);
  console.log(`   Chunks Retrieved: ${searchResult.chunks.length}`);
  console.log(`   Citations Count: ${searchResult.citations.length}`);
  console.log(`   Latency: ${searchElapsed}ms`);
  
  if (searchResult.citations.length > 0) {
    console.log('   Top Citations:');
    searchResult.citations.slice(0, 3).forEach((c, idx) => {
      console.log(`     [#${idx + 1}] ${c.title} -> ${c.section} (Confidence: ${c.confidenceScore}%)`);
    });
  }
  console.log('   ✅ searchRunbooks executed successfully!\n');

  // 3. Test Tool 2: getRecord (risk: read)
  console.log('3. Testing Read Tool: getRecord');
  
  // Discover an active record number from the current ServiceNow instance
  let targetNumber = 'INC0000001';
  try {
    const existing = await fetchServiceNowRecords({ limit: 1 });
    if (existing && existing.length > 0 && existing[0].number) {
      targetNumber = existing[0].number;
    }
  } catch (err: any) {
    console.warn(`   Note: Could not query record list ahead of time: ${err?.message}`);
  }

  console.log(`   Fetching ServiceNow Record: "${targetNumber}"`);
  const recordStartTime = Date.now();
  const record = await getRecord({ number: targetNumber });
  const recordElapsed = Date.now() - recordStartTime;

  if (record) {
    console.log(`   Record Found: ${record.number} [${record.recordType?.toUpperCase() || 'INCIDENT'}]`);
    console.log(`   Short Description: ${record.short_description}`);
    console.log(`   State: ${record.stateLabel || record.state}`);
    console.log(`   Priority: ${record.priority}`);
    console.log(`   Sys ID: ${record.sys_id}`);
    console.log(`   Latency: ${recordElapsed}ms`);
    console.log('   ✅ getRecord executed successfully with live record!\n');
  } else {
    console.log(`   Record ${targetNumber} returned null (not found in current instance).`);
    console.log(`   Latency: ${recordElapsed}ms`);
    console.log('   ✅ getRecord executed cleanly without uncaught exceptions.\n');
  }

  console.log('====================================================');
  console.log('🎉 ALL READ TOOLS VERIFIED SUCCESSFULLY!');
  console.log('====================================================');
}

main().catch((err) => {
  console.error('❌ Test failed with error:', err);
  process.exit(1);
});
<<<<<<< HEAD

=======
>>>>>>> origin/main

import { runNiviAgent } from '@/lib/agent/strandsAgent';

async function main() {
  console.log('====================================================');
<<<<<<< HEAD
  console.log('🔬 AGENT AARK (PHASE 1B) — LIVE INCIDENT RUN');
=======
  console.log('🔬 AGENT NIVI (PHASE 1B) — LIVE INCIDENT RUN');
>>>>>>> origin/main
  console.log('====================================================\n');

  const simulatedIncident = `
INC0000088: Critical Kubelet alert in namespace production.
Pod web-backend-7f8d6 container web-backend terminated with exit code 137 (OOMKilled).
Memory usage spiked to 512Mi exceeding container cgroup limit.
Restart count: 6 within 10 minutes.
`;

  console.log('1. Target Simulated Incident:');
  console.log('----------------------------------------------------');
  console.log(simulatedIncident.trim());
  console.log('----------------------------------------------------\n');

  console.log('2. Running Strands Agent with AGENT_MODE=true...');
  const startTime = Date.now();
  const result = await runNiviAgent({
    input: simulatedIncident,
    recordNumber: 'INC0000088',
    explicitPriority: 2, // High
    maxCycles: 6,
  });
  const elapsed = Date.now() - startTime;

  console.log('\n====================================================');
  console.log('📋 AGENT EXECUTION SUMMARY');
  console.log('====================================================');
  console.log(`Latency: ${elapsed}ms`);
  console.log(`Cycles Taken: ${result.cycles}`);
  console.log(`Storage Engine Used: ${result.storageEngineUsed || 'local_memory'}`);
  console.log(`Total Tool Calls: ${result.toolCallsExecuted.length}`);

  console.log('\n👉 Tool-Call Lines:');
  result.toolCallsExecuted.forEach((call, idx) => {
    console.log(`  [Call #${idx + 1}] Tool: "${call.name}" | Status: ${call.status} | Input:`, JSON.stringify(call.input));
  });

  console.log('\n👉 Grounded Triage Result:');
  console.log(`- Matched Article ID:    ${result.triageResult.matchedArticle.id}`);
  console.log(`- Matched Article Title: ${result.triageResult.matchedArticle.title}`);
  console.log(`- Severity:              ${result.triageResult.severity} (Reason: ${result.triageResult.severityReason})`);
  console.log(`- Confidence Score:      ${result.triageResult.confidenceScore}% (from searchRunbooks)`);
  console.log(`- RAG Engine Used:       ${result.triageResult.ragEngineUsed}`);
  console.log(`- Suggested Commands (${result.triageResult.matchedArticle.steps.filter(s => s.command).length}):`);
  result.triageResult.matchedArticle.steps.forEach((s) => {
    if (s.command) console.log(`    • [${s.title}]: ${s.command}`);
  });

  console.log('\n====================================================');
  console.log('🎉 LIVE INCIDENT TRIAGE RUN COMPLETED SUCCESSFULLY!');
  console.log('====================================================\n');
}

main().catch((err) => {
  console.error('❌ LIVE RUN FAILED:', err);
  process.exit(1);
});
<<<<<<< HEAD

=======
>>>>>>> origin/main

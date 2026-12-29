import { performance } from 'perf_hooks';
import { searchRunbooks } from '../src/lib/tools/searchRunbooks';
import { runNiviAgent } from '../src/lib/agent/strandsAgent';

async function main() {
  const query = 'High p99 API latency exceeding 1.5s SLO threshold on checkout gateway endpoints';

  console.log('--- Step 1: Hybrid Search + Embedding Latency ---');
  const t0 = performance.now();
  const searchRes = await searchRunbooks({ query });
  const t1 = performance.now();
  console.log(`searchRunbooks took: ${(t1 - t0).toFixed(0)} ms | Status: ${searchRes.embeddingStatus} | Chunks: ${searchRes.chunks.length}`);

  console.log('\n--- Step 2: Agent Execution Latency ---');
  const t2 = performance.now();
  const agentRes = await runNiviAgent({
    input: query,
    onProgress: (msg) => console.log(`  [Progress] ${(performance.now() - t2).toFixed(0)} ms: ${msg}`),
  });
  const t3 = performance.now();
  console.log(`runNiviAgent total took: ${(t3 - t2).toFixed(0)} ms | Cycles: ${agentRes.cycles} | Tool calls: ${agentRes.toolCallsExecuted.length}`);
  console.log(`Raw response length: ${(agentRes.rawAiResponse || '').length} chars`);
  console.log('Raw response preview:\n', (agentRes.rawAiResponse || '').slice(0, 400));
}

main().catch((err) => {
  console.error('Profile failed:', err);
  process.exit(1);
});

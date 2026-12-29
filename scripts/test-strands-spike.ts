import { createStrandsNemotronAgent, getNvidiaModelId, getNvidiaBaseUrl } from '@/lib/agent/strandsSpike';

async function main() {
  console.log('====================================================');
  console.log('🔬 AWS STRANDS AGENTS SDK — NVIDIA NEMOTRON SPIKE');
  console.log('====================================================\n');

  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    console.error('❌ ERROR: NVIDIA_API_KEY environment variable is missing.');
    console.error('Please set $env:NVIDIA_API_KEY before running this script in PowerShell:');
    console.error('  $env:NVIDIA_API_KEY="your-nvapi-key"; npx tsx scripts/test-strands-spike.ts\n');
    process.exit(1);
  }

  const modelId = getNvidiaModelId();
  const baseURL = getNvidiaBaseUrl();
  console.log(`Configuration:`);
  console.log(`- Base URL: ${baseURL}`);
  console.log(`- Model ID: ${modelId}`);
  console.log(`- API Key:  ${apiKey.slice(0, 10)}...[REDACTED]\n`);

  console.log('1. Initializing Strands Agent with OpenAI model provider (api: "chat")...');
  const { BeforeToolCallEvent, AfterToolCallEvent } = await import('@strands-agents/sdk');
  const { agent } = await createStrandsNemotronAgent({ printer: false });

  // Telemetry trackers
  const toolCalls: { name: string; input: unknown; result?: unknown; error?: string }[] = [];

  agent.addHook(BeforeToolCallEvent, async (event) => {
    console.log('\n[HOOK: BeforeToolCallEvent]');
    console.log(`👉 Tool Call Requested: "${event.toolUse.name}" (ID: ${event.toolUse.toolUseId})`);
    console.log(`👉 Arguments:`, JSON.stringify(event.toolUse.input, null, 2));
    toolCalls.push({
      name: event.toolUse.name,
      input: event.toolUse.input,
    });
  });

  agent.addHook(AfterToolCallEvent, async (event) => {
    console.log('\n[HOOK: AfterToolCallEvent]');
    console.log(`📥 Tool Call Completed: "${event.toolUse.name}"`);
    if (event.error) {
      console.log(`❌ Tool Error:`, event.error.message);
    } else {
      console.log(`📥 Result Content:`, JSON.stringify(event.result, null, 2));
    }

    const match = toolCalls.find((t) => t.name === event.toolUse.name && t.result === undefined);
    if (match) {
      match.result = event.result;
      if (event.error) match.error = event.error.message;
    }
  });

  // Sample incident payload: Kubernetes OOMKilled crashloop
  const sampleIncidentLog = `Kubelet alert: OOMKilled - Container web-backend in pod web-backend-7f8d6 terminated with exit code 137.
Restart count: 6 within 10 minutes in namespace production.
Memory usage spiked to 512Mi exceeding container limit.`;

  console.log('2. Sending sample incident payload to agent:');
  console.log('----------------------------------------------------');
  console.log(sampleIncidentLog);
  console.log('----------------------------------------------------\n');

  console.log('3. Invoking agent...');
  const startTime = Date.now();
  try {
    const result = await agent.invoke(sampleIncidentLog);
    const elapsed = Date.now() - startTime;

    console.log('\n====================================================');
    console.log('📋 SPIKE EXECUTION REPORT');
    console.log('====================================================');
    console.log(`Latency: ${elapsed}ms`);
    console.log(`Total Tool Calls Captured: ${toolCalls.length}`);

    toolCalls.forEach((tc, idx) => {
      console.log(`\nTool Call #${idx + 1}: ${tc.name}`);
      console.log(`Arguments: ${JSON.stringify(tc.input)}`);
      if (tc.result) {
        console.log(`Result: ${JSON.stringify(tc.result).slice(0, 200)}...`);
      }
      if (tc.error) {
        console.log(`Error: ${tc.error}`);
      }
    });

    console.log('\n----------------------------------------------------');
    console.log('🤖 FINAL AGENT ANSWER:');
    console.log('----------------------------------------------------');
    console.log(result.toString());
    console.log('----------------------------------------------------\n');

    if (toolCalls.length > 0) {
      console.log('🎉 SUCCESS: Strands Agent with NVIDIA Nemotron successfully executed tool calling!');
    } else {
      console.log('⚠️ NOTE: The model responded directly without calling the searchRunbooks tool.');
    }
  } catch (error: any) {
    const elapsed = Date.now() - startTime;
    console.error('\n====================================================');
    console.error('❌ SPIKE EXECUTION FAILED');
    console.error('====================================================');
    console.error(`Latency before failure: ${elapsed}ms`);
    console.error(`Error Type: ${error?.constructor?.name || typeof error}`);
    console.error(`Message: ${error?.message || error}`);
    if (error?.status) console.error(`HTTP Status: ${error.status}`);
    if (error?.response?.data) {
      console.error(`Response Data:`, JSON.stringify(error.response.data, null, 2));
    }
    if (error?.cause) console.error(`Cause:`, error.cause);
    if (error?.stack) console.error(`Stack:\n${error.stack}`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal unhandled rejection:', err);
  process.exit(1);
});

import fs from 'fs';
import path from 'path';
import { createNiviAgent } from '../src/lib/agent/strandsAgent';

async function main() {
  console.log('[Recorder] Initializing AGENT AARK...');
  const { agent } = await createNiviAgent({ recordType: 'free_text' });

  console.log('[Recorder] Calling agent.stream("What is error 404")...');
  const stream = await agent.stream('What is error 404');

  const events: any[] = [];
  let agentResult: any = null;

  for await (const chunk of stream) {
    // Record serialized event (omitting any non-serializable cyclic objects)
    const eventType = chunk.type;
    console.log(`[Recorder] Received event: ${eventType}`);

    try {
      if (eventType === 'agentResultEvent') {
        agentResult = (chunk as any).result;
      }
      events.push(JSON.parse(JSON.stringify(chunk)));
    } catch (err) {
      console.warn(`[Recorder] Could not stringify event ${eventType}:`, err);
    }
  }

  const fixtureDir = path.join(process.cwd(), 'tests', 'fixtures');
  if (!fs.existsSync(fixtureDir)) {
    fs.mkdirSync(fixtureDir, { recursive: true });
  }

  const fixturePath = path.join(fixtureDir, 'real-sdk-stream.json');
  fs.writeFileSync(fixturePath, JSON.stringify(events, null, 2), 'utf-8');
  console.log(`[Recorder] Saved ${events.length} events to ${fixturePath}`);

  if (agentResult) {
    console.log('[Recorder] AgentResult stopReason:', agentResult.stopReason);
    console.log('[Recorder] AgentResult lastMessage role:', agentResult.lastMessage?.role);
    const content = agentResult.lastMessage?.content;
    console.log('[Recorder] AgentResult lastMessage content type:', Array.isArray(content) ? 'array' : typeof content);
    if (Array.isArray(content)) {
      console.log('[Recorder] Content blocks:', content.map((c: any) => ({ type: c.type, textLength: c.text?.length })));
      const fullText = content.map((c: any) => c.text || '').join('');
      console.log('[Recorder] Extracted text snippet (first 200 chars):', fullText.slice(0, 200));
    }
  } else {
    console.warn('[Recorder] No AgentResult found in stream!');
  }
}

main().catch((err) => {
  console.error('[Recorder Error]:', err);
  process.exit(1);
});


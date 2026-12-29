import { createNiviAgent } from '../src/lib/agent/strandsAgent';

async function test() {
  const { agent } = await createNiviAgent({
    recordType: 'free_text',
  });

  console.log('Sending query to agent.stream...');
  const stream = await agent.stream('What is error 404 and how do I troubleshoot it?');
  let accumulated = '';
  for await (const chunk of stream) {
    if (chunk.type === 'modelStreamUpdateEvent' && (chunk as any).event?.type === 'modelContentBlockDeltaEvent') {
      const delta = (chunk as any).event.delta;
      if (delta?.type === 'textDelta' && delta.text) {
        accumulated += delta.text;
      }
    } else if (chunk.type === 'contentBlockEvent' && (chunk as any).contentBlock?.text) {
      if (!accumulated) accumulated += (chunk as any).contentBlock.text;
    }
  }

  console.log('\n--- Accumulated Response ---');
  console.log(accumulated);
}

test().catch(console.error);

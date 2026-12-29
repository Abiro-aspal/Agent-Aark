import { createNiviAgent } from '../src/lib/agent/strandsAgent';

async function test() {
  const { agent } = await createNiviAgent({
    recordType: 'free_text',
  });

  const query = 'What is error 404?';
  console.log('Sending query:', query);
  const stream = await agent.stream(query);
  let text = '';
  for await (const chunk of stream) {
    if (chunk.type === 'modelStreamUpdateEvent' && (chunk as any).event?.type === 'modelContentBlockDeltaEvent') {
      const delta = (chunk as any).event.delta;
      if (delta?.type === 'textDelta' && delta.text) {
        text += delta.text;
      }
    }
  }

  console.log('Response length:', text.length);
  console.log('Response:\n', text);
}

test().catch(console.error);

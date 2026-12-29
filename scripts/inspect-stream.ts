import { createNiviAgent } from '../src/lib/agent/strandsAgent';

async function test() {
  const { agent } = await createNiviAgent({
    recordType: 'free_text',
  });

  console.log('Sending query to agent.stream...');
  const stream = await agent.stream('What is error 404?');
  let chunkIdx = 0;
  for await (const chunk of stream) {
    chunkIdx++;
    console.log(`Chunk #${chunkIdx}:`, Object.keys(chunk), JSON.stringify(chunk).slice(0, 200));
  }
}

test().catch(console.error);

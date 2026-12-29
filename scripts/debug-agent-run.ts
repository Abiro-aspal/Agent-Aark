import { runNiviAgent } from '../src/lib/agent/strandsAgent';

async function test() {
  const query = 'What is error 404?';
  console.log('Query:', query);
  const result = await runNiviAgent({
    input: query,
  });

  console.log('--- rawAiResponse (first 600 chars) ---');
  console.log(result.rawAiResponse.slice(0, 600));

  console.log('\n--- triageResult ---');
  console.log('Title:     ', result.triageResult.matchedArticle.title);
  console.log('Root Cause:', result.triageResult.matchedArticle.rootCause);
  console.log('Steps count:', result.triageResult.matchedArticle.steps.length);
  console.log('Steps:     ', result.triageResult.matchedArticle.steps);
}

test().catch(console.error);

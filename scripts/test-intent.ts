import { parseDeterministicIntent } from '../src/lib/agent/policy';

const inputs = [
  'Create an incident',
  'create an incident',
  'Create an incident based on the error code I given',
  'create an incident for this',
  'create incident',
];

for (const input of inputs) {
  const result = parseDeterministicIntent(input);
  console.log(`Input: "${input}" => Intent: "${result.intent}", targetRecord: "${result.targetRecord}"`);
}

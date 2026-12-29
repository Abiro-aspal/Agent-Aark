import { getRecord } from '../src/lib/tools/getRecord';
import { resolveIncident } from '../src/lib/tools/resolveIncident';

async function main() {
  console.log('1. Fetching INC0010035 current state...');
  const current = await getRecord({ number: 'INC0010035' });
  console.log('Current state:', current?.state, current?.stateLabel);

  console.log('2. Resolving INC0010035 via resolveIncident with chat_user:operator...');
  const res = await resolveIncident(
    {
      number: 'INC0010035',
      close_code: 'Solution provided',
      close_notes: 'Resolution verified by operator via chat command',
    },
    'chat_user:operator'
  );
  console.log('Resolved output:', res);

  console.log('3. Verifying read-back from ServiceNow...');
  const after = await getRecord({ number: 'INC0010035' });
  console.log('Final state in ServiceNow:', after?.state, after?.stateLabel);
  console.log('Final close_notes:', after?.close_notes);
}

main().catch(console.error);

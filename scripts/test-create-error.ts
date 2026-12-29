import { createIncidentLifecycle } from '../src/lib/servicenow/lifecycle';

async function testCreate() {
  try {
    const res = await createIncidentLifecycle({
      title: 'Operational Alert',
      symptoms: 'Create an incident',
      severity: 'P2 - HIGH',
      assignmentGroup: 'Service Desk',
      isUngrounded: true,
      rootCause: 'Not determined from runbooks; requires further investigation',
      runbookId: undefined,
      runId: 'test_run_' + Date.now(),
    });
    console.log('SUCCESS:', res.incident.number);
  } catch (err: any) {
    console.error('ERROR THROWN BY createIncidentLifecycle:');
    console.error(err);
  }
}

testCreate();

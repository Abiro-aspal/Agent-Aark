import { getRecord } from '../src/lib/tools/getRecord';

async function main() {
  const nginxPayload = `Please triage the following error log / stack trace snippet:
2026/10/19 14:22:01 [error] 14202#14202: *89123 SSL_do_handshake() failed (SSL: error:14094410:SSL routines:ssl3_read_bytes:sslv3 alert handshake failure: SSL alert number 40) while SSL handshaking, client: 10.0.1.45, server: api.internal.enterprise.com, request: "POST /v1/checkout HTTP/2.0"
create an incident for this issue`;

  console.log('Sending request to /api/triage with wrapped UI format...');
  const res = await fetch('http://localhost:3000/api/triage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      input: nginxPayload,
      stream: false,
      recordContext: {},
    }),
  });

  const data = await res.json();
  console.log('Response from /api/triage:');
  console.log(JSON.stringify(data, null, 2));

  const incNumber = data.recordNumber;
  if (!incNumber) {
    throw new Error('No recordNumber returned in response!');
  }

  console.log(`\nReading back ticket ${incNumber} directly from ServiceNow...`);
  const live = await getRecord({ number: incNumber });
  if (!live) {
    throw new Error(`Record ${incNumber} not found in ServiceNow!`);
  }

  console.log('============================================================');
  console.log('SERVICENOW TICKET EVIDENCE: UNGROUNDED NGINX SSL INCIDENT');
  console.log('============================================================');
  console.log(`Number:           ${live.number}`);
  console.log(`Sys ID:           ${live.sys_id}`);
  console.log(`State:            ${live.state} (${live.stateLabel || 'In Progress'})`);
  console.log(`Priority:         ${live.priority}`);
  console.log(`Assignment Group: ${live.assignment_group_name || live.assignment_group}`);
  console.log(`Short Description:\n${live.short_description}`);
  console.log(`\nDescription:\n${live.description}`);
  console.log(`\nClose Code:       "${live.close_code}"`);
  console.log(`Close Notes:      "${live.close_notes}"`);
  console.log('============================================================');
}

main().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});

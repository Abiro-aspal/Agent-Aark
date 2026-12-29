async function test() {
  const instanceUrl = (process.env.SERVICENOW_INSTANCE_URL || 'https://dev336990.service-now.com').replace(/\/+$/, '');
  const user = process.env.SERVICENOW_USERNAME || 'admin';
  const pass = process.env.SERVICENOW_PASSWORD || '';
  const url = instanceUrl + '/api/now/table/incident?sysparm_limit=1&sysparm_fields=number';
  const res = await fetch(url, {
    headers: {
      'Authorization': 'Basic ' + Buffer.from(user + ':' + pass).toString('base64'),
      'Accept': 'application/json'
    }
  });
  console.log('Status with Basic Auth:', res.status);
  const data = await res.json();
  console.log('Result:', data?.result?.[0]);
}

test().catch(console.error);

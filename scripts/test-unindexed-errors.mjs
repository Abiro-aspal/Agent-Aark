// Uses Node native fetch

const testCases = [
  {
    name: '1. Exit Code 139 (SIGSEGV Segmentation Fault)',
    payload: 'Process terminated with exit code 139. Kernel log: segfault at 7f8b2c001000 ip 00007f8b2c004120 sp 00007ffe34a21100 error 4 in libnative.so',
    expectedType: 'Kernel/Memory Core Dump'
  },
  {
    name: '2. Kubernetes ImagePullBackOff / ErrImagePull',
    payload: 'Failed to pull image "registry.enterprise.internal/core/auth-service:v3.2.1": rpc error: code = NotFound desc = failed to pull and unpack image: repository not found. Pod status: ImagePullBackOff',
    expectedType: 'Container Registry / K8s Deployment'
  },
  {
    name: '3. ECONNREFUSED to PostgreSQL Port 5432',
    payload: 'Error: connect ECONNREFUSED 10.0.4.15:5432 at TCPConnectWrap.afterConnect [as oncomplete] (net.js:1146:16). Database connection failed.',
    expectedType: 'Network / DB Listener'
  },
  {
    name: '4. Oracle ORA-01034 (ORACLE not available)',
    payload: 'ORA-01034: ORACLE not available\nORA-27101: shared memory realm does not exist\nLinux-x86_64 Error: 2: No such file or directory. Connection to PROD_FINANCE dropped.',
    expectedType: 'Database Instance State'
  },
  {
    name: '5. HTTP 502 Bad Gateway (Upstream Connection Dropped)',
    payload: 'HTTP 502 Bad Gateway: [error] 1421#1421: *89412 connect() failed (111: Connection refused) while connecting to upstream, client: 192.168.1.104, server: api.enterprise.com, upstream: "http://10.244.2.89:8080/v1/checkout"',
    expectedType: 'Reverse Proxy / Web Gateway'
  },
  {
    name: '6. Redis -BUSY Script Error',
    payload: 'ReplyError: -BUSY Redis is busy running a script. You can only call SCRIPT KILL or SHUTDOWN NOSAVE. Cluster node 10.0.12.44:6379 under heavy Lua script lock.',
    expectedType: 'Cache / In-Memory Lock'
  },
  {
    name: '7. AWS ThrottlingException / Rate Exceeded',
    payload: 'botocore.exceptions.ClientError: An error occurred (ThrottlingException) when calling the DescribeInstances operation: Rate exceeded. EC2 auto-scaler failing to poll fleet state.',
    expectedType: 'Cloud API Rate Limiting'
  },
  {
    name: '8. Kubernetes NodeDiskPressure',
    payload: 'Event: NodeDiskPressure on ip-10-0-32-112.ec2.internal. Condition: DiskPressure is True. Kubelet eviction manager preparing to evict non-critical QoS pods.',
    expectedType: 'Infrastructure Node Alert'
  }
];

async function runTest(tc) {
  console.log(`\n========================================================================`);
  console.log(`RUNNING TEST: ${tc.name}`);
  console.log(`Payload: "${tc.payload.slice(0, 90)}..."`);
  console.log(`========================================================================`);

  const startTime = Date.now();
  const res = await fetch('http://localhost:3000/api/triage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ input: tc.payload, stream: true })
  });

  if (!res.ok) {
    console.error(`HTTP error: ${res.status}`);
    return;
  }

  const text = await res.text();
  const lines = text.split('\n');

  const events = [];
  let currentEvent = null;

  for (const line of lines) {
    if (line.startsWith('event: ')) {
      currentEvent = line.replace('event: ', '').trim();
    } else if (line.startsWith('data: ') && currentEvent) {
      try {
        const data = JSON.parse(line.replace('data: ', '').trim());
        events.push({ event: currentEvent, data });
      } catch (e) { }
    }
  }

  const duration = Date.now() - startTime;
  console.log(`Total Turnaround Time: ${duration}ms`);
  console.log(`Events Received: ${events.map(e => e.event).join(' -> ')}`);

  // Analyze the steps
  const rejections = events.filter(e => e.event === 'rejection');
  const statuses = events.filter(e => e.event === 'status');
  const rag = events.find(e => e.event === 'rag');
  const triageComplete = events.find(e => e.event === 'triage_complete');
  const reasonings = events.filter(e => e.event === 'reasoning');

  if (rejections.length > 0) {
    console.log(`❌ REJECTED! Data:`, JSON.stringify(rejections[0].data, null, 2));
    return { name: tc.name, status: 'REJECTED', details: rejections[0].data };
  }

  console.log(`\n--- STEP ANALYSIS ---`);
  console.log(`Step 1 (Perimeter Guardrail): PASSED (Diagnostic signal verified)`);

  if (statuses.length > 0) {
    statuses.forEach((s, idx) => {
      console.log(`Step ${idx + 2} (Status): ${s.data.message}`);
    });
  }

  if (rag) {
    console.log(`Step RAG Retrieval: Storage Engine = ${rag.data.storageEngine}`);
    console.log(`Retrieved ${rag.data.citations?.length || 0} grounding citations:`);
    rag.data.citations?.forEach((c, idx) => {
      console.log(`  [${idx + 1}] ${c.title} > ${c.section} (Score: ${c.confidenceScore}%)`);
    });
  }

  if (reasonings.length > 0) {
    const fullReasoning = reasonings.map(r => r.data.text).join('');
    console.log(`\nLLM Reasoning Length: ${fullReasoning.length} chars`);
    console.log(`Sample Reasoning: "${fullReasoning.slice(0, 150).replace(/\n/g, ' ')}..."`);
  }

  if (triageComplete) {
    const tr = triageComplete.data.triageResult;
    console.log(`\nStep Final (Triage Result):`);
    console.log(`- Matched Error Code: ${tr.matchedErrorCode}`);
    console.log(`- Title: ${tr.matchedArticle.title}`);
    console.log(`- Severity: ${tr.severity} (${tr.severityReason})`);
    console.log(`- Category: ${tr.matchedArticle.category}`);
    console.log(`- Escalation Team: ${tr.matchedArticle.escalationPath}`);
    console.log(`- AI Generated: ${tr.isAiGenerated} (Model: ${tr.modelUsed})`);
    console.log(`- Remediation Steps Generated: ${tr.matchedArticle.steps.length}`);
    tr.matchedArticle.steps.forEach(s => {
      console.log(`    Step ${s.stepNumber}: ${s.title}`);
      if (s.command) console.log(`      Command: \`${s.command}\``);
    });
    console.log(`- Ticket Draft ID: ${tr.ticketDraft?.ticketId}`);
    console.log(`- RAG Sources Grounded: ${tr.retrievedSources?.length || 0}`);
  }

  return { name: tc.name, status: 'SUCCESS', triage: triageComplete?.data?.triageResult };
}

async function main() {
  console.log(`========================================================================`);
  console.log(`STARTING UNINDEXED ERROR CODES AUDIT & PIPELINE PATH ANALYSIS`);
  console.log(`========================================================================`);

  const results = [];
  for (const tc of testCases) {
    const res = await runTest(tc);
    results.push(res);
  }

  console.log(`\n========================================================================`);
  console.log(`SUMMARY OF UNINDEXED ERROR CODE TRIAGE AUDIT`);
  console.log(`========================================================================`);
  results.forEach(r => {
    console.log(`${r.status === 'SUCCESS' ? '✅' : '❌'} ${r.name}: ${r.status}`);
  });
}

main().catch(console.error);

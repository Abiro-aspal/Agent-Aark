import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDeterministicIntent } from '../src/lib/agent/policy';

test('parseDeterministicIntent: Hardened Multi-line & Payload Boundary Rules', () => {
  // Case 1: A log line containing "resolve INC0010001" does not trigger resolve
  const logWithResolve = `2026-10-20 01:23:45.678 [worker-3] ERROR com.app.Service - failed to resolve INC0010001: connection timeout to backend`;
  const res1 = parseDeterministicIntent(logWithResolve);
  assert.equal(res1.intent, 'none', 'Log line containing "resolve INC0010001" must NOT trigger resolve');

  // Multi-line log containing "resolve INC0010001"
  const multiLineLog = `2026-10-20 01:23:45 ERROR [main] Could not resolve INC0010001 from cache\njava.net.UnknownHostException: cache.local\n  at com.service.lookup(Service.java:123)`;
  const res1Multi = parseDeterministicIntent(multiLineLog);
  assert.equal(res1Multi.intent, 'none', 'Multi-line log containing resolve in previous lines must NOT trigger resolve');

  // Case 2: A pasted ticket containing "close this incident" does not trigger close
  const pastedTicket = `Number: INC0010042\nShort description: close this incident when user confirms\nCategory: Network\nState: In Progress`;
  const res2 = parseDeterministicIntent(pastedTicket);
  assert.equal(res2.intent, 'none', 'Pasted ticket containing "close this incident" in description must NOT trigger close');

  // Single-line pasted ticket attribute
  const singleLinePasted = `Short description: close this incident immediately`;
  const res2Single = parseDeterministicIntent(singleLinePasted);
  assert.equal(res2Single.intent, 'none', 'Single-line pasted ticket header must NOT trigger close');

  // Case 3: A log followed by a final line "create an incident for this issue" DOES trigger create
  const logWithCreateCommand = `2026-10-20 02:00:10 [ALERT] Memory cgroup out of memory: Killed process 4118 (java)\ncreate an incident for this issue`;
  const res3 = parseDeterministicIntent(logWithCreateCommand);
  assert.equal(res3.intent, 'create', 'Log followed by final line "create an incident for this issue" MUST trigger create');
  assert.equal(res3.targetRecord, undefined, 'Created ticket should not bind prior record numbers unless explicitly targeted');

  // Case 4: Exact wrapped UI format with error log snippet and create command
  const wrappedUiCreate = `Please triage the following error log / stack trace snippet:

2026-10-20 02:15:33 [ERROR] upstream connect error or disconnect/reset before headers. reset reason: connection termination
POST /api/v1/payments HTTP/1.1 -> 503 Service Unavailable

create an incident for this issue`;

  const res4 = parseDeterministicIntent(wrappedUiCreate);
  assert.equal(res4.intent, 'create', 'Wrapped UI format ending with create command MUST trigger create');

  // Case 5: Over 200 character single line payload is rejected from carrying command
  const longSnippet = 'A'.repeat(205);
  const res5 = parseDeterministicIntent(longSnippet);
  assert.equal(res5.intent, 'none', 'Payload > 200 chars must not carry a command');

  // Case 6: Legitimate explicit user commands
  assert.equal(parseDeterministicIntent('resolve INC0010015').intent, 'resolve');
  assert.equal(parseDeterministicIntent('resolve INC0010015').targetRecord, 'INC0010015');
  assert.equal(parseDeterministicIntent('close INC0010099').intent, 'close');
  assert.equal(parseDeterministicIntent('close INC0010099').targetRecord, 'INC0010099');
  assert.equal(parseDeterministicIntent('Create an incident for DB pool exhaustion and resolve it').intent, 'create');
  assert.equal(parseDeterministicIntent('Create an incident for DB pool exhaustion and resolve it').compoundResolve, true);

  // Case 7: Task and RITM creation commands
  const taskRes1 = parseDeterministicIntent('Please create a Task');
  assert.equal(taskRes1.intent, 'create');
  assert.equal(taskRes1.requestedRecordType, 'sctask');

  const taskRes2 = parseDeterministicIntent('Create an SCTASK for rotating SSL certificate');
  assert.equal(taskRes2.intent, 'create');
  assert.equal(taskRes2.requestedRecordType, 'sctask');

  const ritmRes = parseDeterministicIntent('Create a RITM for database read replica');
  assert.equal(ritmRes.intent, 'create');
  assert.equal(ritmRes.requestedRecordType, 'ritm');
});

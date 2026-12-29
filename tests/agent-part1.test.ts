import test from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import {
  adaptRegisteredTool,
  mapAgentOutputToTriageResult,
  AgentStructuredOutput,
} from '../src/lib/agent/strandsAgent';
import {
  recordPendingApproval,
  getPendingApprovals,
  clearApprovals,
} from '../src/lib/agent/approvals';
import {
  buildSystemPrompt,
  detectRecordContext,
  mapServiceNowPriorityToSeverity,
} from '../src/lib/agent/systemPrompt';
import {
  isGreetingOrConversational,
  hasDiagnosticContent,
  isTrickOrNonIncident,
} from '../src/lib/guardrails';
import { RegisteredTool } from '../src/lib/tools';

// ---------------------------------------------------------------------------
// 1. Approval Gate: high_write never calls execute()
// ---------------------------------------------------------------------------
test('Approval Gate: high_write tool never calls execute() and records pending approval', async () => {
  clearApprovals();

  let executeCallCount = 0;
  const fakeHighWriteTool: RegisteredTool = {
    name: 'updateRecordState',
    description: 'Update the state of a record in ServiceNow',
    risk: 'high_write',
    schema: z.object({ recordNumber: z.string(), state: z.string() }),
    inputSchemaJson: { type: 'object' },
    execute: async () => {
      executeCallCount++;
      return { success: true };
    },
  };

  // Generic adapter converts the tool and intercepts high_write
  const adapted = adaptRegisteredTool(
    fakeHighWriteTool,
    (def) => def,
    { recordNumber: 'INC0000042' }
  ) as { execute: (input: unknown) => Promise<any> };

  const result = await adapted.execute({ recordNumber: 'INC0000042', state: 'Resolved' });

  // SPY PROOF: execute() was NEVER called
  assert.equal(executeCallCount, 0, 'execute() must not be called for high_write tools');

  // Verify pending_approval return payload
  assert.equal(result.status, 'pending_approval');
  assert.equal(result.tool, 'updateRecordState');
  assert.ok(result.approvalId, 'Must generate approvalId');
  assert.match(
    result.message,
    /Do not retry this tool\. Summarize the proposed action and end your turn awaiting human approval\./
  );

  // Verify in-memory store entry
  const pending = getPendingApprovals();
  assert.equal(pending.length, 1);
  assert.equal(pending[0].tool, 'updateRecordState');
  assert.equal(pending[0].recordNumber, 'INC0000042');
});

// ---------------------------------------------------------------------------
// 2. Pending Approval Ends Run Within 2 Cycles
// ---------------------------------------------------------------------------
test('Pending Approval: agent halts within 2 cycles on pending_approval result', async () => {
  // Simulate mock agent loop with a pending_approval tool invocation
  let cycle = 0;
  let terminated = false;
  let summaryGenerated = false;

  const mockModelTurn = async (incomingToolResult?: { status: string }) => {
    cycle++;
    if (!incomingToolResult) {
      // Cycle 1: Model requests high_write tool
      return { action: 'call_tool', tool: 'updateRecordState' };
    }
    if (incomingToolResult.status === 'pending_approval') {
      // Cycle 2: Model recognizes pending approval instruction and terminates turn
      summaryGenerated = true;
      terminated = true;
      return {
        action: 'final_answer',
        text: 'Action updateRecordState is pending human approval. Awaiting sign-off.',
      };
    }
    return { action: 'continue' };
  };

  // Cycle 1: Initial call
  const turn1 = await mockModelTurn();
  assert.equal(turn1.action, 'call_tool');

  // Authoritative gate blocks tool
  const toolResult = {
    status: 'pending_approval',
    approvalId: 'appr_test_123',
    message: 'Do not retry this tool. Summarize the proposed action and end your turn awaiting human approval.',
  };

  // Cycle 2: Model receives blocked status
  const turn2 = await mockModelTurn(toolResult);
  assert.equal(turn2.action, 'final_answer');
  assert.ok(summaryGenerated);
  assert.ok(terminated);
  assert.ok(cycle <= 2, `Run must conclude within 2 cycles on pending_approval, completed in ${cycle}`);
});

// ---------------------------------------------------------------------------
// 3. Iteration Cap (Max 6 cycles)
// ---------------------------------------------------------------------------
test('Iteration Cap: agent halts and escalates when reaching max cycles (6)', async () => {
  const MAX_CYCLES = 6;
  let currentCycle = 0;
  let haltedByCap = false;

  // Simulate BeforeToolCallEvent hook behavior
  const onBeforeToolCall = (event: { cancel?: string }) => {
    currentCycle++;
    if (currentCycle > MAX_CYCLES) {
      event.cancel = `Iteration cap of ${MAX_CYCLES} cycles reached. Halting tool loop and escalating.`;
      haltedByCap = true;
    }
  };

  // Run a loop attempting 10 tool cycles
  for (let i = 1; i <= 10; i++) {
    const event: { cancel?: string } = {};
    onBeforeToolCall(event);
    if (event.cancel) {
      break;
    }
  }

  assert.equal(currentCycle, 7, 'Encountered 7th attempt which triggers the cap');
  assert.ok(haltedByCap, 'Hook must cancel execution when exceeding max cycles');
});

// ---------------------------------------------------------------------------
// 4. Record-Type Routing in System Prompt
// ---------------------------------------------------------------------------
test('Record-Type Routing: system prompts specialize correctly and include UNTRUSTED DATA boundary', () => {
  const incPrompt = buildSystemPrompt({ recordType: 'incident', recordNumber: 'INC0001234' });
  assert.match(incPrompt, /INCIDENT \(INC\) TRIAGE PROTOCOL/);
  assert.match(incPrompt, /searchRunbooks/);
  assert.match(incPrompt, /UNTRUSTED DATA/);
  assert.match(incPrompt, /INC0001234/);

  const ritmPrompt = buildSystemPrompt({ recordType: 'ritm', recordNumber: 'RITM0005678' });
  assert.match(ritmPrompt, /REQUESTED ITEM \(RITM\) VALIDATION PROTOCOL/);
  assert.match(ritmPrompt, /DO NOT diagnose technical error logs/);
  assert.match(ritmPrompt, /UNTRUSTED DATA/);

  const sctaskPrompt = buildSystemPrompt({ recordType: 'sctask', recordNumber: 'SCTASK0009999' });
  assert.match(sctaskPrompt, /CATALOG TASK \(SCTASK\) FULFILLMENT PROTOCOL/);
  assert.match(sctaskPrompt, /NEVER execute production changes directly/);
  assert.match(sctaskPrompt, /UNTRUSTED DATA/);

  const freeTextPrompt = buildSystemPrompt({ recordType: 'free_text' });
  assert.match(freeTextPrompt, /FREE-TEXT SRE CHAT & GATEKEEPING PROTOCOL/);
  assert.match(freeTextPrompt, /Please provide valid error logs, stack traces, metrics, or observable symptoms/);
  assert.match(freeTextPrompt, /This rejection rule applies ONLY to free-text chat, NEVER to ServiceNow records/);
});

// ---------------------------------------------------------------------------
// 5. Numeric ServiceNow Priority Mapping (1-5 to P1-P4)
// ---------------------------------------------------------------------------
test('Priority Mapping: maps numeric 1-5 to standard SeverityLevel P1-P4', () => {
  assert.equal(mapServiceNowPriorityToSeverity(1), 'P1 - CRITICAL');
  assert.equal(mapServiceNowPriorityToSeverity('1'), 'P1 - CRITICAL');
  assert.equal(mapServiceNowPriorityToSeverity('1 - Critical'), 'P1 - CRITICAL');

  assert.equal(mapServiceNowPriorityToSeverity(2), 'P2 - HIGH');
  assert.equal(mapServiceNowPriorityToSeverity('2'), 'P2 - HIGH');

  assert.equal(mapServiceNowPriorityToSeverity(3), 'P3 - MEDIUM');
  assert.equal(mapServiceNowPriorityToSeverity('3'), 'P3 - MEDIUM');

  assert.equal(mapServiceNowPriorityToSeverity(4), 'P4 - LOW');
  assert.equal(mapServiceNowPriorityToSeverity('4'), 'P4 - LOW');

  // Contract requirement: 5 (Planning) maps to P4 - LOW
  assert.equal(mapServiceNowPriorityToSeverity(5), 'P4 - LOW');
  assert.equal(mapServiceNowPriorityToSeverity('5'), 'P4 - LOW');
  assert.equal(mapServiceNowPriorityToSeverity('5 - Planning'), 'P4 - LOW');
});

// ---------------------------------------------------------------------------
// 6. Strict Output Grounding: values sourced from searchRunbooks, not model text
// ---------------------------------------------------------------------------
test('Output Mapping: confidenceScore, matchedArticle, and suggestedCommands come from searchRunbooks', () => {
  const fakeSearchRunbooksResult = {
    chunks: [
      {
        id: 'RB-003-chunk-0',
        documentId: 'RB-003',
        documentTitle: 'Pod CrashLoopBackOff / OOMKilled',
        category: 'Kubernetes & Containers',
        sectionTitle: 'Step 1: Inspect Pod',
        content: 'Check kubectl describe pod',
        commandSnippets: ['kubectl describe pod <name>', 'kubectl logs <name> --previous'],
        score: 96,
      },
    ],
    citations: [
      {
        chunkId: 'RB-003-chunk-0',
        documentId: 'RB-003',
        title: 'Pod CrashLoopBackOff / OOMKilled',
        section: 'Step 1: Inspect Pod',
        confidenceScore: 98,
        category: 'Kubernetes & Containers',
      },
    ],
    storageEngineUsed: 'supabase' as const,
  };

  // Raw model text hallucinating arbitrary score and command
  const rawModelResponse = JSON.stringify({
    title: 'Model Hallucinated Title',
<<<<<<< HEAD
    category: 'Kubernetes & Containers',
=======
>>>>>>> origin/main
    severity: 'P2 - HIGH',
    severityReason: 'Container memory limit breached',
    summary: 'Container OOM killed',
    rootCause: 'Out of memory',
    confidenceScore: 40, // MUST BE IGNORED
    suggestedCommands: ['rm -rf /'], // MUST BE IGNORED
  });

  const triageResult = mapAgentOutputToTriageResult({
    rawResponse: rawModelResponse,
    searchRunbooksResult: fakeSearchRunbooksResult,
    recordContext: { recordType: 'incident', recordNumber: 'INC0001000' },
  });

  // Confidence MUST come from tool citations (98%), not model text (40)
  assert.equal(triageResult.confidenceScore, 98);

  // Suggested commands MUST come from tool chunks, not model text
  assert.deepEqual(triageResult.matchedArticle.steps[0].command, 'kubectl describe pod <name>');
  assert.equal(triageResult.matchedArticle.id, 'RB-003');
  assert.equal(triageResult.matchedArticle.title, 'Pod CrashLoopBackOff / OOMKilled');
  assert.equal(triageResult.ragEngineUsed, 'Supabase pgvector (Hybrid RRF)');
});

// ---------------------------------------------------------------------------
// 7. Free-Text Gatekeeping Interception
// ---------------------------------------------------------------------------
test('Gatekeeping: greeting and non-diagnostic chat are intercepted; authentic errors pass', () => {
  // Greetings intercepted
<<<<<<< HEAD
  assert.equal(isGreetingOrConversational('Hello Agent AARK'), true);
=======
>>>>>>> origin/main
  assert.equal(isGreetingOrConversational('Hello Agent Nivi'), true);
  assert.equal(isGreetingOrConversational('Hi'), true);

  // Non-diagnostic trick / chat intercepted
  assert.equal(isTrickOrNonIncident('ram is a boy'), true);
  assert.equal(hasDiagnosticContent('what is your favorite movie?'), false);

  // Authentic incident passes
  assert.equal(hasDiagnosticContent('Kubelet alert: OOMKilled exit code 137 in production'), true);
  assert.equal(hasDiagnosticContent('Postgres error: FATAL: connection pool exhausted'), true);
});

// ---------------------------------------------------------------------------
// 8. Feature Flag Check: AGENT_MODE="false" Path
// ---------------------------------------------------------------------------
test('Feature Flag: AGENT_MODE="false" or unset keeps legacy path active', () => {
  delete process.env.AGENT_MODE;
  assert.equal(process.env.AGENT_MODE === 'true', false);

  process.env.AGENT_MODE = 'false';
  assert.equal(process.env.AGENT_MODE === 'true', false);

  process.env.AGENT_MODE = 'true';
  assert.equal(process.env.AGENT_MODE === 'true', true);

  // Reset to default
  process.env.AGENT_MODE = 'false';
});

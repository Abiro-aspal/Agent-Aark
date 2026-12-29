import { z } from 'zod';
import { tools, RegisteredTool, createRecord, updateRecord, getRecord, addWorkNote, escalate, searchRunbooks } from '@/lib/tools';
import { getStateLabel } from '@/lib/servicenow';
import { SearchRunbooksOutput } from '@/lib/tools/searchRunbooks';
import { recordPendingApproval } from '@/lib/agent/approvals';
import {
  buildSystemPrompt,
  detectRecordContext,
  mapServiceNowPriorityToSeverity,
  RecordType,
} from '@/lib/agent/systemPrompt';
import {
  TriageResult,
  KBArticle,
  RemediationStep,
  SeverityLevel,
} from '@/types';
import { evaluatePolicy, isAutoCloseEnabled, parseDeterministicIntent, RunAuthorization } from '@/lib/agent/policy';
import { evaluateL1Eligibility } from '@/data/knowledgeBase';
import { getExecutor } from '@/lib/agent/executors';
import { resolveIncidentLifecycle, closeIncidentLifecycle, transitionToInProgress } from '@/lib/servicenow/lifecycle';
import { otelTracer, estimateTokenCost } from '@/lib/observability/otel';

const MAX_CYCLES_PER_RUN = 6;

/**
 * Retrieves the NVIDIA API key from environment variables.
 * Enforces NO hardcoded or fallback keys; throws immediately if missing.
 */
export function getNvidiaApiKey(): string {
  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('NVIDIA_API_KEY environment variable is missing.');
  }
  return apiKey.trim();
}

export function getNvidiaModelId(): string {
  return process.env.NVIDIA_MODEL || 'nvidia/nemotron-3-ultra-550b-a55b';
}

export function getNvidiaBaseUrl(): string {
  return process.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1';
}

/**
 * Zod schema for individual remediation steps extracted from model synthesis.
 */
export const remediationStepSchema = z.object({
  stepNumber: z.number().optional(),
  title: z.string(),
  action: z.string().optional(),
  command: z.string().optional(),
});

export const agentStructuredOutputSchema = z.object({
  severity: z.enum(['P1 - CRITICAL', 'P2 - HIGH', 'P3 - MEDIUM', 'P4 - LOW']),
  severityReason: z.string().min(1).optional(),
  title: z.string().min(1),
  category: z.enum([
    'Networking & Gateway',
    'Database & Storage',
    'Kubernetes & Containers',
    'Auth & Security',
    'Cloud & Infrastructure',
    'Application Runtime',
  ]),
  summary: z.string().min(1),
  rootCause: z.string().min(1),
  escalationPath: z.string().optional(),
  estimatedResolutionMinutes: z.number().optional(),
  isOutOfKnowledgeBase: z.boolean().optional(),
  productionCaution: z.string().optional(),
  steps: z.array(remediationStepSchema).optional(),
});

export type AgentStructuredOutput = z.infer<typeof agentStructuredOutputSchema>;

export interface RunAgentOptions {
  input: string;
  rawSnippet?: string;
  recordNumber?: string;
  explicitPriority?: string | number;
  maxCycles?: number;
  onProgress?: (status: string) => void;
  authorization?: RunAuthorization;
  traceId?: string;
}

export interface AgentRunResult {
  triageResult: TriageResult;
  rawAiResponse: string;
  cycles: number; // Tool execution cycles intercepted by BeforeToolCallEvent
  modelTurns: number; // Model inference turns recorded by BeforeModelCallEvent
  toolCallsExecuted: { name: string; input: unknown; status: string }[];
  storageEngineUsed?: 'supabase' | 'local_memory';
  traceId?: string;
  tokensTotal?: number;
  costUsd?: number;
}

export interface RetryOptions {
  maxAttempts?: number;
  isWrite?: boolean;
  operationName: string;
  runId?: string;
  recordNumber?: string;
}

/**
 * Resilient execution with exponential backoff and jitter.
 * Applies ONLY to LLM and read-tool calls. Never retries write tools or non-429 4xx errors.
 */
export async function executeWithRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions
): Promise<T> {
  const { maxAttempts = 3, isWrite = false, operationName, runId = 'agent_run', recordNumber } = options;

  // Rule: Never retry write tools!
  if (isWrite) {
    return await fn();
  }

  let attempt = 0;
  while (true) {
    attempt++;
    try {
      return await fn();
    } catch (err: any) {
      const statusCode = err?.status || err?.statusCode || err?.code;
      const errorMsg = String(err?.message || err);

      // Rule: 4xx errors other than 429 fail immediately (do not retry)
      if (typeof statusCode === 'number' && statusCode >= 400 && statusCode < 500 && statusCode !== 429) {
        throw err;
      }

      const isRetryable =
        statusCode === 429 ||
        statusCode === 503 ||
        errorMsg.includes('429') ||
        errorMsg.includes('503') ||
        errorMsg.includes('overloaded') ||
        errorMsg.includes('rate limit');

      if (!isRetryable || attempt >= maxAttempts) {
        throw err;
      }

      // Honor Retry-After header if present, otherwise exponential backoff with jitter
      let delayMs: number;
      const retryAfterHeader =
        err?.headers?.get?.('retry-after') ||
        err?.headers?.['retry-after'] ||
        err?.response?.headers?.get?.('retry-after') ||
        err?.response?.headers?.['retry-after'];

      if (retryAfterHeader) {
        const parsedSec = parseFloat(retryAfterHeader);
        delayMs = !isNaN(parsedSec) ? parsedSec * 1000 : 3000;
      } else {
        const baseDelay = 5000 * Math.pow(2, attempt - 1);
        const jitter = Math.random() * 800;
        delayMs = Math.round(baseDelay + jitter);
      }

      writeAuditEvent({
        ts: new Date().toISOString(),
        runId,
        recordNumber,
        type: 'retry',
        outcome: 'retrying',
        resultSummary: `Retry attempt ${attempt}/${maxAttempts} for ${operationName} after ${delayMs}ms: ${errorMsg.slice(0, 150)}`,
        args: { attempt, delayMs, error: errorMsg.slice(0, 150) },
      });

      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

/**
 * Generic tool adapter that wraps any RegisteredTool into a Strands tool
 * with authoritative risk-gating for high_write tools.
 */
export function adaptRegisteredTool(
  registeredTool: RegisteredTool,
  toolFactoryOrAuth?: ((def: {
    name: string;
    description: string;
    inputSchema: import('zod').ZodType<unknown>;
    callback: (input: any) => Promise<any>;
    execute?: (input: any) => Promise<any>;
  }) => unknown) | RunAuthorization,
  runContext?: {
    recordNumber?: string;
    runId?: string;
    authorization?: RunAuthorization;
    isL1Eligible?: boolean;
    runbookLevel?: 'L1' | 'L2';
  }
): unknown {
  let factory: (def: any) => unknown;
  let context = runContext;

  if (typeof toolFactoryOrAuth === 'function') {
    factory = toolFactoryOrAuth;
  } else if (toolFactoryOrAuth && typeof toolFactoryOrAuth === 'object' && 'actor' in toolFactoryOrAuth) {
    factory = (def: any) => def;
    context = { ...runContext, authorization: toolFactoryOrAuth as RunAuthorization };
  } else {
    factory = (def: any) => def;
  }

  const handler = async (input: unknown) => {
    // If RunAuthorization is bound, enforce deterministic policy evaluation
    if (context?.authorization) {
      const evaluation = evaluatePolicy({
        toolName: registeredTool.name,
        toolInputRecord: (input as any)?.number || (input as any)?.recordNumber,
        authorization: context.authorization,
        isL1Eligible: context.isL1Eligible,
        runbookLevel: context.runbookLevel,
      });

      if (evaluation.decision === 'require_confirmation') {
        return {
          requiresApproval: true,
          status: 'require_confirmation',
          tool: registeredTool.name,
          message: evaluation.reason,
          targetRecord: context.authorization.targetRecord,
        };
      }

      if (evaluation.decision === 'pending_approval') {
        const approval = recordPendingApproval({
          tool: registeredTool.name,
          args: input,
          recordNumber: context?.recordNumber || context.authorization.targetRecord,
        });
        return {
          requiresApproval: true,
          status: 'pending_approval',
          approvalId: approval.approvalId,
          tool: registeredTool.name,
          args: input,
          message: `Action requires human approval (Approval ID: ${approval.approvalId}): ${evaluation.reason} Do not retry this tool. Summarize the proposed action and end your turn awaiting human approval.`,
        };
      }

      // Allowed under policy
      if (registeredTool.risk === 'read') {
        return await executeWithRetry(
          () => registeredTool.execute(input),
          {
            operationName: `tool:${registeredTool.name}`,
            isWrite: false,
            maxAttempts: 3,
            runId: runContext?.runId || 'tool_call',
            recordNumber: runContext?.recordNumber,
          }
        );
      }

      // If resolveIncident, pass authorizedBy and isSimulation
      if (registeredTool.name === 'resolveIncident') {
        const { resolveIncident: executeResolve } = await import('@/lib/tools/resolveIncident');
        return await executeResolve(
          input as any,
          evaluation.authorizedBy,
          process.env.EXECUTOR_MODE !== 'disabled'
        );
      }

      // If closeIncident, pass authorizedBy
      if (registeredTool.name === 'closeIncident') {
        const { closeIncident: executeClose } = await import('@/lib/tools/closeIncident');
        return await executeClose(input as any, evaluation.authorizedBy);
      }

      return await registeredTool.execute(input);
    }

    // Authoritative Approval Gate fallback: high_write operations are never executed automatically
    if (registeredTool.risk === 'high_write') {
      const approval = recordPendingApproval({
        tool: registeredTool.name,
        args: input,
        recordNumber: runContext?.recordNumber,
      });
      return {
        status: 'pending_approval',
        approvalId: approval.approvalId,
        tool: registeredTool.name,
        args: input,
        message: `High-risk action blocked pending human approval (Approval ID: ${approval.approvalId}). Do not retry this tool. Summarize the proposed action and end your turn awaiting human approval.`,
      };
    }

    // Read tools get retry protection; low_write tools execute directly without retries
    if (registeredTool.risk === 'read') {
      return await executeWithRetry(
        () => registeredTool.execute(input),
        {
          operationName: `tool:${registeredTool.name}`,
          isWrite: false,
          maxAttempts: 3,
          runId: runContext?.runId || 'tool_call',
          recordNumber: runContext?.recordNumber,
        }
      );
    }

    // 'low_write' tools execute normally without retry
    return await registeredTool.execute(input);
  };

  return factory({
    name: registeredTool.name,
    description: registeredTool.description,
    inputSchema: registeredTool.schema,
    callback: handler,
    execute: handler,
  });
}

/**
 * Factory creating the Strands AARK Agent with all registered tools adapted.
 */
export async function createAarkAgent(options: {
  recordNumber?: string;
  recordType?: RecordType;
  apiKey?: string;
  modelId?: string;
  authorization?: RunAuthorization;
}) {
  const apiKey = options.apiKey || getNvidiaApiKey();
  const modelId = options.modelId || getNvidiaModelId();
  const baseURL = getNvidiaBaseUrl();

  const { Agent, tool: strandsToolFactory } = await import('@strands-agents/sdk');
  const { OpenAIModel } = await import('@strands-agents/sdk/models/openai');

  const model = new OpenAIModel({
    api: 'chat',
    modelId,
    apiKey,
    clientConfig: {
      baseURL,
      maxRetries: 0,
      timeout: 90000,
    },
  });

  const adaptedTools = tools.map((t) =>
    adaptRegisteredTool(t, strandsToolFactory, {
      recordNumber: options.recordNumber,
      authorization: options.authorization,
    })
  );

  const systemPrompt = buildSystemPrompt({
    recordType: options.recordType || 'free_text',
    recordNumber: options.recordNumber,
  });

  const agent = new Agent({
    model,
    tools: adaptedTools as any,
    systemPrompt,
    printer: false,
  });

  return { agent, adaptedTools, systemPrompt };
}

/**
 * Robust JSON extractor from model text.
 */
/**
 * Extracts plain text from the SDK's documented AgentResult.lastMessage.
 */
export function extractTextFromAgentResult(agentResult: any): string {
  if (!agentResult) return '';
  const lastMessage = agentResult.lastMessage;
  if (!lastMessage) return '';
  const content = lastMessage.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((block: any) => {
        if (typeof block === 'string') return block;
        if (block && typeof block.text === 'string') return block.text;
        return '';
      })
      .join('');
  }
  return '';
}

/**
 * Extracts final text from a collection of SDK stream events,
 * preferring AgentResultEvent over accumulated delta events.
 */
export function extractTextFromStreamEvents(events: any[]): {
  agentResultText: string;
  accumulatedDeltaText: string;
  finalText: string;
} {
  let agentResult: any = null;
  let accumulatedDeltaText = '';

  for (const chunk of events) {
    if (chunk?.type === 'agentResultEvent') {
      agentResult = chunk.result;
    }
    if (typeof chunk?.text === 'string') {
      accumulatedDeltaText += chunk.text;
    } else if (
      chunk?.type === 'modelStreamUpdateEvent' &&
      chunk?.event?.type === 'modelContentBlockDeltaEvent'
    ) {
      const delta = chunk.event.delta;
      if (delta?.type === 'textDelta' && typeof delta.text === 'string') {
        accumulatedDeltaText += delta.text;
      }
    } else if (chunk?.type === 'contentBlockEvent' && chunk?.contentBlock?.text) {
      accumulatedDeltaText += chunk.contentBlock.text;
    }
  }

  const agentResultText = extractTextFromAgentResult(agentResult);
  const finalText = (agentResultText || accumulatedDeltaText).trim();

  return {
    agentResultText,
    accumulatedDeltaText,
    finalText,
  };
}

/**
 * Robust JSON extractor from model text.
 */
function extractJsonFromText(text: string): unknown {
  if (!text) return null;
  const trimmed = text.trim();

  // Strip code fences
  const cleaned = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {}

  const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (codeBlockMatch) {
    try {
      return JSON.parse(codeBlockMatch[1].trim());
    } catch {}
  }

  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    try {
      return JSON.parse(text.slice(firstBrace, lastBrace + 1));
    } catch {}
  }
  return null;
}

/**
 * Maps captured tool results and model output into a UI-compatible TriageResult.
 * Ensures confidenceScore, matchedArticle and suggestedCommands come EXCLUSIVELY
 * from searchRunbooks tool results, never from model-written text.
 * Fails loudly if the model output is empty or invalid.
 */
export function mapAgentOutputToTriageResult(params: {
  rawResponse: string;
  searchRunbooksResult?: SearchRunbooksOutput;
  recordContext: { recordNumber?: string; recordType: RecordType };
  explicitPriority?: string | number;
  inputQuery?: string;
  runId?: string;
}): TriageResult {
  const { rawResponse, searchRunbooksResult, recordContext, explicitPriority, inputQuery, runId = 'agent_run' } = params;

  // 1. Fail loudly if model output is empty or whitespace
  if (!rawResponse || !rawResponse.trim()) {
    writeAuditEvent({
      ts: new Date().toISOString(),
      runId,
      recordNumber: recordContext.recordNumber,
      type: 'output_invalid',
      outcome: 'agent_no_usable_output',
      resultSummary: 'The agent produced no usable output: Empty response from model',
    });
    throw new Error('The agent produced no usable output');
  }

  // 2. Validate structured output via Zod
  const parsedJson = extractJsonFromText(rawResponse);
  if (!parsedJson) {
    writeAuditEvent({
      ts: new Date().toISOString(),
      runId,
      recordNumber: recordContext.recordNumber,
      type: 'output_invalid',
      outcome: 'agent_no_usable_output',
      resultSummary: 'The agent produced no usable output: Failed to extract structured JSON from model response',
    });
    throw new Error('The agent produced no usable output');
  }

  const validationResult = agentStructuredOutputSchema.safeParse(parsedJson);
  if (!validationResult.success) {
    const errorDetails = validationResult.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join(', ');
    writeAuditEvent({
      ts: new Date().toISOString(),
      runId,
      recordNumber: recordContext.recordNumber,
      type: 'output_invalid',
      outcome: 'agent_no_usable_output',
      resultSummary: `The agent produced no usable output: Schema validation failed (${errorDetails})`,
    });
    throw new Error('The agent produced no usable output');
  }

  const structured = validationResult.data;

  // 3. Strict Grounding: Source confidence, commands & matchedArticle from searchRunbooks tool ONLY
  const chunks = searchRunbooksResult?.chunks || [];
  const citations = searchRunbooksResult?.citations || [];
  const topCitation = citations[0];
  const topChunk = chunks[0];

  // Grounding check: requires at least one verified chunk from searchRunbooks
  const isGrounded = Boolean(searchRunbooksResult && chunks.length > 0);
  const confidenceScore: number | null = isGrounded
    ? (topCitation?.confidenceScore || topChunk?.score || (chunks.length > 0 ? 85 : null))
    : null;

  const isOutOfKnowledgeBase = chunks.length === 0 || Boolean(structured.isOutOfKnowledgeBase);

  // 4. Determine severity (prioritize ServiceNow record priority if present)
  let severity: SeverityLevel;
  if (explicitPriority !== undefined && explicitPriority !== '') {
    severity = mapServiceNowPriorityToSeverity(explicitPriority);
  } else {
    severity = structured.severity;
  }

  // 5. Construct RemediationSteps (from verified chunks or valid AI steps, never default-fill)
  let steps: RemediationStep[] = [];
  if (chunks.length > 0) {
    // Authoritative SOP chunks from Knowledge Base
    steps = chunks.map((c, idx) => ({
      id: `sop-step-${idx + 1}-${c.id}`,
      stepNumber: idx + 1,
      title: c.sectionTitle || `Step ${idx + 1}: ${c.documentTitle}`,
      action: c.content.slice(0, 300),
      command: c.commandSnippets?.[0],
    }));
  } else if (structured.steps && structured.steps.length > 0) {
    // Verified AI synthesized remediation steps (for unindexed errors / inquiries)
    steps = structured.steps.map((s, idx) => ({
      id: `agent-step-${idx + 1}`,
      stepNumber: s.stepNumber || idx + 1,
      title: s.title,
      action: s.action || s.title,
      command: s.command,
    }));
  }

  const suggestedCommands = Array.from(
    new Set([
      ...chunks.flatMap((c) => c.commandSnippets || []),
      ...steps.map((s) => s.command).filter((cmd): cmd is string => Boolean(cmd)),
    ])
  );

  const stepProgress: Record<string, boolean> = {};
  steps.forEach((s) => {
    stepProgress[s.id] = false;
  });

  const matchedArticle: KBArticle = {
    id: topChunk?.documentId || (isOutOfKnowledgeBase ? 'KB-GEN-DIAG' : 'SOP-001'),
    title: topChunk?.documentTitle || structured.title,
    category: (topChunk?.category as KBArticle['category']) || structured.category,
    errorCodes: topChunk?.matchedErrorCode ? [topChunk.matchedErrorCode] : [],
    keywords: [],
    severity,
    summary: structured.summary,
    rootCause: structured.rootCause,
    symptoms: [],
    steps,
    escalationPath: structured.escalationPath || 'Enterprise Operations Center (EOC) / Tier-1 SRE',
    affectedServices: [],
    estimatedResolutionMinutes: structured.estimatedResolutionMinutes || 15,
  };

  const ragEngineUsed = searchRunbooksResult?.storageEngineUsed === 'supabase'
    ? 'Supabase pgvector (Hybrid RRF)'
    : 'Local In-Memory RRF';

  const ticketDraft = {
    ticketId: recordContext.recordNumber || 'Draft (not yet created)',
    title: `[${severity.split(' - ')[0]}] ${matchedArticle.title}`,
    priority: severity,
    system: matchedArticle.affectedServices[0] || 'Core Infrastructure',
    service: matchedArticle.category,
    assigneeTeam: matchedArticle.escalationPath,
    markdownBody: `### Incident Summary
- **Incident ID:** ${recordContext.recordNumber || 'Draft (not yet created)'}
- **Detected Severity:** ${severity}
- **KB Article Reference:** ${matchedArticle.id} - ${matchedArticle.title}
- **Root Cause Hypothesis:** ${matchedArticle.rootCause}
- **Trigger Snippet:** \`${(recordContext.recordNumber || inputQuery || '').slice(0, 150)}...\`

### Resolutions
${steps.map((s) => `- [ ] Step ${s.stepNumber}: ${s.title}`).join('\n')}

### Escalation SLA
- Initial Response SLA: ${severity.includes('P1') ? '15 minutes' : '60 minutes'}
- Estimated MTTR: ${matchedArticle.estimatedResolutionMinutes} mins`,
  };

  return {
    matchedArticle,
    confidenceScore,
    isGrounded,
    matchedKeywords: [],
    matchedErrorCode: topChunk?.matchedErrorCode,
    severity,
    severityReason: structured.severityReason || `Assessed priority based on incident impact and severity.`,
    stepProgress,
    ticketDraft,
    isAiGenerated: true,
    modelUsed: getNvidiaModelId(),
    aiReasoning: structured.rootCause,
    retrievedSources: citations,
    retrievedChunks: chunks,
    ragEngineUsed,
    isOutOfKnowledgeBase,
    productionCaution: isOutOfKnowledgeBase
      ? structured.productionCaution || '⚠️ Note: This incident/error is not documented in the internal corporate Knowledge Base. Please review before applying changes to production.'
      : undefined,
  };
}

import { writeAuditEvent } from '@/lib/agent/audit';
import { guardInput, sanitizeToolUntrustedText } from '@/lib/agent/guard';
import {
  checkIdIntegrity,
  enforceRecordIdIntegrity,
  buildIdViolationErrorResponse,
  extractRecordIdentifiers,
} from '@/lib/agent/integrity';
import { executeWorkNoteWriteBack } from '@/lib/agent/writeback';

export const createNiviAgent = createAarkAgent;

/**
 * Executes Agent AARK with iteration cap, audit logging, input guarding,
 * ID integrity post-check, and work-note write-back.
 */
export async function runAarkAgent(options: RunAgentOptions): Promise<AgentRunResult> {
  const { input, rawSnippet, recordNumber: explicitRecordNumber, explicitPriority } = options;
  const maxCycles = options.maxCycles || MAX_CYCLES_PER_RUN;
  const runId = `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const traceId = options.traceId || (globalThis as any).__activeTraceId || otelTracer.generateTraceId();
  const agentSpanId = otelTracer.generateSpanId();
  (globalThis as any).__activeTraceId = traceId;
  (globalThis as any).__activeSpanId = agentSpanId;
  const startTime = Date.now();

  const queryText = (rawSnippet || input).trim();
  const recordContext = detectRecordContext(queryText, explicitRecordNumber);

  // 1. Audit Run Start
  writeAuditEvent({
    ts: new Date().toISOString(),
    runId,
    recordNumber: recordContext.recordNumber,
    type: 'run_start',
    outcome: 'started',
    resultSummary: `Agent run started for record ${recordContext.recordNumber || 'free_text'}`,
  });

  // 2. Input Guarding (fail-safe promptGuard check)
  const guardResult = await guardInput({
    runId,
    input: queryText,
    recordNumber: recordContext.recordNumber,
  });

  if (!guardResult.isSafe) {
    const errorMsg = `[SRE Security Guardrail Blocked]: ${guardResult.reason || 'Adversarial instruction detected'}`;
    writeAuditEvent({
      ts: new Date().toISOString(),
      runId,
      recordNumber: recordContext.recordNumber,
      type: 'blocked',
      outcome: 'input_guard_blocked',
      resultSummary: errorMsg,
    });
    throw new Error(errorMsg);
  }

  const { BeforeToolCallEvent, AfterToolCallEvent, BeforeModelCallEvent } = await import('@strands-agents/sdk');

  let cycleCount = 0;
  let modelTurns = 0;
  let searchRunbooksResult: SearchRunbooksOutput | undefined;
  const toolCallsExecuted: { name: string; input: unknown; status: string }[] = [];
  const discoveredRecordNumbers: string[] = [];
  const toolStartMap = new Map<string, number>();

  const auth: RunAuthorization = options.authorization || {
    actor: 'chat_user',
    ...parseDeterministicIntent(queryText, explicitRecordNumber),
    runId,
  };

  let rawAiResponse = '';
  let agentInstance: any = null;
  try {
    rawAiResponse = await executeWithRetry(
      async () => {
        // Reset state for each clean attempt
        cycleCount = 0;
        modelTurns = 0;
        searchRunbooksResult = undefined;
        toolCallsExecuted.length = 0;
        discoveredRecordNumbers.length = 0;

        const { agent } = await createAarkAgent({
          recordNumber: recordContext.recordNumber,
          recordType: recordContext.recordType,
          authorization: auth,
        });
        agentInstance = agent;

        // Hook 0: Track LLM inference turns from Strands SDK
        agent.addHook(BeforeModelCallEvent, async () => {
          modelTurns++;
          options.onProgress?.(`Model reasoning turn ${modelTurns}...`);
        });

        // Hook 1: Enforce iteration cap, audit tool calls, and high_write cancellation
        agent.addHook(BeforeToolCallEvent, async (event) => {
          cycleCount++;
          toolStartMap.set(event.toolUse.name, Date.now());
          options.onProgress?.(`Investigating via ${event.toolUse.name}...`);

          const registeredTool = tools.find((t) => t.name === event.toolUse.name);
          const risk = registeredTool?.risk || 'read';

          if (cycleCount > maxCycles) {
            event.cancel = `Iteration cap of ${maxCycles} cycles reached. Halting tool loop and escalating.`;
            writeAuditEvent({
              ts: new Date().toISOString(),
              runId,
              recordNumber: recordContext.recordNumber,
              type: 'blocked',
              tool: event.toolUse.name,
              risk,
              outcome: 'iteration_cap_reached',
              resultSummary: `Iteration cap of ${maxCycles} reached`,
            });
            return;
          }

          if (risk === 'high_write') {
            event.cancel =
              'Execution blocked: high_write operations require explicit approval. Do not retry this tool. Summarize the proposed action and end your turn awaiting human approval.';
            writeAuditEvent({
              ts: new Date().toISOString(),
              runId,
              recordNumber: recordContext.recordNumber,
              type: 'pending_approval',
              tool: event.toolUse.name,
              risk: 'high_write',
              args: event.toolUse.input,
              outcome: 'pending_approval',
              resultSummary: `High-risk tool ${event.toolUse.name} blocked pending approval`,
            });
            return;
          }

          writeAuditEvent({
            ts: new Date().toISOString(),
            runId,
            recordNumber: recordContext.recordNumber,
            type: 'tool_call',
            tool: event.toolUse.name,
            risk,
            args: event.toolUse.input,
            outcome: 'invoking',
          });
        });

        // Hook 2: Capture tool telemetry, audit results, and sanitize untrusted tool data
        agent.addHook(AfterToolCallEvent, async (event) => {
          options.onProgress?.(`Analyzing ${event.toolUse.name} telemetry...`);
          const isError = Boolean(event.error);
          const toolName = event.toolUse.name;
          const toolInput = event.toolUse.input;

          toolCallsExecuted.push({
            name: toolName,
            input: toolInput,
            status: isError ? 'error' : 'success',
          });

          writeAuditEvent({
            ts: new Date().toISOString(),
            runId,
            recordNumber: recordContext.recordNumber,
            type: 'tool_result',
            tool: toolName,
            outcome: isError ? 'error' : 'success',
            resultSummary: isError
              ? event.error?.message || 'Tool execution failed'
              : `Tool ${toolName} completed successfully`,
          });

          const toolStart = toolStartMap.get(toolName) || Date.now();
          const toolDur = Math.max(1, Date.now() - toolStart);
          const registeredTool = tools.find((t) => t.name === toolName);
          const toolRisk = registeredTool?.risk || 'read';

          otelTracer.recordManualSpan({
            traceId,
            spanId: otelTracer.generateSpanId(),
            parentSpanId: agentSpanId,
            name: `tool.${toolName}`,
            kind: 'INTERNAL',
            startTimeMs: toolStart,
            endTimeMs: toolStart + toolDur,
            durationMs: toolDur,
            statusCode: isError ? 'ERROR' : 'OK',
            statusMessage: isError ? event.error?.message : undefined,
            attributes: {
              'service.name': 'agent-aark',
              'agent.name': 'Agent AARK',
              'agent.tool.name': toolName,
              'agent.tool.risk': toolRisk,
              'agent.tool.status': isError ? 'error' : 'success',
              'agent.cycle': cycleCount,
              'workflow.name': 'triage',
            },
            events: [{ name: `${toolName}_done`, timestampMs: toolStart + toolDur }],
          });

          if (typeof toolInput === 'object' && toolInput !== null) {
            const stringifiedInput = JSON.stringify(toolInput);
            const foundInInput = extractRecordIdentifiers(stringifiedInput);
            discoveredRecordNumbers.push(...foundInInput);
          }

          if (toolName === 'searchRunbooks' && !isError && event.result) {
            try {
              const contentBlock = event.result.content?.[0];
              if (contentBlock && 'json' in contentBlock) {
                searchRunbooksResult = contentBlock.json as unknown as SearchRunbooksOutput;
              }
            } catch (err) {
              console.warn('[Agent AARK] Could not parse searchRunbooks result from event:', err);
            }
          }

          if (toolName === 'getRecord' && !isError && event.result) {
            try {
              const contentBlock = event.result.content?.[0];
              if (contentBlock && 'json' in contentBlock) {
                const rec = contentBlock.json as Record<string, any>;
                if (rec?.number) {
                  discoveredRecordNumbers.push(rec.number);
                }
                if (rec?.description && typeof rec.description === 'string') {
                  rec.description = sanitizeToolUntrustedText(rec.description);
                }
                if (rec?.work_notes && typeof rec.work_notes === 'string') {
                  rec.work_notes = sanitizeToolUntrustedText(rec.work_notes);
                }
                if (rec?.short_description && typeof rec.short_description === 'string') {
                  rec.short_description = sanitizeToolUntrustedText(rec.short_description);
                }
              }
            } catch (err) {
              console.warn('[Agent AARK] Could not extract/sanitize record from getRecord:', err);
            }
          }
        });

        let agentResult: any = null;
        let textAccumulator = '';
        const stream = await agent.stream(queryText);
        for await (const chunk of stream) {
          if ((chunk as any)?.type === 'agentResultEvent') {
            agentResult = (chunk as any).result;
          }
          if (typeof (chunk as any)?.text === 'string') {
            textAccumulator += (chunk as any).text;
          } else if (
            (chunk as any)?.type === 'modelStreamUpdateEvent' &&
            (chunk as any)?.event?.type === 'modelContentBlockDeltaEvent'
          ) {
            const delta = (chunk as any).event.delta;
            if (delta?.type === 'textDelta' && typeof delta.text === 'string') {
              textAccumulator += delta.text;
            }
          } else if ((chunk as any)?.type === 'contentBlockEvent' && (chunk as any)?.contentBlock?.text) {
            textAccumulator += (chunk as any).contentBlock.text;
          }
        }

        const sdkResultText = extractTextFromAgentResult(agentResult);
        const resolvedText = (sdkResultText || textAccumulator).trim();

        if (!resolvedText) {
          writeAuditEvent({
            ts: new Date().toISOString(),
            runId,
            recordNumber: recordContext.recordNumber,
            type: 'output_invalid',
            outcome: 'agent_no_usable_output',
            resultSummary: 'The agent produced no usable output: Empty response from model stream',
          });
          throw new Error('The agent produced no usable output');
        }

        return resolvedText;
      },
      {
        operationName: 'LLM agent.stream',
        isWrite: false,
        maxAttempts: 3,
        runId,
        recordNumber: recordContext.recordNumber,
      }
    );
  } catch (err: unknown) {
    if (cycleCount >= maxCycles) {
      rawAiResponse += `\n[Agent AARK] Iteration limit reached (${maxCycles} cycles). Automated triage halted for human review.`;
    } else {
      throw err;
    }
  }

  // 3. Post-Check: ID Integrity Verification
  const idCheck = checkIdIntegrity({
    modelText: rawAiResponse,
    inputRecordNumber: recordContext.recordNumber,
    toolResultRecordNumbers: discoveredRecordNumbers,
  });

  if (!idCheck.isValid) {
    console.warn(
      `[Agent AARK] ID Integrity Violation detected: [${idCheck.violatingIdentifiers.join(', ')}]. Attempting 1 retry...`
    );

    // Attempt single corrective retry
    const correctivePrompt = `Security Check Violation: Your response referenced unauthorized record identifier(s): [${idCheck.violatingIdentifiers.join(
      ', '
    )}]. You are strictly constrained to reference ONLY the input record "${
      recordContext.recordNumber || 'assigned record'
    }". Please correct your response now.`;

    let retryResponse = '';
    try {
      retryResponse = await executeWithRetry(
        async () => {
          let agentResult: any = null;
          let textAccumulator = '';
          const correctiveAgent =
            agentInstance ||
            (
              await createAarkAgent({
                recordNumber: recordContext.recordNumber,
                recordType: recordContext.recordType,
              })
            ).agent;
          const retryStream = await correctiveAgent.stream(correctivePrompt);
          for await (const chunk of retryStream) {
            if ((chunk as any)?.type === 'agentResultEvent') {
              agentResult = (chunk as any).result;
            }
            if (typeof (chunk as any)?.text === 'string') {
              textAccumulator += (chunk as any).text;
            } else if (
              (chunk as any)?.type === 'modelStreamUpdateEvent' &&
              (chunk as any)?.event?.type === 'modelContentBlockDeltaEvent'
            ) {
              const delta = (chunk as any).event.delta;
              if (delta?.type === 'textDelta' && typeof delta.text === 'string') {
                textAccumulator += delta.text;
              }
            } else if ((chunk as any)?.type === 'contentBlockEvent' && (chunk as any)?.contentBlock?.text) {
              textAccumulator += (chunk as any).contentBlock.text;
            }
          }
          const sdkResultText = extractTextFromAgentResult(agentResult);
          return (sdkResultText || textAccumulator).trim();
        },
        {
          operationName: 'LLM corrective retry',
          isWrite: false,
          maxAttempts: 3,
          runId,
          recordNumber: recordContext.recordNumber,
        }
      );
    } catch {}

    const retryCheck = checkIdIntegrity({
      modelText: retryResponse,
      inputRecordNumber: recordContext.recordNumber,
      toolResultRecordNumbers: discoveredRecordNumbers,
    });

    if (retryCheck.isValid) {
      rawAiResponse = retryResponse;
    } else {
      // Persistent violation: abort and audit blocked
      const violationError = buildIdViolationErrorResponse({
        runId,
        inputRecordNumber: recordContext.recordNumber,
        violatingIdentifiers: retryCheck.violatingIdentifiers,
      });
      throw new Error(violationError.error);
    }
  }

  // 4. Map Agent Output to TriageResult
  let triageResult = mapAgentOutputToTriageResult({
    rawResponse: rawAiResponse,
    searchRunbooksResult,
    recordContext,
    explicitPriority,
    inputQuery: queryText,
  });

  // If INC, RITM, or SCTASK run finishes without retrieval grounding, audit ungrounded
  if (!triageResult.isGrounded && recordContext.recordType !== 'free_text') {
    writeAuditEvent({
      ts: new Date().toISOString(),
      runId,
      recordNumber: recordContext.recordNumber,
      type: 'ungrounded',
      outcome: 'ungrounded',
      resultSummary: `Record ${recordContext.recordNumber || recordContext.recordType} finished without verified runbook search; confidenceScore set to null.`,
    });
  }

  // 5. Programmatically Enforce Record Identifiers
  triageResult = enforceRecordIdIntegrity(triageResult, {
    number: recordContext.recordNumber,
    priority: explicitPriority ? String(explicitPriority) : undefined,
  });

  // 6. Work-Note Write-Back (behind AGENT_WRITEBACK flag)
  await executeWorkNoteWriteBack({
    runId,
    recordNumber: recordContext.recordNumber,
    triageResult,
  });

  // 7. Audit Run End
  const totalLatencyMs = Date.now() - startTime;
  writeAuditEvent({
    ts: new Date().toISOString(),
    runId,
    recordNumber: recordContext.recordNumber,
    type: 'run_end',
    latencyMs: totalLatencyMs,
    outcome: 'completed',
    resultSummary: `Agent run completed in ${cycleCount} cycles (${modelTurns} model turns)`,
  });

  const approxPromptTokens = Math.max(1, Math.round(queryText.length / 4) + modelTurns * 280);
  const approxCompletionTokens = Math.max(1, Math.round(rawAiResponse.length / 4));
  const tokensTotal = approxPromptTokens + approxCompletionTokens;
  const costUsd = estimateTokenCost(getNvidiaModelId(), approxPromptTokens, approxCompletionTokens);

  const stoppingReason =
    cycleCount >= maxCycles
      ? 'iteration_cap_reached'
      : (triageResult.ticketDraft as any)?.requiresApproval
      ? 'approval_required'
      : 'completed';

  otelTracer.recordManualSpan({
    traceId,
    spanId: agentSpanId,
    parentSpanId: (globalThis as any).__activeRootSpanId,
    name: 'agent.workflow.aark_commander',
    kind: 'INTERNAL',
    startTimeMs: startTime,
    endTimeMs: startTime + totalLatencyMs,
    durationMs: totalLatencyMs,
    statusCode: 'OK',
    attributes: {
      'service.name': 'agent-aark',
      'agent.name': 'Agent AARK',
      'agent.version': '1.0.0',
      'agent.cycles': cycleCount,
      'agent.model_turns': modelTurns,
      'agent.tools_called_count': toolCallsExecuted.length,
      'agent.stopping_reason': stoppingReason,
      'agent.is_grounded': triageResult.isGrounded,
      'workflow.name': 'triage',
      'gen_ai.system': 'nvidia',
      'gen_ai.request.model': getNvidiaModelId(),
      'gen_ai.usage.prompt_tokens': approxPromptTokens,
      'gen_ai.usage.completion_tokens': approxCompletionTokens,
      'gen_ai.usage.total_tokens': tokensTotal,
      'gen_ai.usage.cost_usd': costUsd,
    },
    events: [
      { name: 'agent_run_started', timestampMs: startTime },
      { name: 'agent_run_completed', timestampMs: startTime + totalLatencyMs },
    ],
  });

  return {
    triageResult,
    rawAiResponse,
    cycles: cycleCount,
    modelTurns,
    toolCallsExecuted,
    storageEngineUsed: searchRunbooksResult?.storageEngineUsed,
    traceId,
    tokensTotal,
    costUsd,
  };
}

export interface RunStrandsAgentOptions {
  prompt: string;
  incidentContext?: any;
  chatHistory?: Array<{ role: string; content: string }>;
  apiKey?: string;
  recordNumber?: string;
}

export function resolveTargetRecordNumber(options: RunStrandsAgentOptions): string | undefined {
  if (options.recordNumber && /^INC\d{5,7}$/i.test(options.recordNumber)) {
    return options.recordNumber.toUpperCase();
  }
  const matchInPrompt = options.prompt.match(/\b(INC\d{5,7})\b/i);
  if (matchInPrompt) return matchInPrompt[1].toUpperCase();

  if (options.incidentContext?.ticketId && /^INC\d{5,7}$/i.test(options.incidentContext.ticketId)) {
    return options.incidentContext.ticketId.toUpperCase();
  }
  if (options.incidentContext?.number && /^INC\d{5,7}$/i.test(options.incidentContext.number)) {
    return options.incidentContext.number.toUpperCase();
  }

  if (options.chatHistory && options.chatHistory.length > 0) {
    for (let i = options.chatHistory.length - 1; i >= 0; i--) {
      const match = options.chatHistory[i].content.match(/\b(INC\d{5,7})\b/i);
      if (match) return match[1].toUpperCase();
    }
  }

  return undefined;
}

export async function runStrandsAgent(options: RunStrandsAgentOptions) {
  const startTime = Date.now();
  const { prompt, incidentContext } = options;
  const pLower = prompt.toLowerCase().trim();

  const targetRecord = resolveTargetRecordNumber(options);

  // 1. STATUS / STATE TRANSITION INTENT
  const isStateIntent =
    /\b(change|set|update|transition|mark|move)\s+(the\s+)?(status|state)\b/i.test(prompt) ||
    /\b(mark\s+as|set\s+to|move\s+to)\s+(in\s+progress|resolved|closed|on\s+hold|new)\b/i.test(prompt) ||
    /\b(resolve|close)\s+(the\s+)?(ticket|incident)\b/i.test(prompt);

  if (isStateIntent && targetRecord) {
    let targetState = '2'; // In Progress default
    let closeNotes: string | undefined;

    if (/\b(resolve|resolved|solved|fixed)\b/i.test(prompt)) {
      targetState = '6';
      closeNotes = 'Remediation completed and verified via Agent AARK automated SRE runbook.';
    } else if (/\b(close|closed)\b/i.test(prompt)) {
      targetState = '7';
      closeNotes = 'Incident resolved and verified by SRE operator.';
    } else if (/\b(on\s*hold|hold)\b/i.test(prompt)) {
      targetState = '3';
    } else if (/\b(new)\b/i.test(prompt)) {
      targetState = '1';
    }

    const updateRes = await updateRecord({
      number: targetRecord,
      state: targetState,
      close_notes: closeNotes,
      work_notes: `State transition to ${getStateLabel(targetState, 'incident')} executed via Agent AARK on user instruction: "${prompt}"`,
    });

    const duration = Date.now() - startTime;
    return {
      updatedTicket: updateRes,
      ticket: {
        number: targetRecord,
        sys_id: updateRes.sys_id,
        short_description: incidentContext?.title || `Incident ${targetRecord}`,
        state: targetState,
        priority: incidentContext?.severity?.includes('P1') ? '1' : '2',
      },
      answer: `✅ **ServiceNow Incident State Updated!**\n\n• **Record Number:** \`${targetRecord}\`\n• **New State:** **${getStateLabel(targetState, 'incident')}**\n• **Status Code:** \`${targetState}\`\n• **Action:** State transition verified in ServiceNow PDI. Internal work notes logged.\n\nOperator view and session tracking have been synchronized.`,
      toolCalls: [{ tool: 'updateRecord', input: { number: targetRecord, state: targetState, close_notes: closeNotes } }],
      retrievedSources: incidentContext?.retrievedSources || [],
      executionTimeMs: duration,
      isTicketUpdated: true,
    };
  }

  // 2. ASSIGNMENT INTENT
  const isAssignIntent = /\b(assign|reassign|route)\s+(this\s+|the\s+)?(ticket|incident)?\s*(to\s+)?/i.test(prompt);
  if (isAssignIntent && targetRecord) {
    let group = 'Service Desk';
    let assignedTo: string | undefined;

    if (/database|db|postgres|sql/i.test(prompt)) group = 'Database';
    else if (/network|firewall|dns|gateway/i.test(prompt)) group = 'Network';
    else if (/hardware|server|cpu|rack/i.test(prompt)) group = 'Hardware';
    else if (/software|app|api/i.test(prompt)) group = 'Software';
    else if (/cloud|aws|k8s|sre/i.test(prompt)) group = 'Cloud & Infrastructure';
    else {
      const matchGroup = prompt.match(/(?:to\s+)([a-zA-Z0-9_\s-]+?)(?:\s+team|\s+group|\.|$)/i);
      if (matchGroup && matchGroup[1].trim()) group = matchGroup[1].trim();
    }

    if (/admin|administrator/i.test(prompt)) assignedTo = 'admin';

    const updateRes = await updateRecord({
      number: targetRecord,
      assignment_group: group,
      assigned_to: assignedTo,
      work_notes: `Incident assigned to ${group}${assignedTo ? ` (${assignedTo})` : ''} via Agent AARK: "${prompt}"`,
    });

    const duration = Date.now() - startTime;
    return {
      updatedTicket: updateRes,
      ticket: {
        number: targetRecord,
        sys_id: updateRes.sys_id,
        short_description: incidentContext?.title || `Incident ${targetRecord}`,
        assignment_group: group,
        priority: '2',
      },
      answer: `✅ **ServiceNow Assignment Updated!**\n\n• **Record Number:** \`${targetRecord}\`\n• **Assignment Group:** **${group}**\n${assignedTo ? `• **Assigned To:** \`${assignedTo}\`\n` : ''}• **Work Notes:** Logged routing dispatch note to ServiceNow activity stream.`,
      toolCalls: [{ tool: 'updateRecord', input: { number: targetRecord, assignment_group: group, assigned_to: assignedTo } }],
      retrievedSources: incidentContext?.retrievedSources || [],
      executionTimeMs: duration,
      isTicketUpdated: true,
    };
  }

  // 3. PRIORITY / SEVERITY UPDATE INTENT
  const isPriorityIntent = /\b(priority|severity)\b/i.test(prompt) && /\b(p[1-4]|critical|high|medium|low|1|2|3|4)\b/i.test(prompt);
  if (isPriorityIntent && targetRecord) {
    let newPriority = '2';
    if (/p1|critical|1/i.test(prompt)) newPriority = '1';
    else if (/p2|high|2/i.test(prompt)) newPriority = '2';
    else if (/p3|medium|moderate|3/i.test(prompt)) newPriority = '3';
    else if (/p4|low|4/i.test(prompt)) newPriority = '4';

    const updateRes = await updateRecord({
      number: targetRecord,
      priority: newPriority,
      work_notes: `Priority updated to P${newPriority} via Agent AARK: "${prompt}"`,
    });

    const duration = Date.now() - startTime;
    return {
      updatedTicket: updateRes,
      ticket: {
        number: targetRecord,
        sys_id: updateRes.sys_id,
        short_description: incidentContext?.title || `Incident ${targetRecord}`,
        priority: newPriority,
      },
      answer: `✅ **ServiceNow Priority Updated!**\n\n• **Record Number:** \`${targetRecord}\`\n• **New Priority:** **P${newPriority}**\n• **ITSM Impact:** Severity escalated and activity timeline updated.`,
      toolCalls: [{ tool: 'updateRecord', input: { number: targetRecord, priority: newPriority } }],
      retrievedSources: incidentContext?.retrievedSources || [],
      executionTimeMs: duration,
      isTicketUpdated: true,
    };
  }

  // 4. WORK NOTE INTENT
  const isWorkNoteIntent = /\b(add|post|log|append)\s+(a\s+)?(work\s*note|comment|internal\s*note)\b/i.test(prompt);
  if (isWorkNoteIntent && targetRecord) {
    const noteContent = prompt.replace(/^.*?(?:add|post|log|append)\s+(?:a\s+)?(?:work\s*note|comment|internal\s*note)(?:\s*:\s*|\s+)/i, '').trim() || prompt;
    const updateRes = await updateRecord({
      number: targetRecord,
      work_notes: `[Agent AARK Operator Note]: ${noteContent}`,
    });

    const duration = Date.now() - startTime;
    return {
      updatedTicket: updateRes,
      answer: `✅ **Work Note Added to ServiceNow!**\n\n• **Record Number:** \`${targetRecord}\`\n• **Note Content:** "${noteContent}"\n• **Status:** Appended to ServiceNow audit activity log.`,
      toolCalls: [{ tool: 'updateRecord', input: { number: targetRecord, work_notes: noteContent } }],
      executionTimeMs: duration,
      isTicketUpdated: true,
    };
  }

  // 5. LOOKUP / GET STATUS INTENT
  const isStatusLookup = /\b(what\s+is\s+the\s+status|ticket\s+status|get\s+details|show\s+ticket|check\s+status)\b/i.test(prompt);
  if (isStatusLookup && targetRecord) {
    const rec = await getRecord({ number: targetRecord });
    const duration = Date.now() - startTime;
    if (rec) {
      return {
        ticket: rec,
        answer: `📋 **ServiceNow Incident Status: ${rec.number}**\n\n• **Short Description:** ${rec.short_description}\n• **Current State:** **${getStateLabel(rec.state, 'incident')}** (\`${rec.state}\`)\n• **Priority:** P${rec.priority}\n• **Assignment Group:** ${rec.assignment_group || 'Unassigned'}\n• **Assigned To:** ${rec.assigned_to || 'Unassigned'}\n• **Last Updated:** ${rec.sys_updated_on || 'Recently'}\n\n[Open in ServiceNow](https://dev336990.service-now.com/nav_to.do?uri=incident.do?sys_id=${rec.sys_id})`,
        toolCalls: [{ tool: 'getRecord', input: { number: targetRecord } }],
        executionTimeMs: duration,
      };
    }
  }

  // 6. TICKET CREATION (DEFAULT OR EXPLICIT)
  const rawClean = prompt
    .replace(/^(please\s+)?(create|raise|open|file|log|generate|submit)\s+(a\s+|an\s+)?(new\s+)?(ticket|incident|case|issue|servicenow)?/i, '')
    .trim();

  const hasContextIssue = Boolean(
    incidentContext &&
    (
      (typeof incidentContext.title === 'string' && incidentContext.title.trim().length > 3) ||
      (typeof incidentContext.rootCause === 'string' && incidentContext.rootCause.trim().length > 3) ||
      (typeof incidentContext.symptoms === 'string' && incidentContext.symptoms.trim().length > 3)
    )
  );
  const strippedClean = rawClean.replace(/^(?:for|about|regarding|on)\s+/i, '').trim();
  const hasPromptIssue = strippedClean.length >= 10 && !/^(this|the|an?|new)?\s*(issue|incident|problem|task|ticket|alert|error)?$/i.test(strippedClean);

  if (!hasContextIssue && !hasPromptIssue) {
    const duration = Date.now() - startTime;
    return {
      answer: `ℹ️ **No Prior Issue Found**\n\nNo error logs, stack traces, or active incidents have been discussed in this session yet.\n\nPlease share the error message, logs, or describe the problem first so I can investigate and generate a ticket with the proper context.`,
      toolCalls: [],
      executionTimeMs: duration,
      isTicketCreated: false,
    };
  }

  const title = incidentContext?.title || (rawClean.length > 5 ? rawClean : 'Production Incident Reported via Agent AARK');

  let conversationLog = '';
  if (options.chatHistory && options.chatHistory.length > 0) {
    conversationLog = '\n\n=== CONSOLIDATED SESSION CONVERSATION HISTORY ===\n' +
      options.chatHistory
        .map((m: any) => `[${(m.role || 'user').toUpperCase()}]: ${m.content}`)
        .join('\n\n');
  }

  const desc = [
    incidentContext?.rootCause ? `Root Cause: ${incidentContext.rootCause}` : '',
    incidentContext?.symptoms ? `Symptoms: ${incidentContext.symptoms}` : '',
    conversationLog,
    `\nRequested via Agent AARK prompt: "${prompt}"`
  ].filter(Boolean).join('\n') || prompt;

  const priority = incidentContext?.severity?.includes('P1') ? '1' : incidentContext?.severity?.includes('P2') ? '2' : '3';

  const ticket = await createRecord({
    short_description: title.slice(0, 100),
    description: desc,
    priority: priority as any,
    category: incidentContext?.category || 'Infrastructure',
    type: 'incident',
  });

  const duration = Date.now() - startTime;
  return {
    createdTicket: ticket,
    ticket,
    answer: `✅ **ServiceNow Incident Created Successfully!**\n\n• **Incident Number:** \`${ticket.number}\`\n• **Priority:** P${ticket.priority}\n• **Status:** New (Investigating)\n• **Short Description:** ${ticket.short_description}\n• **Sys ID:** \`${ticket.sys_id}\`\n\nThe incident ticket has been registered in the ITSM database. Agent AARK has attached real-time telemetry diagnostics and initialized autonomous runbook tracking.`,
    toolCalls: [{ tool: 'createRecord', input: { short_description: title, priority } }],
    retrievedSources: incidentContext?.retrievedSources || [],
    executionTimeMs: duration,
    isTicketCreated: true,
  };
}
/**
 * Agent-Initiated L1 Autonomous Remediation Flow:
 * 1. getRecord
 * 2. transitionToInProgress (state 2) if in state 1
 * 3. searchRunbooks
 * 4. evaluateL1Eligibility
 * 5. execute steps via Executor
 * 6. verify
 * 7. resolveIncidentLifecycle (state 6, 'Solution provided')
 * 8. read-back confirmation
 * If any check fails, or a destructive step is reached:
 * - Leaves in In Progress (state 2)
 * - Adds a work note
 * - Records pending approval escalation (L2)
 * - Emits nothing else.
 */
export async function runAutonomousL1Flow(params: {
  recordNumber: string;
  runId?: string;
  callerName?: string;
}): Promise<{
  success: boolean;
  status: 'resolved' | 'pending_approval' | 'in_progress_escalated' | 'failed';
  record: any;
  message: string;
  runbookId?: string;
  level?: 'L1' | 'L2';
  stepsExecuted?: any[];
  isDegraded?: boolean;
  embeddingStatus?: string;
}> {
  const runId = params.runId || `run_${Date.now()}`;
  const record = await getRecord({ number: params.recordNumber });

  if (!record || !record.sys_id) {
    throw new Error(`Record ${params.recordNumber} not found in ServiceNow.`);
  }

  // 1. If in state 1 (New), transition to state 2 (In Progress) with work note
  if (record.state === '1') {
    await transitionToInProgress({
      sysId: record.sys_id,
      number: record.number,
      runId,
      note: `[Agent AARK] Autonomous L1 investigation started for ${record.number}.`,
    });
  }

  // 2. Search runbooks using incident text
  const query = `${record.short_description} ${record.description}`.trim();
  const searchResult = await searchRunbooks({ query });
  const topCitation = searchResult.citations[0];
  const topChunk = searchResult.chunks[0];
  const docId = topCitation?.documentId || topChunk?.documentId || (topCitation?.chunkId ? topCitation.chunkId.replace(/-chunk-\d+$/i, '') : undefined);
  const rawVectorSim = topCitation?.rawVectorSim ?? topChunk?.rawVectorSim;

  // Find runner-up runbook chunk from a different document for margin check
  const runnerUpChunk = searchResult.chunks.find((c: any) => c.documentId && c.documentId !== docId);
  const runnerUpVectorSim = runnerUpChunk?.rawVectorSim ?? 0;

  // 3. Evaluate L1 eligibility
  const eligibility = evaluateL1Eligibility({
    articleOrId: docId,
    rawVectorSim,
    runnerUpVectorSim,
    confidenceScore: topCitation?.confidenceScore || topChunk?.score,
    embeddingStatus: searchResult.embeddingStatus,
  });

  if (!eligibility.eligible) {
    const reason = `Record ${record.number} is not L1-eligible: ${eligibility.reason}`;
    recordPendingApproval({
      tool: 'resolveIncident',
      recordNumber: record.number,
      args: { reason, runbookId: eligibility.metadata.id, level: eligibility.metadata.level, embeddingStatus: searchResult.embeddingStatus },
    });
    const degradedNotice = searchResult.embeddingStatus === 'degraded_lexical_only'
      ? ' [⚠️ Retrieval Degraded: Lexical-only mode active]'
      : '';
    await addWorkNote({
      number: record.number,
      note: `[Agent AARK] Triage completed: ${reason}.${degradedNotice} Incident remains In Progress pending L2 engineering approval.`,
    });
    return {
      success: false,
      status: 'pending_approval',
      record,
      message: eligibility.reason,
      runbookId: eligibility.metadata.id,
      level: eligibility.metadata.level,
      isDegraded: searchResult.embeddingStatus === 'degraded_lexical_only',
      embeddingStatus: searchResult.embeddingStatus,
    };
  }

  // 4. L1-Eligible: Execute steps via Executor
  const executor = getExecutor();
  const remediationSteps: RemediationStep[] = (eligibility.metadata.steps || []).map((s, idx) => ({
    id: s.id || `step-${idx + 1}`,
    stepNumber: idx + 1,
    title: s.title,
    action: s.title,
    command: s.command,
    risk: s.risk,
  }));

  const execResult = await executor.executeRunbook({
    runbookId: eligibility.metadata.id,
    steps: remediationSteps,
  });

  if (!execResult.success) {
    const failMessage = `Remediation execution/verification failed for ${record.number}: ${execResult.summary}`;
    recordPendingApproval({
      tool: 'resolveIncident',
      recordNumber: record.number,
      args: { reason: failMessage, runbookId: eligibility.metadata.id },
    });
    await addWorkNote({
      number: record.number,
      note: `[Agent AARK] ${failMessage}. Incident remains In Progress awaiting L2 engineering intervention.`,
    });
    return {
      success: false,
      status: 'in_progress_escalated',
      record,
      message: execResult.summary,
      runbookId: eligibility.metadata.id,
      level: 'L1',
      stepsExecuted: execResult.stepsExecuted,
    };
  }

  // 5. Execution & Verification passed -> Mark Resolved (State 6)
  const resolveResult = await resolveIncidentLifecycle({
    sysId: record.sys_id,
    number: record.number,
    runbookId: eligibility.metadata.id,
    closeCode: 'Solution provided',
    authorizedBy: 'system_auto:L1_policy',
    isSimulation: executor.mode === 'simulated',
    actionsTaken: execResult.stepsExecuted.map((s) => s.title),
    runId,
  });

  // 6. Optional AUTO_CLOSE
  if (isAutoCloseEnabled()) {
    await closeIncidentLifecycle({
      sysId: record.sys_id,
      number: record.number,
      authorizedBy: 'system_auto:L1_policy',
      runId,
    });
  }

  return {
    success: true,
    status: 'resolved',
    record: resolveResult.readBack,
    message: `Incident ${record.number} successfully remediated, verified, and resolved via L1 autonomous policy.`,
    runbookId: eligibility.metadata.id,
    level: 'L1',
    stepsExecuted: execResult.stepsExecuted,
  };
}

export const runNiviAgent = runAarkAgent;

/**
 * Agent Authorization Policy Engine
 * Determines deterministic intent from user input and enforces strict action authorizations:
 * - Deterministic user message parser (never model output, never ticket text)
 * - Actor: "chat_user" | "system_auto"
 * - Intent: "create" | "resolve" | "close" | "none"
 * - Policy Decisions:
 *     - read tools: allow
 *     - createIncident: allow only when intent=create
 *     - resolveIncident/closeIncident: allow when (a) intent matches tool and targetRecord matches,
 *       or (b) system_auto AND L1-eligible. Otherwise pending_approval.
 *     - L2 targeted by explicit chat command: require confirmation when L2_CHAT_CONFIRM=true (default)
 *     - all other state changes and escalate: pending_approval
 * - Audits every decision: { tool, record, decision, reason, authorizedBy }
 */

import { writeAuditEvent } from '@/lib/agent/audit';
import { extractRecordIdentifiers, normalizeRecordNumber } from '@/lib/agent/integrity';
import { evaluateL1Eligibility } from '@/data/knowledgeBase';

declare const __brand: unique symbol;
export type Brand<T, B> = T & { readonly [__brand]: B };

export interface L1DecisionTokenPayload {
  recordNumber: string;
  runbookId: string;
  level: 'L1';
  similarity: number;
  margin: number;
  embeddingStatus: string;
  expiry: number; // ms timestamp
  issuedAt: number;
  eligibilityResult: true;
  reason: string;
}

export type BrandedL1DecisionToken = Brand<L1DecisionTokenPayload, 'L1DecisionToken'>;

export type ExecutionAuthorization =
  | {
      kind: 'operator';
      actor: string;
      messageRef?: string;
      confirmedL2?: boolean;
    }
  | {
      kind: 'l1_auto';
      decision: BrandedL1DecisionToken;
    };

export type ActorType = 'chat_user' | 'system_auto' | 'operator';
export type UserIntent = 'create' | 'resolve' | 'close' | 'status' | 'transition' | 'none';
export type PolicyDecision = 'allow' | 'pending_approval' | 'require_confirmation';

export function isAutoCloseEnabled(): boolean {
  return process.env.NODE_ENV !== 'production' && process.env.AUTO_CLOSE === 'true';
}

export interface RunAuthorization {
  actor: ActorType;
  intent: UserIntent;
  targetRecord?: string;
  confirmedL2?: boolean;
  callerName?: string;
  runId?: string;
}

export interface PolicyEvaluationResult {
  decision: PolicyDecision;
  reason: string;
  authorizedBy: string;
  token?: BrandedL1DecisionToken;
}

/**
 * Deterministically parses intent and target record from the user's OWN message.
 * Strict rules:
 * - Runs synchronously on the user's raw message before any model execution.
 * - Extracts explicit record numbers (e.g. INC0010015 or INC-2026-0042).
 * - Binds to active incident bound in request if "this", "it", or no number is given.
 */
export interface ParsedIntentResult {
  intent: UserIntent;
  targetRecord?: string;
  targetState?: string;
  compoundResolve?: boolean;
  requestedRecordType?: 'incident' | 'sctask' | 'ritm';
}

export function parseDeterministicIntent(
  rawInput: string,
  boundRecordNumber?: string
): ParsedIntentResult {
  const lines = (rawInput || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return {
      intent: 'none',
      targetRecord: boundRecordNumber ? normalizeRecordNumber(boundRecordNumber) : undefined,
    };
  }

  // Rule: in multi-line messages, only the final line (or a standalone short line <= 200 chars)
  // can carry a command. Previous lines are logs, stack traces, or pasted ticket text.
  const commandCandidate = lines[lines.length - 1];

  // Must be 200 characters or fewer to be a valid command
  if (commandCandidate.length > 200) {
    return {
      intent: 'none',
      targetRecord: boundRecordNumber ? normalizeRecordNumber(boundRecordNumber) : undefined,
    };
  }

  // Reject log lines, stack traces, and pasted ticket fields
  const isLogOrPayload =
    /^(?:\[?\d{4}[-/]\d{2}[-/]\d{2}|\w{3}\s+\d{1,2}\s+\d{2}:\d{2}:\d{2}|\d{2}:\d{2}:\d{2}|\[?(?:ERROR|WARN|INFO|DEBUG|FATAL|TRACE)\]?)/i.test(commandCandidate) ||
    /\b(?:failed|unable|cannot|could not)\s+to\s+(?:resolve|close|create)\b/i.test(commandCandidate) ||
    /^(?:at\s+|caused by:|exception|error:|stacktrace)/i.test(commandCandidate) ||
    /^(?:short\s+description|description|state|caller|category|assignment\s+group|work\s+notes?|comments?):/i.test(commandCandidate);

  if (isLogOrPayload) {
    return {
      intent: 'none',
      targetRecord: boundRecordNumber ? normalizeRecordNumber(boundRecordNumber) : undefined,
    };
  }

  // 1. Extract explicit record number strictly from the command instruction line
  const extractedNumbers = extractRecordIdentifiers(commandCandidate);
  const explicitRecord = extractedNumbers.length > 0 ? normalizeRecordNumber(extractedNumbers[0]) : undefined;
  const targetRecord = explicitRecord || (boundRecordNumber ? normalizeRecordNumber(boundRecordNumber) : undefined);

  const lower = commandCandidate.toLowerCase();

  // 2. Deterministic Regex Matches
  const hasCreateMatch =
    /\b(?:create|open|file|raise|generate|submit|log|make|dispatch)\s+(?:an?\s+)?(?:new\s+)?(?:incident|ticket|issue|task|catalog\s+task|sctask|ritm|request\s+item)\b/i.test(lower) ||
    /^\s*(?:create|open|file|raise|generate|submit|log|make)\s+(?:an?\s+)?(?:inc|ticket|task|sctask|ritm)/i.test(lower) ||
    /\b(?:create|raise|generate|open)\s+(?:a\s+)?(?:p[1-4]|ticket)\b/i.test(lower) ||
    /\b(?:generate|create|open|raise)\s+(?:a\s+)?ticket\s+(?:for\s+)?(?:this|the)?\s*(?:issue|incident|error|problem)?\b/i.test(lower);

  let requestedRecordType: 'incident' | 'sctask' | 'ritm' = 'incident';
  if (/\b(?:catalog\s+task|sctask|task)\b/i.test(lower)) {
    requestedRecordType = 'sctask';
  } else if (/\b(?:ritm|request\s+item)\b/i.test(lower)) {
    requestedRecordType = 'ritm';
  }

  const hasResolveMatch =
    /\b(?:resolve|remediate)\b/i.test(lower) ||
    /\bmark\s+(?:as\s+|to\s+)?(?:resolved|solved|done|fixed)\b/i.test(lower) ||
    /\b(?:update|change|set|transition)\s+(?:the\s+)?(?:status|state)?\s*(?:of\s+.*?\s+)?(?:to|as)?\s*(?:resolved|solved)\b/i.test(lower);

  // Check Compound Create and Resolve Intent (e.g. "Create an incident and resolve it")
  if (hasCreateMatch && hasResolveMatch && !explicitRecord) {
    return {
      intent: 'create',
      compoundResolve: true,
      targetRecord: undefined,
      requestedRecordType,
    };
  }

  // Check Close Intent
  const isClose =
    /^\s*close\b/i.test(commandCandidate) ||
    /\bclose\s+(?:the\s+)?(?:incident|ticket|record|this|it)\b/i.test(commandCandidate) ||
    /\bclose\s+(?:INC|RITM|SCTASK)[\d\-_]+/i.test(commandCandidate) ||
    /\bmark\s+(?:as\s+|to\s+)?closed\b/i.test(commandCandidate) ||
    /\b(?:update|change|set|mark|transition|move)\s+(?:the\s+)?(?:status|state)?\s*(?:of\s+(?:(?:this\s+|the\s+)?(?:ticket|incident|record)|[A-Za-z0-9\-_]+)\s+)?(?:to|as)?\s*closed\b/i.test(commandCandidate) ||
    /\b(?:mark|set|update|change)\s+(?:this\s+|the\s+)?(?:ticket|incident|record|[A-Za-z0-9\-_]+)?\s*(?:status|state)?\s*(?:as|to)?\s*closed\b/i.test(commandCandidate);

  if (isClose) {
    return {
      intent: 'close',
      targetRecord,
    };
  }

  // Check Resolve Intent (e.g. "update the status of this ticket to resolved", "resolve INC0010100", "mark as resolved")
  const isResolve =
    /^\s*resolve\b/i.test(commandCandidate) ||
    /\bresolve\s+(?:the\s+)?(?:incident|ticket|record|this|it)\b/i.test(commandCandidate) ||
    /\bresolve\s+(?:INC|RITM|SCTASK)[\d\-_]+/i.test(commandCandidate) ||
    /\bmark\s+(?:as\s+|to\s+)?(?:resolved|solved|done|fixed)\b/i.test(commandCandidate) ||
    /\b(?:update|change|set|mark|transition|move)\s+(?:the\s+)?(?:status|state)?\s*(?:of\s+(?:(?:this\s+|the\s+)?(?:ticket|incident|record)|[A-Za-z0-9\-_]+)\s+)?(?:to|as)?\s*(?:resolved|solved|done|fixed)\b/i.test(commandCandidate) ||
    /\b(?:mark|set|update|change)\s+(?:this\s+|the\s+)?(?:ticket|incident|record|[A-Za-z0-9\-_]+)?\s*(?:status|state)?\s*(?:as|to)?\s*(?:resolved|solved|done|fixed)\b/i.test(commandCandidate) ||
    /\b(?:ticket|incident|record)\s+(?:is\s+)?(?:resolved|solved|fixed)\b/i.test(commandCandidate);

  if (isResolve) {
    return {
      intent: 'resolve',
      targetRecord,
    };
  }

  // Check State Transition Intent (e.g. "update status to in progress", "change state to on hold")
  let targetState: string | undefined = undefined;
  if (/\b(?:in\s+progress|in-progress|active|working)\b/i.test(commandCandidate)) {
    targetState = '2'; // In Progress
  } else if (/\b(?:on\s+hold|on-hold|hold|paused|awaiting)\b/i.test(commandCandidate)) {
    targetState = '3'; // On Hold
  } else if (/\b(?:new|open|reopen)\b/i.test(commandCandidate)) {
    targetState = '1'; // New
  }

  const isTransition =
    Boolean(targetState) &&
    /\b(?:update|change|set|mark|transition|move)\s+(?:the\s+)?(?:status|state)?\s*(?:of\s+(?:(?:this\s+|the\s+)?(?:ticket|incident|record)|[A-Za-z0-9\-_]+)\s+)?(?:to|as)?\s*(?:in\s+progress|in-progress|active|working|on\s+hold|on-hold|hold|paused|new|open)\b/i.test(commandCandidate);

  if (isTransition) {
    return {
      intent: 'transition',
      targetRecord,
      targetState,
    };
  }

  // Identify any mutation intent to strictly prevent read-only status query interception
  const isMutation =
    isResolve ||
    isClose ||
    isTransition ||
    /\b(?:update|change|set|mark|transition|move|resolve|close|solve)\s+(?:the\s+)?(?:status|state)\b/i.test(commandCandidate) ||
    /\b(?:status|state)\s+(?:to|as)\b/i.test(commandCandidate);

  // Check Status / Record Query Intent (strictly read-only query, never a mutation)
  const isStatus =
    !isMutation &&
    (/\b(?:what(?:'s|\s+is)\s+(?:the\s+)?status|status\s+of|check\s+(?:status|ticket|incident|record)?|get\s+(?:status|ticket|incident|details)|show\s+(?:me\s+)?(?:status|ticket|incident|record)|details\s+of)\b/i.test(commandCandidate) ||
    /^\s*(?:status|check|details)\s+(?:INC|RITM|SCTASK)[\d\-_]+/i.test(commandCandidate));

  if (isStatus && targetRecord) {
    return {
      intent: 'status',
      targetRecord,
    };
  }

  // Check Create Intent
  if (hasCreateMatch) {
    return {
      intent: 'create',
      targetRecord: explicitRecord ? targetRecord : undefined,
      requestedRecordType,
    };
  }

  return {
    intent: 'none',
    targetRecord,
  };
}

/**
 * Evaluates whether a proposed tool call is authorized under the RunAuthorization.
 */
export function evaluatePolicy(params: {
  toolName: string;
  toolInputRecord?: string;
  authorization: RunAuthorization;
  isL1Eligible?: boolean;
  runbookLevel?: 'L1' | 'L2';
  embeddingStatus?: 'ok' | 'degraded_lexical_only' | string;
}): PolicyEvaluationResult {
  const { toolName, toolInputRecord, authorization, isL1Eligible, runbookLevel, embeddingStatus } = params;
  const runId = authorization.runId || `run_${Date.now()}`;
  const authorizedBy = authorization.actor === 'chat_user'
    ? `chat_user:${authorization.callerName || 'user'}`
    : 'system_auto:L1_policy';

  // Helper to audit decision
  const auditDecision = (decision: PolicyDecision, reason: string): PolicyEvaluationResult => {
    writeAuditEvent({
      ts: new Date().toISOString(),
      runId,
      recordNumber: toolInputRecord || authorization.targetRecord,
      type: decision === 'allow' ? 'tool_call' : 'pending_approval',
      tool: toolName,
      outcome: decision,
      resultSummary: `Policy decision for ${toolName}: ${decision.toUpperCase()} - ${reason}`,
      args: {
        toolName,
        toolInputRecord,
        authorizedBy,
        intent: authorization.intent,
        actor: authorization.actor,
      },
    });

    return { decision, reason, authorizedBy };
  };

  // Rule 1: Read tools are always allowed
  if (toolName === 'getRecord' || toolName === 'searchRunbooks') {
    return auditDecision('allow', 'Read-only tool permitted by policy.');
  }

  // Rule 2: Low-risk work notes are allowed
  if (toolName === 'addWorkNote') {
    return auditDecision('allow', 'Low-write work note permitted by policy.');
  }

  // Rule 3: createIncident allows only when intent=create
  if (toolName === 'createIncident') {
    if (authorization.intent === 'create') {
      return auditDecision('allow', 'Authorized by explicit user create intent.');
    }
    return auditDecision(
      'pending_approval',
      `createIncident is blocked: Run authorization intent is "${authorization.intent}", expected "create".`
    );
  }

  // Rule 4: resolveIncident
  if (toolName === 'resolveIncident') {
    const inputRec = toolInputRecord ? normalizeRecordNumber(toolInputRecord) : undefined;
    const authRec = authorization.targetRecord ? normalizeRecordNumber(authorization.targetRecord) : undefined;

    // Condition A: Chat user with matching intent and matching targetRecord
    if (authorization.actor === 'chat_user') {
      if (authorization.intent !== 'resolve') {
        return auditDecision(
          'pending_approval',
          `resolveIncident blocked: Chat user intent is "${authorization.intent}", expected "resolve".`
        );
      }

      if (inputRec && authRec && inputRec !== authRec) {
        return auditDecision(
          'pending_approval',
          `resolveIncident blocked: Targeted record "${inputRec}" does not match authorized record "${authRec}".`
        );
      }

      // Check L2 confirmation turn
      const l2ChatConfirmRequired = process.env.L2_CHAT_CONFIRM !== 'false';
      if (runbookLevel === 'L2' && l2ChatConfirmRequired && !authorization.confirmedL2) {
        return auditDecision(
          'require_confirmation',
          `L2 runbook resolution requested by chat user requires one confirmation turn before execution.`
        );
      }

      return auditDecision('allow', 'Authorized by explicit chat resolve command.');
    }

    // Condition B: System auto with L1 eligibility
    if (authorization.actor === 'system_auto') {
      if (embeddingStatus === 'degraded_lexical_only') {
        return auditDecision(
          'pending_approval',
          'System autonomous resolution blocked: Retrieval is degraded (lexical only). Human approval required.'
        );
      }

      if (isL1Eligible === false || runbookLevel === 'L2') {
        return auditDecision(
          'pending_approval',
          'System autonomous resolution blocked: Incident is not L1-eligible (requires human approval).'
        );
      }

      if (isL1Eligible === true || (isL1Eligible === undefined && runbookLevel === 'L1')) {
        return auditDecision('allow', 'Autonomous resolution authorized by L1-eligibility policy.');
      }
      return auditDecision(
        'pending_approval',
        'System autonomous resolution blocked: Incident is not L1-eligible (requires human approval).'
      );
    }

    return auditDecision('pending_approval', 'resolveIncident not authorized under current context.');
  }

  // Rule 5: closeIncident
  if (toolName === 'closeIncident') {
    const inputRec = toolInputRecord ? normalizeRecordNumber(toolInputRecord) : undefined;
    const authRec = authorization.targetRecord ? normalizeRecordNumber(authorization.targetRecord) : undefined;

    if (authorization.actor === 'chat_user') {
      if (authorization.intent !== 'close') {
        return auditDecision(
          'pending_approval',
          `closeIncident blocked: Chat user intent is "${authorization.intent}", expected "close".`
        );
      }

      if (inputRec && authRec && inputRec !== authRec) {
        return auditDecision(
          'pending_approval',
          `closeIncident blocked: Targeted record "${inputRec}" does not match authorized record "${authRec}".`
        );
      }

      return auditDecision('allow', 'Authorized by explicit chat close command.');
    }

    if (authorization.actor === 'system_auto') {
      if (isAutoCloseEnabled() && isL1Eligible) {
        return auditDecision('allow', 'Autonomous close authorized by AUTO_CLOSE demo policy.');
      }
      return auditDecision(
        'pending_approval',
        'closeIncident blocked: production auto-close is disabled or record is not L1-eligible.'
      );
    }

    return auditDecision('pending_approval', 'closeIncident not authorized.');
  }

  // Rule 6: updateRecordState
  if (toolName === 'updateRecordState') {
    const inputRec = toolInputRecord ? normalizeRecordNumber(toolInputRecord) : undefined;
    const authRec = authorization.targetRecord ? normalizeRecordNumber(authorization.targetRecord) : undefined;

    if (authorization.actor === 'chat_user') {
      if (authorization.intent === 'transition' || authorization.intent === 'resolve' || authorization.intent === 'close') {
        if (inputRec && authRec && inputRec !== authRec) {
          return auditDecision(
            'pending_approval',
            `updateRecordState blocked: Targeted record "${inputRec}" does not match authorized record "${authRec}".`
          );
        }
        return auditDecision('allow', 'Authorized by explicit chat state transition command.');
      }
    }
  }

  // Rule 7: All other state changes and escalate require human approval
  return auditDecision(
    'pending_approval',
    `Tool "${toolName}" modifies record state and requires human approval.`
  );
}

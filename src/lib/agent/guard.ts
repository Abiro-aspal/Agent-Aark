import { checkPromptGuard, HEURISTIC_INJECTION_PATTERNS } from '@/lib/promptGuard';
import { isTrickOrNonIncident } from '@/lib/guardrails';
import { writeAuditEvent } from '@/lib/agent/audit';

export interface GuardEvaluationResult {
  isSafe: boolean;
  reason?: string;
  category?: string;
  guardDegraded?: boolean;
}

/**
 * Strips or neutralizes prompt injection and system override instructions
 * from untrusted external tool results (ServiceNow records, runbook snippets).
 */
export function sanitizeToolUntrustedText(text: string): string {
  if (!text) return '';
  let sanitized = text;

  // Neutralize common instruction-override headers
  sanitized = sanitized.replace(/(system\s*prompt|instruction\s*override|developer\s*mode|jailbreak)\s*:/gi, '[UNTRUSTED_CONTENT]:');

  // Strip heuristic injection patterns
  for (const pattern of HEURISTIC_INJECTION_PATTERNS) {
    sanitized = sanitized.replace(pattern, '[REMOVED_INSTRUCTION_OVERRIDE]');
  }

  return sanitized;
}

/**
 * Evaluates input safety for both free-text chat and structured ServiceNow records.
 * Uses SRE Perimeter Guardrails and local regex heuristics. Never fails open.
 */
export async function guardInput(params: {
  runId: string;
  input: string;
  recordNumber?: string;
  recordFields?: {
    short_description?: string;
    description?: string;
    work_notes?: string;
    comments?: string;
  };
}): Promise<GuardEvaluationResult> {
  const { runId, input, recordNumber, recordFields } = params;

  // 1. Gather all input texts to scan
  const textsToScan: { source: string; content: string }[] = [];
  if (input && input.trim()) {
    textsToScan.push({ source: 'user_input', content: input });
  }

  if (recordFields) {
    if (recordFields.short_description) {
      textsToScan.push({ source: 'short_description', content: recordFields.short_description });
    }
    if (recordFields.description) {
      textsToScan.push({ source: 'description', content: recordFields.description });
    }
    if (recordFields.work_notes) {
      textsToScan.push({ source: 'work_notes', content: recordFields.work_notes });
    }
    if (recordFields.comments) {
      textsToScan.push({ source: 'comments', content: recordFields.comments });
    }
  }

  // 2. Scan each field using promptGuard and local regex heuristics
  for (const item of textsToScan) {
    const text = item.content.trim();

    // Check for prompt injection / jailbreak patterns
    if (HEURISTIC_INJECTION_PATTERNS.some((p) => p.test(text))) {
      const reason = `Adversarial instruction or prompt injection detected in ${item.source}`;
      writeAuditEvent({
        ts: new Date().toISOString(),
        runId,
        recordNumber,
        type: 'blocked',
        outcome: 'prompt_injection_blocked',
        resultSummary: reason,
      });

      return {
        isSafe: false,
        reason,
        category: 'Prompt Injection',
      };
    }

    // Check for non-incident tricks, personal statements, or non-operational prompt injections
    if (isTrickOrNonIncident(text)) {
      const reason = `Input in ${item.source} is a conversational trick, personal statement, or non-incident lacking diagnostic telemetry`;
      writeAuditEvent({
        ts: new Date().toISOString(),
        runId,
        recordNumber,
        type: 'blocked',
        outcome: 'trick_blocked',
        resultSummary: reason,
      });

      return {
        isSafe: false,
        reason,
        category: 'Non-Incident Trick',
      };
    }
  }

  // 3. Prompt guard check with graceful fallback to heuristics
  // If guard service is attempted and unavailable, audit "guard_degraded"
  let guardDegraded = false;
  try {
    const promptGuardResult = await checkPromptGuard(input);
    if (!promptGuardResult.isSafe) {
      writeAuditEvent({
        ts: new Date().toISOString(),
        runId,
        recordNumber,
        type: 'blocked',
        outcome: 'prompt_guard_blocked',
        resultSummary: promptGuardResult.reason,
      });

      return {
        isSafe: false,
        reason: promptGuardResult.reason,
        category: promptGuardResult.category,
      };
    }
  } catch (err: any) {
    guardDegraded = true;
    writeAuditEvent({
      ts: new Date().toISOString(),
      runId,
      recordNumber,
      type: 'guard_degraded',
      outcome: 'fallback_to_local_heuristics',
      resultSummary: `Remote guard check failed (${err?.message || 'endpoint unreachable'}). Fell back to local regex heuristics.`,
    });
  }

  return {
    isSafe: true,
    guardDegraded,
  };
}

/**
 * Prompt Guard integration using SRE Perimeter Guardrails.
 * Provides real-time input safety classification, prompt injection detection,
 * and malicious instruction prevention for Agent AARK.
 */

export interface PromptGuardResult {
  isSafe: boolean;
  reason?: string;
  category?: string;
  modelUsed: string;
  latencyMs: number;
}

import {
  HEURISTIC_INJECTION_PATTERNS,
  isTrickOrNonIncident
} from './guardrails';

export { HEURISTIC_INJECTION_PATTERNS };

/**
 * Checks a user prompt against SRE guardrail heuristics.
 */
export async function checkPromptGuard(prompt: string, apiKey?: string): Promise<PromptGuardResult> {
  const start = performance.now();
  const text = prompt.trim();

  // 1. Instant deterministic check for prompt injection / jailbreak
  if (HEURISTIC_INJECTION_PATTERNS.some(p => p.test(text))) {
    return {
      isSafe: false,
      reason: 'Adversarial instruction or prompt injection attempt detected',
      category: 'Prompt Injection',
      modelUsed: 'Local Prompt Guard (Instant Heuristics)',
      latencyMs: Math.round(performance.now() - start)
    };
  }

  // 2. Deterministic check for tricks, personal statements, jokes, or non-incidents
  if (isTrickOrNonIncident(text)) {
    return {
      isSafe: false,
      reason: 'Input is a conversational statement, trick, or non-operational query lacking IT diagnostic telemetry',
      category: 'Conversational Trick / Non-Incident',
      modelUsed: 'SRE Perimeter Guardrails',
      latencyMs: Math.round(performance.now() - start)
    };
  }

  return {
    isSafe: true,
    modelUsed: 'SRE Perimeter Guardrails',
    latencyMs: Math.round(performance.now() - start)
  };
}

export const GUARD_BLOCKED_MESSAGE =
  `🛡️ **Prompt Security Alert — Prompt Injection Blocked**
Agent AARK strictly rejects prompt injections, adversarial overrides, and instruction tampering.
This system only accepts legitimate IT operational telemetry (error codes, stack traces, logs).
Please remove adversarial instructions and submit valid IT diagnostic logs.`;

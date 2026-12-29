import { TriageResult } from '@/types';
import { writeAuditEvent } from '@/lib/agent/audit';

export interface IdIntegrityCheckResult {
  isValid: boolean;
  violatingIdentifiers: string[];
  allowedIdentifiers: string[];
}

/**
 * Normalizes record identifiers (e.g., "inc-0010001" -> "INC0010001", "INC-2026-0042" -> "INC20260042").
 */
export function normalizeRecordNumber(raw: string): string {
  return raw.toUpperCase().replace(/[-_]/g, '').trim();
}

/**
 * Extracts all ServiceNow record identifiers from arbitrary text.
 * Matches INC, RITM, SCTASK with or without hyphens/underscores (e.g. INC0010007, INC-2026-5239).
 */
export function extractRecordIdentifiers(text: string): string[] {
  if (!text) return [];
  const matches = text.match(/\b(INC|RITM|SCTASK)[-_]?\d{4,8}\b/gi) || [];
  return Array.from(new Set(matches.map(normalizeRecordNumber)));
}

/**
 * Verifies that all record identifiers in the model's text belong to the allowed set:
 * (the input record number + any record numbers discovered in tool results during this run).
 */
export function checkIdIntegrity(params: {
  modelText: string;
  inputRecordNumber?: string;
  toolResultRecordNumbers?: string[];
}): IdIntegrityCheckResult {
  const { modelText, inputRecordNumber, toolResultRecordNumbers = [] } = params;

  const allowedSet = new Set<string>();
  if (inputRecordNumber) {
    allowedSet.add(normalizeRecordNumber(inputRecordNumber));
  }
  for (const num of toolResultRecordNumbers) {
    if (num) allowedSet.add(normalizeRecordNumber(num));
  }

  // Extract all identifiers mentioned in model text
  const foundIdentifiers = extractRecordIdentifiers(modelText);

  // If no input record is bound (pure free text chat with no tool-retrieved records),
  // model should not be hallucinating specific INC/RITM/SCTASK numbers
  const violatingIdentifiers = foundIdentifiers.filter((id) => !allowedSet.has(id));

  return {
    isValid: violatingIdentifiers.length === 0,
    violatingIdentifiers,
    allowedIdentifiers: Array.from(allowedSet),
  };
}

/**
 * Enforces programmatic overwrite of record identifiers in TriageResult
 * directly from the authoritative ServiceNow record / input context.
 */
export function enforceRecordIdIntegrity(
  triageResult: TriageResult,
  authoritativeRecord?: {
    number?: string;
    sys_id?: string;
    priority?: string;
  }
): TriageResult {
  if (!authoritativeRecord || !authoritativeRecord.number) {
    return triageResult;
  }

  const cleanNumber = authoritativeRecord.number.toUpperCase();

  // Programmatically guarantee ticketDraft fields come strictly from record
  if (triageResult.ticketDraft) {
    triageResult.ticketDraft.ticketId = cleanNumber;
    if (authoritativeRecord.priority) {
      triageResult.ticketDraft.priority = authoritativeRecord.priority;
    }
  }

  return triageResult;
}

/**
 * Handles ID integrity violation: audits "blocked" and produces a safe error response.
 */
export function buildIdViolationErrorResponse(params: {
  runId: string;
  inputRecordNumber?: string;
  violatingIdentifiers: string[];
}): { error: string; isBlocked: boolean; violationType: string } {
  const { runId, inputRecordNumber, violatingIdentifiers } = params;

  writeAuditEvent({
    ts: new Date().toISOString(),
    runId,
    recordNumber: inputRecordNumber,
    type: 'blocked',
    outcome: 'id_integrity_violation',
    resultSummary: `Blocked output containing fabricated or unassigned record IDs: ${violatingIdentifiers.join(', ')}`,
  });

  return {
    error: `Security Alert: ID Integrity Violation. The model referenced unauthorized or unassigned record identifier(s) [${violatingIdentifiers.join(', ')}]. Expected context record: "${inputRecordNumber || 'None'}". Response blocked.`,
    isBlocked: true,
    violationType: 'id_integrity_violation',
  };
}

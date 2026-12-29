import fs from 'fs';
import path from 'path';

export type AuditEventType =
  | 'run_start'
  | 'tool_call'
  | 'tool_result'
  | 'pending_approval'
  | 'blocked'
  | 'guard_degraded'
  | 'retrieval_degraded'
  | 'writeback'
  | 'retry'
  | 'ungrounded'
  | 'priority_mismatch'
  | 'output_invalid'
  | 'run_end';

export interface AuditEvent {
  ts: string;
  runId: string;
  recordNumber?: string;
  type: AuditEventType;
  tool?: string;
  risk?: string;
  args?: unknown;
  details?: unknown;
  resultSummary?: string;
  latencyMs?: number;
  outcome?: string;
}

const MAX_RING_BUFFER_SIZE = 500;
const MAX_PAYLOAD_BYTES = 2048; // 2 KB

// In-memory ring buffer
const ringBuffer: AuditEvent[] = [];

/**
 * Redacts secrets (nvapi-, JWT, Bearer tokens, passwords, authorization headers)
 * and truncates payloads to 2KB.
 */
export function redactSecrets(input: unknown): unknown {
  if (input === null || input === undefined) return input;

  if (typeof input === 'string') {
    let text = input;

    // 1. Redact NVIDIA API keys
    text = text.replace(/nvapi-[A-Za-z0-9_-]+/g, '[REDACTED_NVAPI_KEY]');

    // 2. Redact JWT tokens (eyJ...)
    text = text.replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, '[REDACTED_JWT]');

    // 3. Redact Bearer tokens
    text = text.replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED_TOKEN]');

    // 4. Redact password, secret, token, api_key fields/values in key-value format
    text = text.replace(
      /(password|passwd|secret|api_?key|token|auth_?token|client_?secret)\s*[:=]\s*["']?([^"',;\s]+)["']?/gi,
      '$1: "[REDACTED]"'
    );

    // 5. Redact Authorization header strings
    text = text.replace(/Authorization:\s*[^\r\n]+/gi, 'Authorization: [REDACTED]');

    // Truncate to MAX_PAYLOAD_BYTES
    if (text.length > MAX_PAYLOAD_BYTES) {
      text = text.slice(0, MAX_PAYLOAD_BYTES) + '... [TRUNCATED_2KB]';
    }

    return text;
  }

  if (Array.isArray(input)) {
    return input.map((item) => redactSecrets(item));
  }

  if (typeof input === 'object') {
    const redactedObj: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
      if (/password|secret|api_?key|token|authorization|cookie/i.test(key)) {
        redactedObj[key] = '[REDACTED]';
      } else {
        redactedObj[key] = redactSecrets(val);
      }
    }
    return redactedObj;
  }

  return input;
}

/**
 * Returns the audit log filepath for today (e.g. .data/audit/2026-10-16.jsonl).
 */
export function getAuditFilePath(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const filename = `${yyyy}-${mm}-${dd}.jsonl`;
  return path.join(process.cwd(), '.data', 'audit', filename);
}

/**
 * Records an audit event to both the in-memory ring buffer and the persistent JSONL file.
 */
export function writeAuditEvent(event: AuditEvent): AuditEvent {
  const sanitizedEvent: AuditEvent = {
    ...event,
    ts: event.ts || new Date().toISOString(),
    args: redactSecrets(event.args),
    resultSummary: typeof event.resultSummary === 'string'
      ? (redactSecrets(event.resultSummary) as string)
      : event.resultSummary,
  };

  // 1. Maintain in-memory ring buffer
  ringBuffer.push(sanitizedEvent);
  if (ringBuffer.length > MAX_RING_BUFFER_SIZE) {
    ringBuffer.shift();
  }

  // 2. Persist to .data/audit/<yyyy-mm-dd>.jsonl
  try {
    const filePath = getAuditFilePath();
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.appendFileSync(filePath, JSON.stringify(sanitizedEvent) + '\n', 'utf8');
  } catch (err) {
    console.warn('[Audit Engine] Failed to append to audit file:', err);
  }

  return sanitizedEvent;
}

/**
 * Returns recent audit events from the in-memory ring buffer.
 */
export function getRecentAuditEvents(limit = 100): AuditEvent[] {
  return ringBuffer.slice(-limit);
}

/**
 * Clears the in-memory ring buffer (used for testing).
 */
export function clearAuditRingBuffer(): void {
  ringBuffer.length = 0;
}

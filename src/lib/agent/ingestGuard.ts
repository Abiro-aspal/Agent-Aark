import fs from 'fs';
import path from 'path';
import { ServiceNowIncident } from '@/types';

export interface IngestState {
  processedKeys: Record<string, string>; // sys_id -> sys_updated_on
  lastProcessedAt: Record<string, number>; // sys_id -> timestamp (ms)
  recentRunsTimestamps: number[]; // timestamps of runs within the last 60s
}

export interface IngestGuardDecision {
  allowed: boolean;
  reason?: string;
  code?: 'dedupe_match' | 'loop_prevention' | 'cooldown_active' | 'rate_limit_exceeded' | 'max_concurrency';
}

const INGEST_STATE_PATH = path.join(process.cwd(), '.data', 'ingest-state.json');

// In-memory concurrency tracker
let activeConcurrentRuns = 0;

/**
 * Loads the persisted ingest state from disk.
 */
function loadIngestState(): IngestState {
  try {
    if (fs.existsSync(INGEST_STATE_PATH)) {
      const raw = fs.readFileSync(INGEST_STATE_PATH, 'utf8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.warn('[Ingest Guard] Could not load ingest state, creating fresh state:', err);
  }
  return {
    processedKeys: {},
    lastProcessedAt: {},
    recentRunsTimestamps: [],
  };
}

/**
 * Persists the ingest state to disk.
 */
function saveIngestState(state: IngestState): void {
  try {
    const dir = path.dirname(INGEST_STATE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(INGEST_STATE_PATH, JSON.stringify(state, null, 2), 'utf8');
  } catch (err) {
    console.warn('[Ingest Guard] Could not save ingest state to disk:', err);
  }
}

/**
 * Checks whether a ServiceNow record can safely be ingested according to dedupe,
 * loop-prevention, cooldown, global rate-limits, and concurrency caps.
 */
export function canIngestRecord(record: Partial<ServiceNowIncident>): IngestGuardDecision {
  const sysId = record.sys_id;
  const sysUpdatedOn = record.sys_updated_on || 'initial';
  const now = Date.now();

  // 1. Concurrency limit check
  const maxConcurrent = parseInt(process.env.INGEST_MAX_CONCURRENT || '2', 10);
  if (activeConcurrentRuns >= maxConcurrent) {
    return {
      allowed: false,
      reason: `Maximum concurrent ingest runs reached (${activeConcurrentRuns}/${maxConcurrent}).`,
      code: 'max_concurrency',
    };
  }

  const state = loadIngestState();

  // 2. Loop Prevention: If the latest update is an [Agent AARK] work note and timestamp hasn't advanced, skip
  if (record.work_notes && (record.work_notes.includes('[Agent AARK]') || record.work_notes.includes('[Agent Nivi]'))) {
    if (sysId && state.processedKeys[sysId] === sysUpdatedOn) {
      return {
        allowed: false,
        reason: `Loop prevention: Latest update was authored by Agent AARK on record ${record.number || sysId}.`,
        code: 'loop_prevention',
      };
    }
  }

  // 3. Dedupe check: sys_id + sys_updated_on
  if (sysId && state.processedKeys[sysId] === sysUpdatedOn) {
    return {
      allowed: false,
      reason: `Deduplication: Record ${record.number || sysId} already triaged for update ${sysUpdatedOn}.`,
      code: 'dedupe_match',
    };
  }

  // 4. Per-record cooldown check (default 10 minutes)
  const cooldownMinutes = parseInt(process.env.INGEST_COOLDOWN_MINUTES || '10', 10);
  const cooldownMs = cooldownMinutes * 60 * 1000;
  if (sysId && state.lastProcessedAt[sysId]) {
    const elapsed = now - state.lastProcessedAt[sysId];
    if (elapsed < cooldownMs) {
      const waitRemainingSec = Math.round((cooldownMs - elapsed) / 1000);
      return {
        allowed: false,
        reason: `Cooldown active for ${record.number || sysId}: wait ${waitRemainingSec}s before re-triage.`,
        code: 'cooldown_active',
      };
    }
  }

  // 5. Global rate limit (default 5 records per minute)
  const maxRpm = parseInt(process.env.INGEST_GLOBAL_RPM || '5', 10);
  const oneMinuteAgo = now - 60 * 1000;
  const recentRunsInLastMin = (state.recentRunsTimestamps || []).filter((ts) => ts > oneMinuteAgo);
  if (recentRunsInLastMin.length >= maxRpm) {
    return {
      allowed: false,
      reason: `Global rate limit reached: ${recentRunsInLastMin.length}/${maxRpm} records triaged in the last minute.`,
      code: 'rate_limit_exceeded',
    };
  }

  return { allowed: true };
}

/**
 * Increments concurrency counter when an ingest run begins.
 */
export function startIngestRun(): void {
  activeConcurrentRuns++;
}

/**
 * Decrements concurrency counter and updates persisted state when an ingest run finishes.
 */
export function recordIngestCompleted(record: Partial<ServiceNowIncident>): void {
  activeConcurrentRuns = Math.max(0, activeConcurrentRuns - 1);

  if (!record.sys_id) return;

  const sysId = record.sys_id;
  const sysUpdatedOn = record.sys_updated_on || new Date().toISOString();
  const now = Date.now();

  const state = loadIngestState();
  state.processedKeys[sysId] = sysUpdatedOn;
  state.lastProcessedAt[sysId] = now;

  const oneMinuteAgo = now - 60 * 1000;
  const filteredRecent = (state.recentRunsTimestamps || []).filter((ts) => ts > oneMinuteAgo);
  filteredRecent.push(now);
  state.recentRunsTimestamps = filteredRecent;

  saveIngestState(state);
}

/**
 * Resets state (used for testing).
 */
export function resetIngestState(): void {
  activeConcurrentRuns = 0;
  try {
    if (fs.existsSync(INGEST_STATE_PATH)) {
      fs.unlinkSync(INGEST_STATE_PATH);
    }
  } catch {}
}

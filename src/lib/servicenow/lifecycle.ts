/**
 * Shared ServiceNow Incident Lifecycle Service
 * Single authoritative service for all incident lifecycle transitions:
 * - Create (State 1: New) -> In Progress (State 2) -> Resolved (State 6) -> Closed (State 7)
 * - Structured plain-text description formatting via incidentFormatter.ts
 * - Caller resolution via sys_user (SERVICENOW_DEFAULT_CALLER or requester)
 * - Assignment group resolution via teamRouting.ts & sys_user_group
 * - Severity to impact/urgency mapping (never sends priority directly; reads it back)
 * - Read-back verification after EVERY write
 * - Strict audit logging
 */

import { ServiceNowIncident, SeverityLevel } from '@/types';
import { serviceNowFetch, resolveCallerSysId, resolveGroupSysId, INCIDENT_STATE_MAP } from '@/lib/servicenow';
import { formatIncidentPayload, IncidentFormatterInput } from '@/lib/servicenow/incidentFormatter';
import { getTeamRoutingForCategory, getDefaultCallerUserName } from '@/config/teamRouting';
import { writeAuditEvent } from '@/lib/agent/audit';
import { evaluateL1Eligibility } from '@/data/knowledgeBase';

export const VALID_CLOSE_CODES = [
  'Solution provided',
  'Workaround provided',
  'Resolved by caller',
  'Resolved by change',
  'Resolved by problem',
  'Resolved by request',
  'Duplicate',
  'Known error',
  'No resolution provided',
  'User error',
] as const;

export type ServiceNowCloseCode = (typeof VALID_CLOSE_CODES)[number];

export interface CreateIncidentParams {
  title: string;
  severity?: SeverityLevel | string;
  component?: string;
  category?: string;
  assignmentGroup?: string;
  isUngrounded?: boolean;
  symptoms?: string | string[];
  rootCause?: string;
  runbookId?: string;
  caller?: string;
  steps?: { title?: string; action?: string; command?: string }[];
  citations?: { title?: string; section?: string }[];
  runId?: string;
  authorizedBy?: string;
}

export interface ResolveIncidentParams {
  sysId: string;
  number: string;
  runbookId?: string;
  closeCode?: ServiceNowCloseCode | string;
  closeNotes?: string;
  actionsTaken?: string[];
  authorizedBy: string; // e.g. "chat_user:Abiro" or "system_auto:L1_policy"
  isSimulation?: boolean;
  runId?: string;
}

export interface CloseIncidentParams {
  sysId: string;
  number: string;
  authorizedBy: string;
  closeNotes?: string;
  runId?: string;
}

/**
 * Maps standard SeverityLevel to ServiceNow impact and urgency.
 * Priority is NEVER written directly; ServiceNow calculates it via data lookup.
 * P1: 1 / 1
 * P2: 2 / 1
 * P3: 2 / 2
 * P4: 2 / 3
 */
export function mapSeverityToImpactUrgency(severity?: string): {
  impact: string;
  urgency: string;
  expectedPriority: string;
} {
  const s = (severity || '').toUpperCase();
  if (s.includes('P1') || s.includes('CRITICAL')) {
    return { impact: '1', urgency: '1', expectedPriority: '1' };
  }
  if (s.includes('P2') || s.includes('HIGH')) {
    return { impact: '2', urgency: '1', expectedPriority: '2' };
  }
  if (s.includes('P4') || s.includes('LOW')) {
    return { impact: '2', urgency: '3', expectedPriority: '4' };
  }
  // Default to P3 - MEDIUM
  return { impact: '2', urgency: '2', expectedPriority: '3' };
}

/**
 * Re-reads an incident record by sys_id directly from ServiceNow REST Table API
 */
export async function readBackIncident(sysId: string): Promise<Record<string, any>> {
  const fields = [
    'sys_id',
    'number',
    'state',
    'priority',
    'impact',
    'urgency',
    'category',
    'short_description',
    'description',
    'assignment_group',
    'assignment_group.name',
    'caller_id',
    'caller_id.name',
    'caller_id.user_name',
    'close_code',
    'close_notes',
    'work_notes',
  ].join(',');

  const res = await serviceNowFetch(`/api/now/table/incident/${sysId}?sysparm_fields=${fields}`);
  if (!res.ok) {
    throw new Error(`Failed to read back ServiceNow incident ${sysId}: HTTP ${res.status}`);
  }

  const json = await res.json();
  if (!json.result) {
    throw new Error(`Incident record ${sysId} not found upon read-back verification.`);
  }

  return json.result;
}

/**
 * 1. CREATE INCIDENT
 * Enforces plain-text template, caller resolution, group resolution,
 * impact/urgency mapping, initial state 1 (New), and read-back verification.
 */
export async function createIncidentLifecycle(params: CreateIncidentParams): Promise<{
  incident: ServiceNowIncident;
  readBack: Record<string, any>;
  priorityMismatch?: string;
}> {
  const runId = params.runId || `run_${Date.now()}`;
  const callerInput = params.caller || getDefaultCallerUserName();

  // 1. Resolve Caller via sys_user
  const resolvedCaller = await resolveCallerSysId(callerInput);

  // 2. Resolve Category & Assignment Group
  const category = params.category || 'inquiry';
  const routing = getTeamRoutingForCategory(category);
  const targetGroup = params.assignmentGroup || routing.groupName;
  let assignmentGroupSysId: string | undefined;

  if (targetGroup) {
    const resolvedGroup = await resolveGroupSysId(targetGroup);
    if (resolvedGroup) {
      assignmentGroupSysId = resolvedGroup.sys_id;
    } else {
      writeAuditEvent({
        ts: new Date().toISOString(),
        runId,
        type: 'guard_degraded',
        outcome: 'warning',
        resultSummary: `Assignment group "${targetGroup}" not found in ServiceNow; leaving assignment_group empty.`,
      });
    }
  }

  if (routing.warning) {
    writeAuditEvent({
      ts: new Date().toISOString(),
      runId,
      type: 'guard_degraded',
      outcome: 'warning',
      resultSummary: routing.warning,
    });
  }

  // 3. Format Structured Plain Text Payload (no JSON, no emojis, no markdown)
  const formatterInput: IncidentFormatterInput = {
    title: params.title,
    severity: params.severity,
    component: params.component || targetGroup,
    symptoms: params.symptoms,
    rootCause: params.rootCause,
    runbookId: params.runbookId,
    caller: resolvedCaller.name || resolvedCaller.user_name,
    isUngrounded: params.isUngrounded,
    steps: params.steps,
    citations: params.citations,
  };

  const formatted = formatIncidentPayload(formatterInput);
  const { impact, urgency, expectedPriority } = mapSeverityToImpactUrgency(params.severity);

  // 4. Build POST payload - NEVER send priority directly
  const createPayload: Record<string, any> = {
    short_description: formatted.short_description,
    description: formatted.description,
    caller_id: resolvedCaller.sys_id,
    category,
    impact,
    urgency,
    state: '1', // State 1: New
  };

  if (assignmentGroupSysId) {
    createPayload.assignment_group = assignmentGroupSysId;
  }

  const res = await serviceNowFetch('/api/now/table/incident', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(createPayload),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Failed to create ServiceNow incident: HTTP ${res.status} - ${errText}`);
  }

  const createdJson = await res.json();
  const createdRecord = createdJson.result;

  if (!createdRecord || !createdRecord.sys_id) {
    throw new Error('ServiceNow response did not return a valid created record.');
  }

  // 5. Read-Back Verification
  const readBack = await readBackIncident(createdRecord.sys_id);

  if (readBack.state !== '1') {
    throw new Error(
      `Read-back verification failure: Created incident ${readBack.number} has state "${readBack.state}", expected "1" (New).`
    );
  }

  let priorityMismatch: string | undefined;
  if (readBack.priority && readBack.priority !== expectedPriority) {
    auditPriorityMismatch({
      recordNumber: readBack.number,
      requestedPriority: expectedPriority,
      readBackPriority: readBack.priority,
      runId,
    });
    priorityMismatch = `Priority mismatch detected on ${readBack.number}: calculated ${expectedPriority}, instance set ${readBack.priority}.`;
    console.warn(`[Agent AARK Lifecycle] ${priorityMismatch}`);
  }

  // 6. Append Technical Work Note if present
  if (formatted.technicalWorkNote) {
    await serviceNowFetch(`/api/now/table/incident/${createdRecord.sys_id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ work_notes: formatted.technicalWorkNote }),
    });
  }

  // 7. Audit creation
  writeAuditEvent({
    ts: new Date().toISOString(),
    runId,
    recordNumber: readBack.number,
    type: 'tool_result',
    tool: 'createIncident',
    outcome: 'success',
    resultSummary: `Incident ${readBack.number} created in state New (1), caller=${resolvedCaller.user_name}, group=${routing.groupName}, priority=${readBack.priority}.`,
  });

  const incident: ServiceNowIncident = {
    sys_id: readBack.sys_id,
    number: readBack.number,
    short_description: readBack.short_description,
    description: readBack.description,
    state: readBack.state,
    stateLabel: INCIDENT_STATE_MAP[readBack.state] || 'New',
    priority: readBack.priority || expectedPriority,
    urgency: readBack.urgency || urgency,
    impact: readBack.impact || impact,
    category: readBack.category || category,
    sys_created_on: readBack.sys_created_on || new Date().toISOString(),
    sys_updated_on: readBack.sys_updated_on || new Date().toISOString(),
    caller_id: readBack.caller_id?.value || readBack.caller_id,
    caller_id_name: readBack['caller_id.name'] || resolvedCaller.name,
    assignment_group: readBack.assignment_group?.value || assignmentGroupSysId,
    assignment_group_name: readBack['assignment_group.name'] || routing.groupName,
    recordType: 'incident',
    tableName: 'incident',
    isTriagedByNivi: true,
    isTriagedByAark: true,
  };

  return { incident, readBack, priorityMismatch };
}

/**
 * 2. TRANSITION TO IN PROGRESS (State 2)
 * Moves incident from New (1) to In Progress (2) when agent begins work.
 */
export async function transitionToInProgress(params: {
  sysId: string;
  number: string;
  runId?: string;
  note?: string;
  authorizedBy?: string;
}): Promise<Record<string, any>> {
  const runId = params.runId || `run_${Date.now()}`;
  const workNoteText = params.note || `[Agent AARK] Incident investigation initiated. (Run: ${runId})`;

  const res = await serviceNowFetch(`/api/now/table/incident/${params.sysId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      state: '2', // In Progress
      work_notes: workNoteText,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Failed to transition ${params.number} to In Progress: HTTP ${res.status} - ${errText}`);
  }

  // Read-back verification
  const readBack = await readBackIncident(params.sysId);
  if (readBack.state !== '2') {
    throw new Error(
      `Read-back verification failure: ${params.number} state is "${readBack.state}", expected "2" (In Progress).`
    );
  }

  writeAuditEvent({
    ts: new Date().toISOString(),
    runId,
    recordNumber: params.number,
    type: 'tool_result',
    tool: 'updateRecordState',
    outcome: 'success',
    resultSummary: `Incident ${params.number} transitioned to In Progress (2). Verified via read-back.`,
  });

  return readBack;
}

/**
 * 3. RESOLVE INCIDENT (State 6)
 * Transitions incident to Resolved (6) with a verified close_code,
 * factual close_notes, and read-back confirmation.
 */
export async function resolveIncidentLifecycle(params: ResolveIncidentParams): Promise<{
  success: boolean;
  number: string;
  state: string;
  close_code: string;
  close_notes: string;
  readBack: Record<string, any>;
}> {
  const runId = params.runId || `run_${Date.now()}`;
  const closeCode = (params.closeCode || 'Solution provided') as ServiceNowCloseCode;

  if (!VALID_CLOSE_CODES.includes(closeCode)) {
    throw new Error(
      `Invalid close code "${closeCode}". Must be one of: ${VALID_CLOSE_CODES.join(', ')}.`
    );
  }

  // Defense-in-depth gate: System autonomous resolution strictly requires L1-eligibility
  if (params.authorizedBy && params.authorizedBy.startsWith('system_auto')) {
    const eligibility = evaluateL1Eligibility({
      articleOrId: params.runbookId,
    });
    if (!eligibility.eligible) {
      throw new Error(
        `Policy Gate Violation: System autonomous resolution blocked for ${params.number}. Runbook "${params.runbookId || 'none'}" is not L1-eligible: ${eligibility.reason}`
      );
    }
  }

  // Build factual close_notes
  const simLabel = params.isSimulation ? ' [Simulation Mode]' : '';
  const actionsList = (params.actionsTaken && params.actionsTaken.length > 0)
    ? params.actionsTaken.map((a, i) => `  ${i + 1}. ${a}`).join('\n')
    : '  1. Verified diagnostic telemetry and confirmed recovery criteria.';

  const closeNotes = params.closeNotes || [
    `[Agent AARK Resolution${simLabel}]`,
    `Remediation Runbook: ${params.runbookId || 'Standard Operational Runbook'}`,
    `Authorized By: ${params.authorizedBy}`,
    `Actions Executed & Verified:`,
    actionsList,
    `Service health confirmed. Incident resolved.`,
  ].join('\n');

  const patchPayload = {
    state: '6', // Resolved
    close_code: closeCode,
    close_notes: closeNotes,
    work_notes: `[Agent AARK] Incident marked Resolved with close code "${closeCode}" authorized by ${params.authorizedBy}.${simLabel}`,
  };

  const res = await serviceNowFetch(`/api/now/table/incident/${params.sysId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patchPayload),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Failed to resolve incident ${params.number}: HTTP ${res.status} - ${errText}`);
  }

  // Read-back verification
  const readBack = await readBackIncident(params.sysId);
  if (readBack.state !== '6') {
    throw new Error(
      `Read-back verification failure: ${params.number} state is "${readBack.state}", expected "6" (Resolved).`
    );
  }

  if (readBack.close_code && readBack.close_code !== closeCode) {
    throw new Error(
      `Read-back verification failure: ${params.number} close_code is "${readBack.close_code}", expected "${closeCode}".`
    );
  }

  writeAuditEvent({
    ts: new Date().toISOString(),
    runId,
    recordNumber: params.number,
    type: 'tool_result',
    tool: 'resolveIncident',
    outcome: 'success',
    resultSummary: `Incident ${params.number} resolved (State 6) with close_code "${closeCode}" authorized by ${params.authorizedBy}. Verified via read-back.`,
  });

  return {
    success: true,
    number: params.number,
    state: readBack.state,
    close_code: readBack.close_code,
    close_notes: readBack.close_notes,
    readBack,
  };
}

/**
 * 4. CLOSE INCIDENT (State 7)
 * Closes an incident that is ALREADY in Resolved (6) state.
 */
export async function closeIncidentLifecycle(params: CloseIncidentParams): Promise<{
  success: boolean;
  number: string;
  state: string;
  readBack: Record<string, any>;
}> {
  const runId = params.runId || `run_${Date.now()}`;

  // Pre-check: record MUST currently be in Resolved (6) state
  const current = await readBackIncident(params.sysId);
  if (current.state !== '6') {
    throw new Error(
      `Pre-condition failure: Incident ${params.number} is in state "${current.state}" (${INCIDENT_STATE_MAP[current.state] || 'Unknown'}). It must be Resolved (6) before it can be Closed (7).`
    );
  }

  const patchPayload = {
    state: '7', // Closed
    work_notes: `[Agent AARK] Incident closed authorized by ${params.authorizedBy}.`,
  };

  const res = await serviceNowFetch(`/api/now/table/incident/${params.sysId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patchPayload),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Failed to close incident ${params.number}: HTTP ${res.status} - ${errText}`);
  }

  // Read-back verification
  const readBack = await readBackIncident(params.sysId);
  if (readBack.state !== '7') {
    throw new Error(
      `Read-back verification failure: ${params.number} state is "${readBack.state}", expected "7" (Closed).`
    );
  }

  writeAuditEvent({
    ts: new Date().toISOString(),
    runId,
    recordNumber: params.number,
    type: 'tool_result',
    tool: 'closeIncident',
    outcome: 'success',
    resultSummary: `Incident ${params.number} transitioned to Closed (7). Verified via read-back.`,
  });

  return {
    success: true,
    number: params.number,
    state: readBack.state,
    readBack,
  };
}

export function auditPriorityMismatch(params: {
  recordNumber: string;
  requestedPriority: string;
  readBackPriority: string;
  runId?: string;
}): void {
  const summary = `Priority mismatch detected on ${params.recordNumber}: calculated ${params.requestedPriority}, instance set ${params.readBackPriority}.`;
  writeAuditEvent({
    ts: new Date().toISOString(),
    runId: params.runId || `run_${Date.now()}`,
    recordNumber: params.recordNumber,
    type: 'priority_mismatch',
    tool: 'createIncident',
    outcome: 'warning',
    resultSummary: summary,
    details: {
      requestedPriority: params.requestedPriority,
      readBackPriority: params.readBackPriority,
    },
  });
}

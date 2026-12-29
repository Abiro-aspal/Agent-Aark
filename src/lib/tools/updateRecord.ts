import { z } from 'zod';
import {
  getStateLabel,
  getRecordTypeFromNumber,
  getTableNameFromType,
  updateServiceNowRecord,
} from '@/lib/servicenow';
import { getRecord } from '@/lib/tools/getRecord';
import { ServiceNowRecordType } from '@/types';
import { JSONSchemaObject, ToolDefinition, ToolRisk } from '@/lib/tools/types';

export const updateRecordInputSchema = z.object({
  number: z
    .string()
    .min(1, 'Record number must not be empty')
    .describe('ServiceNow record number (e.g. INC0010001, RITM0010001, SCTASK0010001)'),
  short_description: z
    .string()
    .optional()
    .describe('Short description or title of the record'),
  description: z
    .string()
    .optional()
    .describe('Detailed technical description of the record'),
  assigned_to: z
    .string()
    .optional()
    .describe('User identifier (sys_id or username) to assign the record to'),
  assignment_group: z
    .string()
    .optional()
    .describe('Assignment group identifier (sys_id or group name) to assign the record to'),
  state: z
    .string()
    .optional()
    .describe('Target state identifier (e.g. "2" for In Progress/Work in Progress, "6" for Resolved, "7" for Closed, "3" for Closed Complete)'),
  close_notes: z
    .string()
    .optional()
    .describe('Closure or resolution notes explaining remediation or root cause'),
  closeNotes: z
    .string()
    .optional()
    .describe('Alternative alias for close_notes'),
  close_code: z
    .string()
    .optional()
    .describe('Resolution close code (e.g. "Solved (Work Around)", "Solved (Permanently)")'),
  work_notes: z
    .string()
    .optional()
    .describe('Internal work notes to append to activity log'),
  priority: z
    .string()
    .optional()
    .describe('Priority level: 1 (Critical), 2 (High), 3 (Moderate), 4 (Low)'),
  urgency: z
    .string()
    .optional()
    .describe('Urgency level: 1 (High), 2 (Medium), 3 (Low)'),
  impact: z
    .string()
    .optional()
    .describe('Impact level: 1 (High), 2 (Medium), 3 (Low)'),
  category: z
    .string()
    .optional()
    .describe('Record category (e.g. Infrastructure, Software, Hardware)'),
  fields: z
    .record(z.string(), z.any())
    .optional()
    .describe('Optional arbitrary ServiceNow fields to update'),
});

export type UpdateRecordInput = z.infer<typeof updateRecordInputSchema>;

export interface UpdateRecordOutput {
  success: boolean;
  number: string;
  sys_id: string;
  recordType: ServiceNowRecordType;
  tableName: string;
  updatedFields: Record<string, any>;
  previousState?: string;
  newState?: string;
  stateLabel?: string;
  assigned_to?: string;
  assignment_group?: string;
  close_notes?: string;
  updatedAt: string;
  result?: any;
}

export const updateRecordJsonSchema = z.toJSONSchema(updateRecordInputSchema) as JSONSchemaObject;

export const risk: ToolRisk = 'high_write';
export const schema = updateRecordInputSchema;
export const inputSchema = updateRecordInputSchema;
export const inputSchemaJson = updateRecordJsonSchema;
export const jsonSchema = updateRecordJsonSchema;

export async function updateRecord(input: UpdateRecordInput): Promise<UpdateRecordOutput> {
  const parsed = updateRecordInputSchema.parse(input);
  const record = await getRecord({ number: parsed.number });

  if (!record || !record.sys_id) {
    throw new Error(`Record with number "${parsed.number}" was not found in ServiceNow.`);
  }

  const recordType = record.recordType || getRecordTypeFromNumber(record.number, record.tableName);
  const tableName = record.tableName || getTableNameFromType(recordType);

  const patchPayload: Record<string, any> = {};

  if (parsed.short_description !== undefined) {
    patchPayload.short_description = parsed.short_description;
  }
  if (parsed.description !== undefined) {
    patchPayload.description = parsed.description;
  }
  if (parsed.assigned_to !== undefined) {
    patchPayload.assigned_to = parsed.assigned_to;
  }
  if (parsed.assignment_group !== undefined) {
    patchPayload.assignment_group = parsed.assignment_group;
  }
  if (parsed.state !== undefined) {
    patchPayload.state = parsed.state;
  }

  const closeNotes = parsed.close_notes || parsed.closeNotes;
  if (closeNotes !== undefined) {
    patchPayload.close_notes = closeNotes;
  }
  if (parsed.close_code !== undefined) {
    patchPayload.close_code = parsed.close_code;
  } else if (
    recordType === 'incident' &&
    (parsed.state === '6' || parsed.state === '7') &&
    closeNotes !== undefined
  ) {
    patchPayload.close_code = 'Solved (Work Around)';
  }

  if (parsed.work_notes !== undefined) {
    patchPayload.work_notes = parsed.work_notes;
  }
  if (parsed.priority !== undefined) {
    patchPayload.priority = parsed.priority;
  }
  if (parsed.urgency !== undefined) {
    patchPayload.urgency = parsed.urgency;
  }
  if (parsed.impact !== undefined) {
    patchPayload.impact = parsed.impact;
  }
  if (parsed.category !== undefined) {
    patchPayload.category = parsed.category;
  }
  if (parsed.fields && typeof parsed.fields === 'object') {
    Object.assign(patchPayload, parsed.fields);
  }

  if (Object.keys(patchPayload).length === 0) {
    throw new Error(`No update fields provided for record "${parsed.number}".`);
  }

  const result = await updateServiceNowRecord(record.sys_id, patchPayload, tableName);

  const effectiveState = parsed.state || record.state;
  const stateLabel = effectiveState ? getStateLabel(effectiveState, recordType) : undefined;

  return {
    success: true,
    number: record.number,
    sys_id: record.sys_id,
    recordType,
    tableName,
    updatedFields: patchPayload,
    previousState: record.state,
    newState: parsed.state || record.state,
    stateLabel,
    assigned_to: parsed.assigned_to !== undefined ? parsed.assigned_to : record.assigned_to,
    assignment_group: parsed.assignment_group !== undefined ? parsed.assignment_group : record.assignment_group,
    close_notes: closeNotes !== undefined ? closeNotes : record.close_notes,
    updatedAt: new Date().toISOString(),
    result,
  };
}

export const execute = updateRecord;

export const updateRecordTool: ToolDefinition<UpdateRecordInput, UpdateRecordOutput> = {
  name: 'updateRecord',
  description: 'Update fields, assignee (assigned_to, assignment_group), or lifecycle status (state, close_notes) for a ServiceNow Incident, RITM, or SCTASK',
  schema: updateRecordInputSchema,
  inputSchemaJson: updateRecordJsonSchema,
  risk,
  execute: updateRecord,
};

export default updateRecordTool;

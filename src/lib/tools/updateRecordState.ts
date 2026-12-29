import { z } from 'zod';
import { getStateLabel, updateServiceNowRecord } from '@/lib/servicenow';
import { getRecord } from '@/lib/tools/getRecord';
import { JSONSchemaObject, ToolDefinition, ToolRisk } from '@/lib/tools/types';

export const updateRecordStateInputSchema = z.object({
  number: z
    .string()
    .min(1, 'Record number must not be empty')
    .describe('ServiceNow record number (e.g. INC0010001, RITM0010001, SCTASK0010001)'),
  state: z
    .string()
    .min(1, 'State value must not be empty')
    .describe('Target state identifier (e.g. "2" for In Progress, "6" for Resolved, "7" for Closed)'),
  closeNotes: z
    .string()
    .optional()
    .describe('Resolution or closure notes explaining the remediation or cause'),
});

export type UpdateRecordStateInput = z.infer<typeof updateRecordStateInputSchema>;

export interface UpdateRecordStateOutput {
  success: boolean;
  number: string;
  sys_id: string;
  previousState: string;
  newState: string;
  stateLabel: string;
  tableName: string;
  closeNotes?: string;
  updatedAt: string;
}

export const updateRecordStateJsonSchema = z.toJSONSchema(updateRecordStateInputSchema) as JSONSchemaObject;

export const risk: ToolRisk = 'high_write';
export const schema = updateRecordStateInputSchema;
export const inputSchema = updateRecordStateInputSchema;
export const inputSchemaJson = updateRecordStateJsonSchema;
export const jsonSchema = updateRecordStateJsonSchema;

export async function updateRecordState(input: UpdateRecordStateInput): Promise<UpdateRecordStateOutput> {
  const parsed = updateRecordStateInputSchema.parse(input);
  const record = await getRecord({ number: parsed.number });

  if (!record || !record.sys_id) {
    throw new Error(`Record with number "${parsed.number}" was not found in ServiceNow.`);
  }

  const tableName = record.tableName || 'incident';
  const recordType = record.recordType || 'incident';

  const patchPayload: {
    state: string;
    close_notes?: string;
    close_code?: string;
  } = {
    state: parsed.state,
  };

  if (parsed.closeNotes) {
    patchPayload.close_notes = parsed.closeNotes;
    if (recordType === 'incident' && (parsed.state === '6' || parsed.state === '7')) {
      patchPayload.close_code = 'Solved (Work Around)';
    }
  }

  if (recordType === 'incident' && parsed.state === '6') {
    const { resolveIncidentLifecycle } = await import('@/lib/servicenow/lifecycle');
    await resolveIncidentLifecycle({
      sysId: record.sys_id,
      number: record.number,
      closeCode: 'Solution provided',
      closeNotes: parsed.closeNotes,
      authorizedBy: 'system_auto:L1_policy',
    });
  } else if (recordType === 'incident' && parsed.state === '7') {
    const { closeIncidentLifecycle } = await import('@/lib/servicenow/lifecycle');
    await closeIncidentLifecycle({
      sysId: record.sys_id,
      number: record.number,
      closeNotes: parsed.closeNotes,
      authorizedBy: 'system_auto:L1_policy',
    });
  } else {
    await updateServiceNowRecord(record.sys_id, patchPayload, tableName);
  }

  return {
    success: true,
    number: record.number,
    sys_id: record.sys_id,
    previousState: record.state,
    newState: parsed.state,
    stateLabel: getStateLabel(parsed.state, recordType),
    tableName,
    closeNotes: parsed.closeNotes,
    updatedAt: new Date().toISOString(),
  };
}

export const execute = updateRecordState;

export const updateRecordStateTool: ToolDefinition<UpdateRecordStateInput, UpdateRecordStateOutput> = {
  name: 'updateRecordState',
  description: 'Update the lifecycle state and optional closure notes for a ServiceNow Incident, RITM, or SCTASK',
  schema: updateRecordStateInputSchema,
  inputSchemaJson: updateRecordStateJsonSchema,
  risk,
  execute: updateRecordState,
};

export default updateRecordStateTool;

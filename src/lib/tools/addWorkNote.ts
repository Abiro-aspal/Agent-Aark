import { z } from 'zod';
import { updateServiceNowRecord } from '@/lib/servicenow';
import { getRecord } from '@/lib/tools/getRecord';
import { JSONSchemaObject, ToolDefinition, ToolRisk } from '@/lib/tools/types';

export const addWorkNoteInputSchema = z.object({
  number: z
    .string()
    .min(1, 'Record number must not be empty')
    .describe('ServiceNow record number (e.g. INC0010001, RITM0010001, SCTASK0010001)'),
  note: z
    .string()
    .min(1, 'Work note text must not be empty')
    .describe('Work note text content to append to the record activity stream'),
});

export type AddWorkNoteInput = z.infer<typeof addWorkNoteInputSchema>;

export interface AddWorkNoteOutput {
  success: boolean;
  number: string;
  sys_id: string;
  tableName: string;
  workNote: string;
  updatedAt: string;
}

export const addWorkNoteJsonSchema = z.toJSONSchema(addWorkNoteInputSchema) as JSONSchemaObject;

export const risk: ToolRisk = 'low_write';
export const schema = addWorkNoteInputSchema;
export const inputSchema = addWorkNoteInputSchema;
export const inputSchemaJson = addWorkNoteJsonSchema;
export const jsonSchema = addWorkNoteJsonSchema;

export async function addWorkNote(input: AddWorkNoteInput): Promise<AddWorkNoteOutput> {
  const parsed = addWorkNoteInputSchema.parse(input);
  const record = await getRecord({ number: parsed.number });

  if (!record || !record.sys_id) {
    throw new Error(`Record with number "${parsed.number}" was not found in ServiceNow.`);
  }

  const tableName = record.tableName || 'incident';
  await updateServiceNowRecord(
    record.sys_id,
    { work_notes: parsed.note },
    tableName
  );

  return {
    success: true,
    number: record.number,
    sys_id: record.sys_id,
    tableName,
    workNote: parsed.note,
    updatedAt: new Date().toISOString(),
  };
}

export const execute = addWorkNote;

export const addWorkNoteTool: ToolDefinition<AddWorkNoteInput, AddWorkNoteOutput> = {
  name: 'addWorkNote',
  description: 'Append an internal work note to an existing ServiceNow Incident, RITM, or SCTASK',
  schema: addWorkNoteInputSchema,
  inputSchemaJson: addWorkNoteJsonSchema,
  risk,
  execute: addWorkNote,
};

export default addWorkNoteTool;

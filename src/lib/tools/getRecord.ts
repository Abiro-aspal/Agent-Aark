import { z } from 'zod';
import { fetchServiceNowRecords, getRecordTypeFromNumber } from '@/lib/servicenow';
import { ServiceNowIncident } from '@/types';
import { JSONSchemaObject, ToolDefinition, ToolRisk } from '@/lib/tools/types';

export const getRecordInputSchema = z.object({
  number: z
    .string()
    .optional()
    .describe('ServiceNow record number (e.g. INC0010001, RITM0010001, SCTASK0010001)'),
  recordNumber: z
    .string()
    .optional()
    .describe('Alias for record number'),
});

export type GetRecordInput = z.infer<typeof getRecordInputSchema>;

export type GetRecordOutput = ServiceNowIncident | null;

export const getRecordJsonSchema = z.toJSONSchema(getRecordInputSchema) as JSONSchemaObject;

export const risk: ToolRisk = 'read';
export const schema = getRecordInputSchema;
export const inputSchema = getRecordInputSchema;
export const inputSchemaJson = getRecordJsonSchema;
export const jsonSchema = getRecordJsonSchema;

export async function getRecord(input: GetRecordInput): Promise<GetRecordOutput> {
  const parsed = getRecordInputSchema.parse(input || {});
  const trimmed = (parsed.number || parsed.recordNumber || '').trim();
  if (!trimmed) {
    return null;
  }
  const guessedType = getRecordTypeFromNumber(trimmed);

  const records = await fetchServiceNowRecords({
    query: `number=${trimmed}`,
    type: guessedType,
    limit: 1,
  });

  if (records.length > 0) {
    return records[0];
  }

  // Fallback to query all types if not found by guessed prefix
  const fallback = await fetchServiceNowRecords({
    query: `number=${trimmed}`,
    type: 'all',
    limit: 1,
  });

  return fallback.length > 0 ? fallback[0] : null;
}

export const execute = getRecord;

export const getRecordTool: ToolDefinition<GetRecordInput, GetRecordOutput> = {
  name: 'getRecord',
  description: 'Fetch an Incident (INC), Requested Item (RITM), or Catalog Task (SCTASK) by record number from ServiceNow',
  schema: getRecordInputSchema,
  inputSchemaJson: getRecordJsonSchema,
  risk,
  execute: getRecord,
};

export default getRecordTool;

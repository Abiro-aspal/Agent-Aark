import { z } from 'zod';
import { createServiceNowRecord } from '@/lib/servicenow';
import { ServiceNowIncident, ServiceNowRecordType } from '@/types';
import { JSONSchemaObject, ToolDefinition, ToolRisk } from '@/lib/tools/types';

export const createRecordInputSchema = z.object({
  short_description: z
    .string()
    .min(1, 'Short description must not be empty')
    .describe('Concise headline or summary of the incident/ticket (e.g., "504 Gateway Timeout on checkout-api")'),
  description: z
    .string()
    .min(1, 'Description must not be empty')
    .describe('Detailed technical description including symptoms, root cause, and remediation steps'),
  priority: z
    .enum(['1', '2', '3', '4'])
    .optional()
    .describe('Priority: 1 (Critical), 2 (High), 3 (Medium), 4 (Low) - defaults to 2'),
  urgency: z
    .enum(['1', '2', '3'])
    .optional()
    .describe('Urgency level: 1 (High), 2 (Medium), 3 (Low) - defaults to 2'),
  impact: z
    .enum(['1', '2', '3'])
    .optional()
    .describe('Impact level: 1 (High), 2 (Medium), 3 (Low) - defaults to 2'),
  category: z
    .string()
    .optional()
    .describe('Incident category (e.g. Infrastructure, Database, Network, Software)'),
  type: z
    .enum(['incident', 'ritm', 'sctask'])
    .optional()
    .describe('Record type in ServiceNow: incident, ritm, or sctask (defaults to incident)'),
});

export type CreateRecordInput = z.infer<typeof createRecordInputSchema>;

export type CreateRecordOutput = ServiceNowIncident;

export const createRecordJsonSchema = z.toJSONSchema(createRecordInputSchema) as JSONSchemaObject;

export const risk: ToolRisk = 'high_write';
export const schema = createRecordInputSchema;
export const inputSchema = createRecordInputSchema;
export const inputSchemaJson = createRecordJsonSchema;
export const jsonSchema = createRecordJsonSchema;

export async function createRecord(input: CreateRecordInput): Promise<CreateRecordOutput> {
  const parsed = createRecordInputSchema.parse(input);

  const created = await createServiceNowRecord({
    type: (parsed.type || 'incident') as ServiceNowRecordType,
    short_description: parsed.short_description,
    description: parsed.description,
    category: parsed.category || 'Infrastructure',
    urgency: parsed.urgency || '2',
    impact: parsed.impact || '2',
    priority: parsed.priority || '2',
    state: '1', // New / Open
  });

  return created;
}

export const execute = createRecord;

export const createRecordTool: ToolDefinition<CreateRecordInput, CreateRecordOutput> = {
  name: 'createRecord',
  description: 'Create and raise a new incident, requested item (RITM), or catalog task (SCTASK) ticket in ServiceNow ITSM',
  schema: createRecordInputSchema,
  inputSchemaJson: createRecordJsonSchema,
  risk,
  execute: createRecord,
};

export default createRecordTool;

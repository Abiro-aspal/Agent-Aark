import { z } from 'zod';
import { JSONSchemaObject, ToolDefinition, ToolRisk } from '@/lib/tools/types';
import { getRecord } from '@/lib/tools/getRecord';
import { resolveIncidentLifecycle, VALID_CLOSE_CODES } from '@/lib/servicenow/lifecycle';

export const resolveIncidentInputSchema = z.object({
  number: z
    .string()
    .min(1, 'Record number must not be empty')
    .describe('ServiceNow incident number to resolve (e.g. INC0010001)'),
  close_code: z
    .string()
    .optional()
    .describe('Valid ServiceNow close code (e.g. "Solution provided", "Workaround provided")'),
  close_notes: z
    .string()
    .optional()
    .describe('Factual resolution notes detailing what was verified and resolved'),
  runbookId: z
    .string()
    .optional()
    .describe('Matched runbook identifier (e.g. RB-001)'),
});

export type ResolveIncidentInput = z.infer<typeof resolveIncidentInputSchema>;

export interface ResolveIncidentOutput {
  success: boolean;
  number: string;
  sys_id: string;
  state: string;
  stateLabel: string;
  close_code: string;
  close_notes: string;
  updatedAt: string;
}

export const resolveIncidentJsonSchema = z.toJSONSchema(resolveIncidentInputSchema) as JSONSchemaObject;

export const risk: ToolRisk = 'high_write';
export const schema = resolveIncidentInputSchema;
export const inputSchema = resolveIncidentInputSchema;
export const inputSchemaJson = resolveIncidentJsonSchema;
export const jsonSchema = resolveIncidentJsonSchema;

export async function resolveIncident(
  input: ResolveIncidentInput,
  authorizedBy: string = 'chat_user:operator',
  isSimulation: boolean = false
): Promise<ResolveIncidentOutput> {
  const parsed = resolveIncidentInputSchema.parse(input);
  const record = await getRecord({ number: parsed.number });

  if (!record || !record.sys_id) {
    throw new Error(`Record with number "${parsed.number}" was not found in ServiceNow.`);
  }

  const result = await resolveIncidentLifecycle({
    sysId: record.sys_id,
    number: record.number,
    closeCode: parsed.close_code || 'Solution provided',
    closeNotes: parsed.close_notes,
    runbookId: parsed.runbookId,
    authorizedBy,
    isSimulation,
  });

  return {
    success: true,
    number: result.number,
    sys_id: record.sys_id,
    state: result.state,
    stateLabel: 'Resolved',
    close_code: result.close_code,
    close_notes: result.close_notes,
    updatedAt: new Date().toISOString(),
  };
}

export const resolveIncidentTool: ToolDefinition = {
  name: 'resolveIncident',
  description: 'Mark an existing ServiceNow incident as Resolved (State 6) with a verified close code and resolution notes',
  risk,
  schema: resolveIncidentInputSchema,
  inputSchemaJson: resolveIncidentJsonSchema,
  execute: resolveIncident as (input: unknown) => Promise<unknown>,
};

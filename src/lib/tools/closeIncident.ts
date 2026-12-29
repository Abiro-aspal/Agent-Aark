import { z } from 'zod';
import { JSONSchemaObject, ToolDefinition, ToolRisk } from '@/lib/tools/types';
import { getRecord } from '@/lib/tools/getRecord';
import { closeIncidentLifecycle } from '@/lib/servicenow/lifecycle';

export const closeIncidentInputSchema = z.object({
  number: z
    .string()
    .min(1, 'Record number must not be empty')
    .describe('ServiceNow incident number to close (e.g. INC0010001)'),
  notes: z
    .string()
    .optional()
    .describe('Closure notes or sign-off comment'),
});

export type CloseIncidentInput = z.infer<typeof closeIncidentInputSchema>;

export interface CloseIncidentOutput {
  success: boolean;
  number: string;
  sys_id: string;
  state: string;
  stateLabel: string;
  updatedAt: string;
}

export const closeIncidentJsonSchema = z.toJSONSchema(closeIncidentInputSchema) as JSONSchemaObject;

export const risk: ToolRisk = 'high_write';
export const schema = closeIncidentInputSchema;
export const inputSchema = closeIncidentInputSchema;
export const inputSchemaJson = closeIncidentJsonSchema;
export const jsonSchema = closeIncidentJsonSchema;

export async function closeIncident(
  input: CloseIncidentInput,
  authorizedBy: string = 'chat_user:operator'
): Promise<CloseIncidentOutput> {
  const parsed = closeIncidentInputSchema.parse(input);
  const record = await getRecord({ number: parsed.number });

  if (!record || !record.sys_id) {
    throw new Error(`Record with number "${parsed.number}" was not found in ServiceNow.`);
  }

  const result = await closeIncidentLifecycle({
    sysId: record.sys_id,
    number: record.number,
    authorizedBy,
    closeNotes: parsed.notes,
  });

  return {
    success: true,
    number: result.number,
    sys_id: record.sys_id,
    state: result.state,
    stateLabel: 'Closed',
    updatedAt: new Date().toISOString(),
  };
}

export const closeIncidentTool: ToolDefinition = {
  name: 'closeIncident',
  description: 'Mark a previously Resolved ServiceNow incident as Closed (State 7)',
  risk,
  schema: closeIncidentInputSchema,
  inputSchemaJson: closeIncidentJsonSchema,
  execute: closeIncident as (input: unknown) => Promise<unknown>,
};

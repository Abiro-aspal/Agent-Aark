import { z } from 'zod';
import { JSONSchemaObject, ToolDefinition, ToolRisk } from '@/lib/tools/types';

export const escalateInputSchema = z.object({
  number: z
    .string()
    .min(1, 'Record number must not be empty')
    .describe('ServiceNow record number to escalate (e.g. INC0010001)'),
  reason: z
    .string()
    .min(1, 'Escalation reason must not be empty')
    .describe('Detailed justification for escalating to on-call SRE or secondary on-call engineer'),
});

export type EscalateInput = z.infer<typeof escalateInputSchema>;

export interface EscalateOutput {
  success: boolean;
  escalated: boolean;
  number: string;
  reason: string;
  timestamp: string;
  targetProvider: 'stub' | 'pagerduty' | 'jira';
  message: string;
}

export const escalateJsonSchema = z.toJSONSchema(escalateInputSchema) as JSONSchemaObject;

export const risk: ToolRisk = 'high_write';
export const schema = escalateInputSchema;
export const inputSchema = escalateInputSchema;
export const inputSchemaJson = escalateJsonSchema;
export const jsonSchema = escalateJsonSchema;

export async function escalate(input: EscalateInput): Promise<EscalateOutput> {
  const parsed = escalateInputSchema.parse(input);
  const timestamp = new Date().toISOString();

  // Stub implementation: log only, no real PagerDuty/Jira call yet
  console.info(`[ESCALATE_STUB] Record: ${parsed.number} | Time: ${timestamp} | Reason: ${parsed.reason}`);

  return {
    success: true,
    escalated: true,
    number: parsed.number,
    reason: parsed.reason,
    timestamp,
    targetProvider: 'stub',
    message: `Escalation logged for ${parsed.number}. (Stub: No external PagerDuty or Jira notification sent).`,
  };
}

export const execute = escalate;

export const escalateTool: ToolDefinition<EscalateInput, EscalateOutput> = {
  name: 'escalate',
  description: 'Escalate an incident or task to Tier-2 on-call SRE or secondary response team (stub: log only)',
  schema: escalateInputSchema,
  inputSchemaJson: escalateJsonSchema,
  risk,
  execute: escalate,
};

export default escalateTool;

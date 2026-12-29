import { z } from 'zod';
import { JSONSchemaObject, ToolDefinition, ToolRisk } from '@/lib/tools/types';
import { createIncidentLifecycle } from '@/lib/servicenow/lifecycle';

export const createIncidentInputSchema = z.object({
  title: z
    .string()
    .min(1, 'Title must not be empty')
    .describe('One-sentence summary headline of the incident'),
  severity: z
    .string()
    .optional()
    .describe('Incident severity level (P1 - CRITICAL, P2 - HIGH, P3 - MEDIUM, P4 - LOW)'),
  component: z
    .string()
    .optional()
    .describe('Affected service or infrastructure component name'),
  category: z
    .string()
    .optional()
    .describe('ITSM incident category (e.g. Networking & Gateway, Database & Storage)'),
  symptoms: z
    .string()
    .optional()
    .describe('Observable error symptoms, log traces, or metric alarms'),
  rootCause: z
    .string()
    .optional()
    .describe('Identified or suspected root cause from runbook triage'),
  runbookId: z
    .string()
    .optional()
    .describe('Standard runbook identifier (e.g. RB-001, RB-003)'),
  caller: z
    .string()
    .optional()
    .describe('Requesting caller username or name'),
});

export type CreateIncidentInput = z.infer<typeof createIncidentInputSchema>;

export interface CreateIncidentOutput {
  success: boolean;
  number: string;
  sys_id: string;
  state: string;
  stateLabel: string;
  priority: string;
  urgency: string;
  impact: string;
  short_description: string;
  assignment_group_name?: string;
  caller_id_name?: string;
  createdAt: string;
}

export const createIncidentJsonSchema = z.toJSONSchema(createIncidentInputSchema) as JSONSchemaObject;

export const risk: ToolRisk = 'high_write';
export const schema = createIncidentInputSchema;
export const inputSchema = createIncidentInputSchema;
export const inputSchemaJson = createIncidentJsonSchema;
export const jsonSchema = createIncidentJsonSchema;

export async function createIncident(input: CreateIncidentInput): Promise<CreateIncidentOutput> {
  const parsed = createIncidentInputSchema.parse(input);

  const result = await createIncidentLifecycle({
    title: parsed.title,
    severity: parsed.severity,
    component: parsed.component,
    category: parsed.category,
    symptoms: parsed.symptoms,
    rootCause: parsed.rootCause,
    runbookId: parsed.runbookId,
    caller: parsed.caller,
  });

  return {
    success: true,
    number: result.incident.number,
    sys_id: result.incident.sys_id,
    state: result.incident.state,
    stateLabel: result.incident.stateLabel || 'New',
    priority: result.incident.priority,
    urgency: result.incident.urgency,
    impact: result.incident.impact,
    short_description: result.incident.short_description,
    assignment_group_name: result.incident.assignment_group_name,
    caller_id_name: result.incident.caller_id_name,
    createdAt: result.incident.sys_created_on,
  };
}

export const createIncidentTool: ToolDefinition = {
  name: 'createIncident',
  description: 'Create an authentic incident ticket in ServiceNow with plain-text formatting and verified read-back',
  risk,
  schema: createIncidentInputSchema,
  inputSchemaJson: createIncidentJsonSchema,
  execute: createIncident as (input: unknown) => Promise<unknown>,
};

import {
  searchRunbooksTool,
  searchRunbooks,
  searchRunbooksInputSchema,
  searchRunbooksJsonSchema,
  type SearchRunbooksInput,
  type SearchRunbooksOutput,
} from '@/lib/tools/searchRunbooks';

import {
  getRecordTool,
  getRecord,
  getRecordInputSchema,
  getRecordJsonSchema,
  type GetRecordInput,
  type GetRecordOutput,
} from '@/lib/tools/getRecord';

import {
  addWorkNoteTool,
  addWorkNote,
  addWorkNoteInputSchema,
  addWorkNoteJsonSchema,
  type AddWorkNoteInput,
  type AddWorkNoteOutput,
} from '@/lib/tools/addWorkNote';

import {
  updateRecordStateTool,
  updateRecordState,
  updateRecordStateInputSchema,
  updateRecordStateJsonSchema,
  type UpdateRecordStateInput,
  type UpdateRecordStateOutput,
} from '@/lib/tools/updateRecordState';

import {
  escalateTool,
  escalate,
  escalateInputSchema,
  escalateJsonSchema,
  type EscalateInput,
  type EscalateOutput,
} from '@/lib/tools/escalate';

import {
  createRecordTool,
  createRecord,
  createRecordInputSchema,
  createRecordJsonSchema,
  type CreateRecordInput,
  type CreateRecordOutput,
} from '@/lib/tools/createRecord';

import {
  updateRecordTool,
  updateRecord,
  updateRecordInputSchema,
  updateRecordJsonSchema,
  type UpdateRecordInput,
  type UpdateRecordOutput,
} from '@/lib/tools/updateRecord';

import {
  createIncidentTool,
  createIncident,
  createIncidentInputSchema,
  createIncidentJsonSchema,
  type CreateIncidentInput,
  type CreateIncidentOutput,
} from '@/lib/tools/createIncident';

import {
  resolveIncidentTool,
  resolveIncident,
  resolveIncidentInputSchema,
  resolveIncidentJsonSchema,
  type ResolveIncidentInput,
  type ResolveIncidentOutput,
} from '@/lib/tools/resolveIncident';

import {
  closeIncidentTool,
  closeIncident,
  closeIncidentInputSchema,
  closeIncidentJsonSchema,
  type CloseIncidentInput,
  type CloseIncidentOutput,
} from '@/lib/tools/closeIncident';

import { ToolDefinition, ToolRisk, JSONSchemaObject, JSONSchemaProperty } from '@/lib/tools/types';

export * from '@/lib/tools/types';

export {
  searchRunbooksTool,
  searchRunbooks,
  searchRunbooksInputSchema,
  searchRunbooksJsonSchema,
  type SearchRunbooksInput,
  type SearchRunbooksOutput,
  createRecordTool,
  createRecord,
  createRecordInputSchema,
  createRecordJsonSchema,
  type CreateRecordInput,
  type CreateRecordOutput,
  getRecordTool,
  getRecord,
  getRecordInputSchema,
  getRecordJsonSchema,
  type GetRecordInput,
  type GetRecordOutput,
  addWorkNoteTool,
  addWorkNote,
  addWorkNoteInputSchema,
  addWorkNoteJsonSchema,
  type AddWorkNoteInput,
  type AddWorkNoteOutput,
  updateRecordStateTool,
  updateRecordState,
  updateRecordStateInputSchema,
  updateRecordStateJsonSchema,
  type UpdateRecordStateInput,
  type UpdateRecordStateOutput,
  updateRecordTool,
  updateRecord,
  updateRecordInputSchema,
  updateRecordJsonSchema,
  type UpdateRecordInput,
  type UpdateRecordOutput,
  escalateTool,
  escalate,
  escalateInputSchema,
  escalateJsonSchema,
  type EscalateInput,
  type EscalateOutput,
  createIncidentTool,
  createIncident,
  createIncidentInputSchema,
  createIncidentJsonSchema,
  type CreateIncidentInput,
  type CreateIncidentOutput,
  resolveIncidentTool,
  resolveIncident,
  resolveIncidentInputSchema,
  resolveIncidentJsonSchema,
  type ResolveIncidentInput,
  type ResolveIncidentOutput,
  closeIncidentTool,
  closeIncident,
  closeIncidentInputSchema,
  closeIncidentJsonSchema,
  type CloseIncidentInput,
  type CloseIncidentOutput,
};

export interface RegisteredTool extends ToolDefinition {
  name: string;
  description: string;
  schema: import('zod').ZodType<unknown>;
  inputSchemaJson: JSONSchemaObject;
  risk: ToolRisk;
  execute: (input: unknown) => Promise<unknown>;
}

/**
 * Ordered tool registry containing every registered tool.
 * Conforms to { name, description, schema, risk, execute } registry contract.
 */
export const tools: readonly RegisteredTool[] = [
  searchRunbooksTool as unknown as RegisteredTool,
  createRecordTool as unknown as RegisteredTool,
  getRecordTool as unknown as RegisteredTool,
  addWorkNoteTool as unknown as RegisteredTool,
  updateRecordStateTool as unknown as RegisteredTool,
  updateRecordTool as unknown as RegisteredTool,
  escalateTool as unknown as RegisteredTool,
  createIncidentTool as unknown as RegisteredTool,
  resolveIncidentTool as unknown as RegisteredTool,
  closeIncidentTool as unknown as RegisteredTool,
];

/**
 * Registry mapping by tool name for quick lookup.
 */
export const toolRegistry = {
  searchRunbooks: searchRunbooksTool,
  createRecord: createRecordTool,
  getRecord: getRecordTool,
  addWorkNote: addWorkNoteTool,
  updateRecordState: updateRecordStateTool,
  updateRecord: updateRecordTool,
  escalate: escalateTool,
  createIncident: createIncidentTool,
  resolveIncident: resolveIncidentTool,
  closeIncident: closeIncidentTool,
} as const;

export type ToolName = keyof typeof toolRegistry;

/**
 * Helper to fetch a registered tool definition by name.
 */
export function getTool(name: string): RegisteredTool | undefined {
  return tools.find((t) => t.name === name);
}

export default tools;

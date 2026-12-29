import { z } from 'zod';

export type ToolRisk = 'read' | 'low_write' | 'high_write';

export interface JSONSchemaProperty {
  type?: string;
  description?: string;
  enum?: readonly string[];
  default?: unknown;
  [key: string]: unknown;
}

export interface JSONSchemaObject {
  type?: string;
  properties?: Record<string, JSONSchemaProperty>;
  required?: string[];
  additionalProperties?: boolean;
  [key: string]: unknown;
}

export interface ToolDefinition<TInput = unknown, TOutput = unknown> {
  name: string;
  description: string;
  schema: z.ZodType<TInput>;
  inputSchemaJson: JSONSchemaObject;
  risk: ToolRisk;
  execute: (input: TInput) => Promise<TOutput>;
}

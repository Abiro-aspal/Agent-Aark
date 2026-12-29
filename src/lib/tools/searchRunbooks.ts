import { z } from 'zod';
import { hybridSearch } from '@/lib/vectorStore';
import { CitationSource, RetrievedChunk } from '@/types';
import { JSONSchemaObject, ToolDefinition, ToolRisk } from '@/lib/tools/types';

export const searchRunbooksInputSchema = z.object({
  query: z
    .string()
    .describe('Incident symptoms, error logs, or alert query string'),
});

export type SearchRunbooksInput = z.infer<typeof searchRunbooksInputSchema>;

export interface SearchRunbooksOutput {
  chunks: RetrievedChunk[];
  citations: CitationSource[];
  storageEngineUsed: 'supabase' | 'local_memory';
  embeddingStatus: 'ok' | 'degraded_lexical_only';
}

export const searchRunbooksJsonSchema = z.toJSONSchema(searchRunbooksInputSchema) as JSONSchemaObject;

export const risk: ToolRisk = 'read';
export const schema = searchRunbooksInputSchema;
export const inputSchema = searchRunbooksInputSchema;
export const inputSchemaJson = searchRunbooksJsonSchema;
export const jsonSchema = searchRunbooksJsonSchema;

export async function searchRunbooks(input: SearchRunbooksInput): Promise<SearchRunbooksOutput> {
  const parsed = searchRunbooksInputSchema.parse(input || {});
  const queryText = (parsed.query || '').trim();
  if (!queryText) {
    return {
      chunks: [],
      citations: [],
      storageEngineUsed: 'supabase',
      embeddingStatus: 'ok',
    };
  }
  return hybridSearch({ queryText });
}

export const execute = searchRunbooks;

export const searchRunbooksTool: ToolDefinition<SearchRunbooksInput, SearchRunbooksOutput> = {
  name: 'searchRunbooks',
  description: 'Search enterprise SRE runbooks and SOP knowledge base using hybrid RAG (lexical + vector RRF)',
  schema: searchRunbooksInputSchema,
  inputSchemaJson: searchRunbooksJsonSchema,
  risk,
  execute: searchRunbooks,
};

export default searchRunbooksTool;

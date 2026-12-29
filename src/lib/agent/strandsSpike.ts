import type { Agent, InvokableTool, Tool } from '@strands-agents/sdk';
import { searchRunbooks, searchRunbooksInputSchema } from '@/lib/tools/searchRunbooks';

/**
 * Retrieves the NVIDIA API key from environment variables.
 * Enforces NO hardcoded or fallback keys; throws immediately if missing.
 */
export function getNvidiaApiKey(): string {
  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('NVIDIA_API_KEY environment variable is missing.');
  }
  return apiKey.trim();
}

/**
 * Returns the configured NVIDIA model ID.
 * Defaults to the model ID used by the existing NVIDIA client in src/app/api/triage/route.ts.
 */
export function getNvidiaModelId(): string {
  return process.env.NVIDIA_MODEL || 'nvidia/nemotron-3-ultra-550b-a55b';
}

/**
 * Returns the OpenAI-compatible base URL for NVIDIA NIM.
 */
export function getNvidiaBaseUrl(): string {
  return process.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1';
}

export interface CreateStrandsAgentOptions {
  apiKey?: string;
  modelId?: string;
  printer?: boolean;
}

export interface StrandsAgentInstance {
  agent: Agent;
  tool: Tool | InvokableTool<unknown, unknown>;
}

/**
 * Factory function creating an AWS Strands Agent powered by NVIDIA Nemotron via OpenAIModel.
 * Uses dynamic import for @strands-agents/sdk to guarantee clean ESM resolution under Node/tsx runtime.
 */
export async function createStrandsNemotronAgent(options: CreateStrandsAgentOptions = {}): Promise<StrandsAgentInstance> {
  const apiKey = options.apiKey || getNvidiaApiKey();
  const modelId = options.modelId || getNvidiaModelId();
  const baseURL = getNvidiaBaseUrl();

  const { Agent, tool } = await import('@strands-agents/sdk');
  const { OpenAIModel } = await import('@strands-agents/sdk/models/openai');

  const searchRunbooksStrandsTool = tool({
    name: 'searchRunbooks',
    description: 'Search enterprise SRE runbooks and SOP knowledge base using hybrid RAG (lexical + vector RRF) to find relevant diagnostics and remediation steps for an incident.',
    inputSchema: searchRunbooksInputSchema,
    callback: async (input) => {
      const result = await searchRunbooks(input);
      return result as unknown as import('@strands-agents/sdk').JSONValue;
    },
  });

  const model = new OpenAIModel({
    api: 'chat',
    modelId,
    apiKey,
    clientConfig: {
      baseURL,
    },
  });

  const agent = new Agent({
    model,
    tools: [searchRunbooksStrandsTool],
    systemPrompt: 'You are an autonomous SRE Incident Commander agent. When diagnosing error logs or incident telemetry, always call the searchRunbooks tool first to look up relevant operational runbooks and procedures before formulating your diagnosis.',
    printer: options.printer ?? false,
  });

  return { agent, tool: searchRunbooksStrandsTool as Tool | InvokableTool<unknown, unknown> };
}

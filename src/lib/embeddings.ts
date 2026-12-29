import { otelTracer, estimateTokenCost } from './observability/otel';

/**
 * NVIDIA Nemotron Embedding Service
 * Generates 2048-dimensional dense vector embeddings via NVIDIA NIM API.
 * Configurable via NV_EMBED_MODEL environment variable.
 */

const NVIDIA_EMBEDDING_URL = 'https://integrate.api.nvidia.com/v1/embeddings';
export const NV_EMBED_MODEL = process.env.NV_EMBED_MODEL || 'nvidia/nemotron-3-embed-1b';

export interface EmbeddingResult {
  embedding: number[];
  model: string;
  dimension: number;
}

/**
 * Generates an embedding for a query string (input_type = 'query').
 * On failure, returns null (degraded mode).
 */
export async function getQueryEmbedding(text: string, apiKey?: string): Promise<number[] | null> {
  const res = await getEmbeddings([text], 'query', apiKey);
  if (!res || res.length === 0 || !res[0] || res[0].length === 0) {
    return null;
  }
  return res[0];
}

/**
 * Generates embeddings for a batch of document chunks (input_type = 'passage').
 * On failure, fails loudly (throws Error) - never stores fabricated vectors.
 */
export async function getPassageEmbeddings(texts: string[], apiKey?: string): Promise<number[][]> {
  if (!texts || texts.length === 0) return [];
  const res = await getEmbeddings(texts, 'passage', apiKey);
  if (!res || res.length !== texts.length || res.some(e => !e || e.length === 0)) {
    throw new Error(`[Embeddings] Passage embedding generation failed for ${texts.length} chunks. Refusing to proceed with empty or fabricated vectors.`);
  }
  return res;
}

/**
 * Core embedding fetcher with batching, timeout.
 * Returns null if the API call fails or key is missing.
 * Never fabricates pseudo-vectors.
 */
async function getEmbeddings(
  texts: string[],
  inputType: 'query' | 'passage' = 'passage',
  apiKey?: string
): Promise<number[][] | null> {
  const key = apiKey || process.env.NVIDIA_EMBEDDING_API_KEY || process.env.EMBEDDING_API_KEY || process.env.NVIDIA_API_KEY;

  if (!texts || texts.length === 0) return [];
  if (!key) {
    console.warn(`[Embeddings] No embedding API key available (checked NVIDIA_EMBEDDING_API_KEY, EMBEDDING_API_KEY, NVIDIA_API_KEY). Cannot generate embeddings.`);
    return null;
  }

  // Truncate overly long text snippets to fit model context (e.g. 4000 chars)
  const cleanTexts = texts.map(t => t.trim().slice(0, 4000));
  const startTime = Date.now();
  const totalChars = cleanTexts.reduce((acc, str) => acc + str.length, 0);
  const promptTokens = Math.max(1, Math.round(totalChars / 4));
  const costUsd = estimateTokenCost(NV_EMBED_MODEL, promptTokens, 0);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const response = await fetch(NVIDIA_EMBEDDING_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: NV_EMBED_MODEL,
        input: cleanTexts,
        input_type: inputType,
        encoding_format: 'float',
        truncate: 'END',
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    const durationMs = Math.max(1, Date.now() - startTime);

    if (response.ok) {
      const data = await response.json();
      if (data.data && Array.isArray(data.data)) {
        const sorted = [...data.data].sort((a, b) => a.index - b.index);

        otelTracer.recordManualSpan({
          traceId: (globalThis as any).__activeTraceId || otelTracer.generateTraceId(),
          spanId: otelTracer.generateSpanId(),
          parentSpanId: (globalThis as any).__activeSpanId,
          name: `embeddings.nv_embed_${inputType}`,
          kind: 'CLIENT',
          startTimeMs: startTime,
          endTimeMs: startTime + durationMs,
          durationMs,
          statusCode: 'OK',
          attributes: {
            'service.name': 'agent-aark',
            'gen_ai.system': 'nvidia',
            'gen_ai.request.model': NV_EMBED_MODEL,
            'gen_ai.operation.name': 'embeddings',
            'gen_ai.usage.prompt_tokens': promptTokens,
            'gen_ai.usage.total_tokens': promptTokens,
            'gen_ai.usage.cost_usd': costUsd,
            'embeddings.batch_size': cleanTexts.length,
            'embeddings.input_type': inputType,
          },
          events: [{ name: 'embeddings_generated', timestampMs: startTime + durationMs }],
        });

        return sorted.map((item: any) => item.embedding);
      }
    } else {
      const errText = await response.text();
      console.warn(`[Embeddings] API status ${response.status}: ${errText.slice(0, 150)}`);
      return null;
    }
  } catch (err: any) {
    console.warn(`[Embeddings] Call failed (${err?.message}). Returning null.`);
    return null;
  }

  return null;
}

/**
 * Computes cosine similarity between two vectors
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (!vecA || !vecB || vecA.length === 0 || vecB.length === 0) return 0;

  const minLen = Math.min(vecA.length, vecB.length);
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < minLen; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

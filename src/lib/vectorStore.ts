import { KBArticle, RetrievedChunk, CitationSource, SeverityLevel } from '../types';
import { KNOWLEDGE_BASE } from '../data/knowledgeBase';
import { chunkSREDocument, chunkKBArticle, RawChunk } from './documentChunker';
import { getQueryEmbedding, getPassageEmbeddings, cosineSimilarity, NV_EMBED_MODEL } from './embeddings';
import { writeAuditEvent } from '@/lib/agent/audit';
import { otelTracer } from '@/lib/observability/otel';

export interface StoredDocument {
  id: string;
  title: string;
  category: string;
  severity: SeverityLevel;
  summary?: string;
  rootCause?: string;
  sourceFilename?: string;
  createdAt: string;
}

export interface StoredChunk {
  id: string;
  documentId: string;
  documentTitle: string;
  chunkIndex: number;
  sectionTitle: string;
  content: string;
  commandSnippets: string[];
  category: string;
  embedding: number[];
  errorCodes?: string[];
  keywords?: string[];
}

// In-Memory store cache
let inMemoryDocuments: StoredDocument[] = [];
let inMemoryChunks: StoredChunk[] = [];
let isInitialized = false;

function getSupabaseConfig(): { url: string; key: string } | null {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const url = rawUrl ? rawUrl.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '') : '';
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { url, key } : null;
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

/**
 * Initializes the vector store.
 * Seeds with the 10 built-in enterprise SOPs if empty.
 */
export async function initializeVectorStore(): Promise<void> {
  if (isInitialized) return;

  // Pre-seed in-memory store from built-in KNOWLEDGE_BASE
  if (inMemoryChunks.length === 0) {
    const rawChunksWithDoc: { doc: StoredDocument; raw: RawChunk; article: KBArticle }[] = [];

    for (const article of KNOWLEDGE_BASE) {
      const doc: StoredDocument = {
        id: article.id,
        title: article.title,
        category: article.category,
        severity: article.severity,
        summary: article.summary,
        rootCause: article.rootCause,
        createdAt: new Date().toISOString()
      };
      inMemoryDocuments.push(doc);

      const chunks = chunkKBArticle(article);
      for (const raw of chunks) {
        rawChunksWithDoc.push({ doc, raw, article });
      }
    }

    // Generate embeddings for built-in chunks
    const chunkTexts = rawChunksWithDoc.map(c => c.raw.content);
    let embeddings: number[][] = [];
    try {
      embeddings = await getPassageEmbeddings(chunkTexts);
    } catch (err: any) {
      console.warn(`[VectorStore] Initial passage embeddings unavailable (${err?.message}). Running in-memory chunks in lexical mode.`);
      embeddings = [];
    }

    rawChunksWithDoc.forEach((item, idx) => {
      inMemoryChunks.push({
        id: `${item.doc.id}-chunk-${item.raw.chunkIndex}`,
        documentId: item.doc.id,
        documentTitle: item.doc.title,
        chunkIndex: item.raw.chunkIndex,
        sectionTitle: item.raw.sectionTitle,
        content: item.raw.content,
        commandSnippets: item.raw.commandSnippets,
        category: item.raw.category,
        embedding: embeddings[idx] || [],
        errorCodes: item.article.errorCodes,
        keywords: item.article.keywords
      });
    });
  }

  isInitialized = true;
}

/**
 * Ingests a new custom SOP or incident runbook document into the vector store
 */
export async function ingestDocument(params: {
  title: string;
  content: string;
  category?: string;
  filename?: string;
  severity?: SeverityLevel;
}): Promise<{ documentId: string; chunkCount: number; storageEngine: 'supabase' | 'local_memory' }> {
  await initializeVectorStore();

  const docId = `SOP-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
  const category = params.category || 'Application Runtime';
  const severity = params.severity || 'P3 - MEDIUM';

  // 1. Structured SRE Section Chunking
  const rawChunks = chunkSREDocument(params.content, params.title, category);
  if (rawChunks.length === 0) {
    throw new Error('Document content could not be parsed into meaningful chunks.');
  }

  // 2. Generate Dense Embeddings (fails loudly - never stores fabricated vectors)
  const chunkTexts = rawChunks.map(c => c.content);
  const embeddings = await getPassageEmbeddings(chunkTexts);
  if (!embeddings || embeddings.length !== chunkTexts.length || embeddings.some(e => !e || e.length === 0)) {
    throw new Error('Failed to generate embeddings for document chunks. Refusing to store un-embedded or fabricated vectors.');
  }

  // 3. Assemble stored records
  const newDoc: StoredDocument = {
    id: docId,
    title: params.title,
    category,
    severity,
    sourceFilename: params.filename,
    createdAt: new Date().toISOString()
  };

  const newChunks: StoredChunk[] = rawChunks.map((chunk, idx) => ({
    id: `${docId}-chunk-${chunk.chunkIndex}`,
    documentId: docId,
    documentTitle: params.title,
    chunkIndex: chunk.chunkIndex,
    sectionTitle: chunk.sectionTitle,
    content: chunk.content,
    commandSnippets: chunk.commandSnippets,
    category,
    embedding: embeddings[idx] || []
  }));

  // 4. If Supabase is configured, write to Supabase pgvector tables
  const supabase = getSupabaseConfig();
  if (supabase) {
    try {
      const docPayload = {
        id: newDoc.id,
        title: newDoc.title,
        category: newDoc.category,
        severity: newDoc.severity,
        summary: newDoc.summary || null,
        root_cause: newDoc.rootCause || null,
        source_filename: newDoc.sourceFilename || null,
        created_at: newDoc.createdAt
      };

      const docRes = await fetch(`${supabase.url}/rest/v1/sre_knowledge_documents`, {
        method: 'POST',
        headers: {
          'apikey': supabase.key,
          'Authorization': `Bearer ${supabase.key}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify([docPayload])
      });

      if (!docRes.ok) {
        throw new Error(`Supabase document write failed with HTTP ${docRes.status}.`);
      }

      const chunksRes = await fetch(`${supabase.url}/rest/v1/sre_knowledge_chunks`, {
        method: 'POST',
        headers: {
          'apikey': supabase.key,
          'Authorization': `Bearer ${supabase.key}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify(newChunks.map(c => ({
          id: c.id,
          document_id: c.documentId,
          chunk_index: c.chunkIndex,
          section_title: c.sectionTitle,
          content: c.content,
          command_snippets: c.commandSnippets,
          category: c.category,
          embedding: c.embedding
        })))
      });
      if (!chunksRes.ok) {
        throw new Error(`Supabase chunk write failed with HTTP ${chunksRes.status}.`);
      }

      if (process.env.NODE_ENV !== 'production') {
        inMemoryDocuments.unshift(newDoc);
        inMemoryChunks.push(...newChunks);
      }

      return { documentId: docId, chunkCount: newChunks.length, storageEngine: 'supabase' };
    } catch (err: any) {
      if (process.env.NODE_ENV === 'production') {
        throw new Error('Knowledge store write failed; refusing local-only storage in production.', { cause: err });
      }
      console.warn(`[Supabase Write Failed]: ${err?.message}. Stored in local vector store.`);
    }
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('Supabase service-role configuration is required for custom knowledge ingestion in production.');
  }

  // Fallback: store in local in-memory store
  inMemoryDocuments.unshift(newDoc);
  inMemoryChunks.push(...newChunks);

  return { documentId: docId, chunkCount: newChunks.length, storageEngine: 'local_memory' };
}

const KNOWN_DOC_TITLES: Record<string, string> = {
  'RB-001': 'High API Latency (p99 SLO Breach)',
  'RB-002': 'Elevated 5xx Error Rate',
  'RB-003': 'Pod CrashLoopBackOff / OOMKilled',
  'RB-004': 'PostgreSQL Connection Pool Exhaustion',
  'RB-005': 'Redis Memory Pressure / Eviction Storm',
  'RB-006': 'Kafka Consumer Lag',
  'RB-007': 'Kubernetes Node NotReady / Resource Exhaustion',
  'RB-008': 'Disk Space Exhaustion',
  'RB-009': 'TLS Certificate Expiry / Handshake Failures',
  'RB-010': 'Bad Deployment Detection and Rollback',
  'INDEX-ALERTS': 'Alert to Runbook Mapping',
  'SOP-001': 'Alert Triage and Severity Classification',
  'SOP-002': 'Incident Declaration and Role Assignment',
  'SOP-003': 'Escalation and On-Call Paging',
  'SOP-004': 'Incident Communication and Status Updates',
  'SOP-005': 'Rollback and Change Freeze',
  'SOP-006': 'Diagnostic Evidence Collection',
  'SOP-007': 'Blameless Postmortem and Follow-up',
  'SOP-008': 'Shift Handoff',
  'SOP-009': 'Safe Remediation and Approval Tiers',
  'SOP-010': 'Alert Tuning and Noise Reduction',
};

function getDocTitle(docId: string): string {
  if (KNOWN_DOC_TITLES[docId]) return KNOWN_DOC_TITLES[docId];
  const found = KNOWLEDGE_BASE.find(a => a.id === docId);
  return found ? found.title : docId;
}

import { expandSREQuery } from './retrieval/queryExpansion';
import { sanitizeDiagnostics } from './sanitizer';

export const RETRIEVAL_MIN_SIM = Number(process.env.RETRIEVAL_MIN_SIM || '0.45');
export const AUTORESOLVE_MIN_SIM = Number(process.env.AUTORESOLVE_MIN_SIM || '0.55');
export const AUTORESOLVE_MIN_MARGIN = Number(process.env.AUTORESOLVE_MIN_MARGIN || '0.05');

/**
 * Executes hybrid search combining dense vector embeddings and lexical full-text search.
 * Strictly respects RETRIEVAL_MIN_SIM cutoff and degraded retrieval policy.
 */
export async function hybridSearch(params: {
  queryText: string;
  topK?: number;
}): Promise<{
  chunks: RetrievedChunk[];
  citations: CitationSource[];
  storageEngineUsed: 'supabase' | 'local_memory';
  embeddingStatus: 'ok' | 'degraded_lexical_only';
}> {
  const retrievalStartTime = Date.now();
  await initializeVectorStore();
  const topK = params.topK || 5;

  // Sanitize and expand SRE query with domain terminology
  const { sanitizedText } = sanitizeDiagnostics(params.queryText);
  const effectiveQuery = expandSREQuery(sanitizedText);

  // 1. Generate query embedding via NVIDIA Nemotron
  const queryEmbedding = await getQueryEmbedding(effectiveQuery);
  const isDegraded = !queryEmbedding || queryEmbedding.length === 0;
  const embeddingStatus: 'ok' | 'degraded_lexical_only' = isDegraded ? 'degraded_lexical_only' : 'ok';

  if (isDegraded) {
    writeAuditEvent({
      ts: new Date().toISOString(),
      runId: `retrieval_${Date.now()}`,
      type: 'retrieval_degraded',
      tool: 'searchRunbooks',
      outcome: 'degraded_lexical_only',
      resultSummary: 'Dense vector embeddings unavailable. Falling back to lexical retrieval only.',
      details: {
        query: params.queryText.slice(0, 150),
        storageEngine: isSupabaseConfigured() ? 'supabase' : 'local_memory',
      },
    });
  }

  // Clean query text for FTS (strip hostnames and IPs that break plainto_tsquery)
  const cleanFtsQuery = params.queryText
    .replace(/ip-\d+-\d+-\d+-\d+[\w.-]*/gi, '')
    .replace(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g, '')
    .replace(/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/gi, '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/["'{}[\]()<>`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // 2. Try Supabase Hybrid RPC v2 if available
  const supabase = getSupabaseConfig();
  if (supabase && queryEmbedding && queryEmbedding.length > 0) {
    try {
      const rpcRes = await fetch(`${supabase.url}/rest/v1/rpc/match_sre_chunks_hybrid_v2`, {
        method: 'POST',
        headers: {
          'apikey': supabase.key,
          'Authorization': `Bearer ${supabase.key}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          query_embedding: queryEmbedding,
          query_text: cleanFtsQuery || params.queryText,
          match_count: topK
        })
      });

      if (!rpcRes.ok) {
        throw new Error(`Supabase hybrid search failed with HTTP ${rpcRes.status}.`);
      }

      if (rpcRes.ok) {
        const rows = await rpcRes.json();
        if (Array.isArray(rows) && rows.length > 0) {
          // Model-version guard: verify that stored embedding_model matches configured NV_EMBED_MODEL
          let activeEmbeddingStatus: 'ok' | 'degraded_lexical_only' = embeddingStatus;
          const modelMismatches = rows.filter((r: any) => r.embedding_model && r.embedding_model !== NV_EMBED_MODEL);
          if (modelMismatches.length > 0) {
            activeEmbeddingStatus = 'degraded_lexical_only';
            writeAuditEvent({
              ts: new Date().toISOString(),
              runId: `retrieval_${Date.now()}`,
              type: 'retrieval_degraded',
              tool: 'searchRunbooks',
              outcome: 'degraded_lexical_only',
              resultSummary: `Model version mismatch: configured "${NV_EMBED_MODEL}" vs stored "${modelMismatches[0].embedding_model}".`,
              details: {
                configuredModel: NV_EMBED_MODEL,
                storedModel: modelMismatches[0].embedding_model,
                mismatchedChunksCount: modelMismatches.length,
              },
            });
          }

          // Strict Cutoff: Drop any chunk below RETRIEVAL_MIN_SIM (0.45)
          const relevantRows = rows.filter((r: any) => {
            const sim = Number(r.vector_similarity || 0);
            return sim >= RETRIEVAL_MIN_SIM;
          });

          const rpcChunks: RetrievedChunk[] = relevantRows.map((r: any) => {
            const rawSim = Number(r.vector_similarity || 0);
            const isDegradedMode = activeEmbeddingStatus !== 'ok';
            // Lexical boost must never produce a grounding score when vector similarity is 0 or degraded
            const confidence = (isDegradedMode || rawSim < RETRIEVAL_MIN_SIM)
              ? 0
              : Math.min(99, Math.max(68, Math.round(50 + rawSim * 50)));

            const matchStatus: 'match' | 'possible_match' | 'no_match' =
              rawSim >= AUTORESOLVE_MIN_SIM
                ? 'match'
                : rawSim >= RETRIEVAL_MIN_SIM
                ? 'possible_match'
                : 'no_match';

            return {
              id: r.id,
              documentId: r.document_id,
              documentTitle: r.document_title || getDocTitle(r.document_id),
              category: r.category,
              sectionTitle: r.section_title,
              content: r.content,
              commandSnippets: r.command_snippets || [],
              score: confidence,
              vectorScore: Math.round(rawSim * 100),
              rawSim,
              rawVectorSim: rawSim,
              matchStatus,
              embeddingStatus: activeEmbeddingStatus,
            };
          });

          const finalChunks = rpcChunks.slice(0, topK);
          const durationMs = Math.max(1, Date.now() - retrievalStartTime);
          const docIds = Array.from(new Set(finalChunks.map((c) => c.documentId))).join(', ');
          const maxScore = finalChunks.length > 0 ? Math.max(...finalChunks.map((c) => c.score || 0)) : 0;

          otelTracer.recordManualSpan({
            traceId: (globalThis as any).__activeTraceId || otelTracer.generateTraceId(),
            spanId: otelTracer.generateSpanId(),
            parentSpanId: (globalThis as any).__activeSpanId,
            name: 'retrieval.hybrid_rrf_search',
            kind: 'CLIENT',
            startTimeMs: retrievalStartTime,
            endTimeMs: retrievalStartTime + durationMs,
            durationMs,
            statusCode: 'OK',
            attributes: {
              'service.name': 'agent-aark',
              'retrieval.source': 'supabase_pgvector',
              'retrieval.operation': 'hybrid_rrf_search',
              'retrieval.query': sanitizedText.slice(0, 200),
              'retrieval.result_count': finalChunks.length,
              'retrieval.document_ids': docIds || 'none',
              'retrieval.max_score': maxScore,
              'retrieval.embedding_status': activeEmbeddingStatus,
            },
            events: [{ name: 'supabase_chunks_ranked', timestampMs: retrievalStartTime + durationMs }],
          });

          if (finalChunks.length > 0) {
            const citations: CitationSource[] = finalChunks.map(c => ({
              chunkId: c.id,
              documentId: c.documentId,
              title: c.documentTitle,
              section: c.sectionTitle,
              confidenceScore: c.score,
              category: c.category,
              rawSim: c.rawSim,
              rawVectorSim: c.rawVectorSim,
              matchStatus: c.matchStatus,
            }));

            return { chunks: finalChunks, citations, storageEngineUsed: 'supabase', embeddingStatus: activeEmbeddingStatus };
          }

          // If no chunks passed the 0.45 cutoff, return empty match (unindexed)
          return { chunks: [], citations: [], storageEngineUsed: 'supabase', embeddingStatus: activeEmbeddingStatus };
        }
      }
    } catch (err: any) {
      if (process.env.NODE_ENV === 'production') {
        throw new Error('Knowledge store search failed in production.', { cause: err });
      }
      console.warn(`[Supabase Hybrid RPC] Failed (${err?.message}). Running in-memory hybrid search.`);
    }
  }

  // 3. In-Memory Reciprocal Rank Fusion (RRF) with Code Boost
  // Score 1: Semantic Vector Cosine Similarity
  const scoredByVector: { chunk: StoredChunk; sim: number }[] = [];
  if (queryEmbedding && queryEmbedding.length > 0) {
    for (const chunk of inMemoryChunks) {
      if (chunk.embedding && chunk.embedding.length > 0) {
        const sim = cosineSimilarity(queryEmbedding, chunk.embedding);
        scoredByVector.push({ chunk, sim });
      }
    }
    scoredByVector.sort((a, b) => b.sim - a.sim);
  }

  // Score 2: Lexical & Exact Error Code Scoring
  const qLower = params.queryText.toLowerCase();
  const scoredByLexical: { chunk: StoredChunk; lexScore: number; matchedCode?: string }[] = [];
  for (const chunk of inMemoryChunks) {
    let lex = 0;
    let matchedCode: string | undefined;

    // Check exact error codes
    if (chunk.errorCodes) {
      for (const code of chunk.errorCodes) {
        if (qLower.includes(code.toLowerCase())) {
          lex += 60;
          matchedCode = code;
          break;
        }
      }
    }

    // Check keywords
    if (chunk.keywords) {
      for (const kw of chunk.keywords) {
        if (qLower.includes(kw.toLowerCase())) {
          lex += 20;
        }
      }
    }

    // Check content token overlap
    const contentLower = chunk.content.toLowerCase();
    const queryTokens = qLower.split(/\s+/).filter(t => t.length > 3);
    for (const tok of queryTokens) {
      if (contentLower.includes(tok)) {
        lex += 4;
      }
    }

    scoredByLexical.push({ chunk, lexScore: lex, matchedCode });
  }
  scoredByLexical.sort((a, b) => b.lexScore - a.lexScore);

  // Reciprocal Rank Fusion (RRF) with Code Boost
  const rrfK = 60;
  const chunkScores = new Map<string, {
    chunk: StoredChunk;
    rrf: number;
    vectorSim: number;
    lexScore: number;
    matchedCode?: string;
  }>();

  // Vector rank contribution
  scoredByVector.forEach((item, rank) => {
    const existing = chunkScores.get(item.chunk.id) || {
      chunk: item.chunk,
      rrf: 0,
      vectorSim: item.sim,
      lexScore: 0
    };
    existing.vectorSim = item.sim;
    existing.rrf += 1 / (rrfK + rank + 1);
    chunkScores.set(item.chunk.id, existing);
  });

  // Lexical rank contribution
  scoredByLexical.forEach((item, rank) => {
    const existing = chunkScores.get(item.chunk.id) || {
      chunk: item.chunk,
      rrf: 0,
      vectorSim: 0,
      lexScore: item.lexScore
    };
    existing.lexScore = item.lexScore;
    existing.matchedCode = item.matchedCode;
    existing.rrf += 1 / (rrfK + rank + 1);

    // Exact Error Code Boost Multiplier!
    if (item.matchedCode) {
      existing.rrf *= 2.2;
    }
    chunkScores.set(item.chunk.id, existing);
  });

  const sortedCombined = Array.from(chunkScores.values())
    .sort((a, b) => b.rrf - a.rrf)
    .slice(0, topK);

  const relevantCombined = sortedCombined.filter(entry => entry.vectorSim >= RETRIEVAL_MIN_SIM);
  if (relevantCombined.length === 0) {
    return { chunks: [], citations: [], storageEngineUsed: 'local_memory', embeddingStatus };
  }

  const chunks: RetrievedChunk[] = relevantCombined.map(entry => {
    const isDegraded = embeddingStatus !== 'ok';
    // Lexical boost must never produce a grounding score when vector similarity is 0 or degraded
    const confidence = (isDegraded || entry.vectorSim < RETRIEVAL_MIN_SIM)
      ? 0
      : Math.min(99, Math.max(68, Math.round(50 + entry.vectorSim * 50)));

    const matchStatus: 'match' | 'possible_match' | 'no_match' =
      entry.vectorSim >= AUTORESOLVE_MIN_SIM
        ? 'match'
        : entry.vectorSim >= RETRIEVAL_MIN_SIM
        ? 'possible_match'
        : 'no_match';

    return {
      id: entry.chunk.id,
      documentId: entry.chunk.documentId,
      documentTitle: entry.chunk.documentTitle,
      category: entry.chunk.category,
      sectionTitle: entry.chunk.sectionTitle,
      content: entry.chunk.content,
      commandSnippets: entry.chunk.commandSnippets,
      score: confidence,
      vectorScore: Math.round(entry.vectorSim * 100),
      rawSim: entry.vectorSim,
      rawVectorSim: entry.vectorSim,
      matchStatus,
      lexicalScore: entry.lexScore,
      matchedErrorCode: entry.matchedCode,
      embeddingStatus,
    };
  });

  const citations: CitationSource[] = chunks.map(c => ({
    chunkId: c.id,
    documentId: c.documentId,
    title: c.documentTitle,
    section: c.sectionTitle,
    confidenceScore: c.score,
    category: c.category,
    rawSim: c.rawSim,
    rawVectorSim: c.rawVectorSim,
    matchStatus: c.matchStatus,
  }));

  const durationMs = Math.max(1, Date.now() - retrievalStartTime);
  const docIds = Array.from(new Set(chunks.map((c) => c.documentId))).join(', ');
  const maxScore = chunks.length > 0 ? Math.max(...chunks.map((c) => c.score || 0)) : 0;

  otelTracer.recordManualSpan({
    traceId: (globalThis as any).__activeTraceId || otelTracer.generateTraceId(),
    spanId: otelTracer.generateSpanId(),
    parentSpanId: (globalThis as any).__activeSpanId,
    name: 'retrieval.hybrid_rrf_search',
    kind: 'CLIENT',
    startTimeMs: retrievalStartTime,
    endTimeMs: retrievalStartTime + durationMs,
    durationMs,
    statusCode: 'OK',
    attributes: {
      'service.name': 'agent-aark',
      'retrieval.source': 'in_memory_hybrid',
      'retrieval.operation': 'hybrid_rrf_search',
      'retrieval.query': sanitizedText.slice(0, 200),
      'retrieval.result_count': chunks.length,
      'retrieval.document_ids': docIds || 'none',
      'retrieval.max_score': maxScore,
      'retrieval.embedding_status': embeddingStatus,
    },
    events: [{ name: 'in_memory_chunks_ranked', timestampMs: retrievalStartTime + durationMs }],
  });

  return { chunks, citations, storageEngineUsed: 'local_memory', embeddingStatus };
}

/**
 * Returns summary list of all documents currently in the vector store
 */
export async function getStoredDocuments(): Promise<StoredDocument[]> {
  await initializeVectorStore();

  const supabase = getSupabaseConfig();
  if (supabase) {
    try {
      const res = await fetch(`${supabase.url}/rest/v1/sre_knowledge_documents?select=*&order=created_at.desc`, {
        headers: {
          'apikey': supabase.key,
          'Authorization': `Bearer ${supabase.key}`
        }
      });
      if (!res.ok) {
        throw new Error(`Supabase document listing failed with HTTP ${res.status}.`);
      }
      const rows = await res.json();
      if (Array.isArray(rows)) {
        return rows.map((r: any) => ({
          id: r.id,
          title: r.title,
          category: r.category,
          severity: r.severity,
          summary: r.summary,
          rootCause: r.root_cause,
          sourceFilename: r.source_filename,
          createdAt: r.created_at
        }));
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'production') {
        throw new Error('Knowledge store listing failed in production.', { cause: error });
      }
    }
  }

  if (process.env.NODE_ENV === 'production') {
    return inMemoryDocuments;
  }

  return inMemoryDocuments;
}

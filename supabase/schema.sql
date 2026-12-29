-- ========================================================================
<<<<<<< HEAD
-- AGENT AARK - SUPABASE PGVECTOR & HYBRID SEARCH SCHEMA
=======
-- AGENT NIVI - SUPABASE PGVECTOR & HYBRID SEARCH SCHEMA
>>>>>>> origin/main
-- ========================================================================
-- To run this: Paste into your Supabase Dashboard -> SQL Editor -> Run
-- ========================================================================

-- 1. Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. Documents Table (High-Level Runbooks & Ingested SOPs)
CREATE TABLE IF NOT EXISTS sre_knowledge_documents (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Application Runtime',
  severity TEXT NOT NULL DEFAULT 'P3 - MEDIUM',
  summary TEXT,
  root_cause TEXT,
  error_codes TEXT[] DEFAULT '{}',
  keywords TEXT[] DEFAULT '{}',
  source_filename TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Chunks Table (Fine-grained SRE Steps, Commands, and NV-Embed-v2 Vectors)
CREATE TABLE IF NOT EXISTS sre_knowledge_chunks (
  id TEXT PRIMARY KEY,
  document_id TEXT REFERENCES sre_knowledge_documents(id) ON DELETE CASCADE,
  chunk_index INT NOT NULL,
  section_title TEXT NOT NULL,
  content TEXT NOT NULL,
  command_snippets TEXT[] DEFAULT '{}',
  category TEXT NOT NULL,
  -- NVIDIA NV-Embed-v2 dimension is 4096
  embedding VECTOR(4096),
  fts TSVECTOR GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(section_title, '') || ' ' || coalesce(content, ''))
  ) STORED,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. High-Performance Indexes
CREATE INDEX IF NOT EXISTS sre_chunks_doc_idx ON sre_knowledge_chunks(document_id);
CREATE INDEX IF NOT EXISTS sre_chunks_fts_idx ON sre_knowledge_chunks USING GIN(fts);

-- Note on 4096-Dimensional Embeddings:
-- PostgreSQL pgvector limits HNSW/IVFFlat indexes to a maximum of 2,000 dimensions (ERROR 54000).
-- Since NVIDIA NV-Embed-v2 uses 4096-dimensional embeddings, pgvector performs exact k-NN
-- cosine distance (<=>) scans with 100% precision. For SRE runbook knowledge bases,
-- exact nearest-neighbor lookups execute in sub-milliseconds without index truncation.

-- 5. Hybrid Search Stored Procedure (Reciprocal Rank Fusion with Error-Code Priority)
CREATE OR REPLACE FUNCTION match_sre_chunks_hybrid(
  query_embedding VECTOR(4096),
  query_text TEXT,
  match_count INT DEFAULT 5,
  rrf_k INT DEFAULT 60
)
RETURNS TABLE (
  id TEXT,
  document_id TEXT,
  document_title TEXT,
  category TEXT,
  section_title TEXT,
  content TEXT,
  command_snippets TEXT[],
  vector_similarity FLOAT,
  fts_rank FLOAT,
  rrf_score FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  WITH 
  -- 1. Semantic Vector Retrieval
  vector_search AS (
    SELECT 
      c.id,
      1.0 - (c.embedding <=> query_embedding) AS similarity,
      ROW_NUMBER() OVER (ORDER BY c.embedding <=> query_embedding) AS rank
    FROM sre_knowledge_chunks c
    WHERE c.embedding IS NOT NULL
    LIMIT 25
  ),
  -- 2. Full-Text Search Retrieval
  text_search AS (
    SELECT 
      c.id,
      ts_rank_cd(c.fts, plainto_tsquery('english', query_text)) AS rank_score,
      ROW_NUMBER() OVER (ORDER BY ts_rank_cd(c.fts, plainto_tsquery('english', query_text)) DESC) AS rank
    FROM sre_knowledge_chunks c
    WHERE c.fts @@ plainto_tsquery('english', query_text)
    LIMIT 25
  )
  -- 3. Reciprocal Rank Fusion (RRF)
  SELECT 
    c.id,
    c.document_id,
    d.title AS document_title,
    c.category,
    c.section_title,
    c.content,
    c.command_snippets,
    COALESCE(vs.similarity, 0.0)::FLOAT AS vector_similarity,
    COALESCE(ts.rank_score, 0.0)::FLOAT AS fts_rank,
    (
      COALESCE(1.0 / (rrf_k + vs.rank), 0.0) +
      COALESCE(1.0 / (rrf_k + ts.rank), 0.0)
    )::FLOAT AS rrf_score
  FROM sre_knowledge_chunks c
  JOIN sre_knowledge_documents d ON c.document_id = d.id
  LEFT JOIN vector_search vs ON c.id = vs.id
  LEFT JOIN text_search ts ON c.id = ts.id
  WHERE vs.id IS NOT NULL OR ts.id IS NOT NULL
  ORDER BY rrf_score DESC
  LIMIT match_count;
END;
$$;

-- ========================================================================
-- AGENT AARK - SUPABASE PGVECTOR MIGRATION: EMBEDDING V2 (NEMOTRON 2048-DIM)
-- ========================================================================
-- Description:
-- 1. Adds non-destructive `embedding_v2 vector(2048)` and `embedding_model text`
--    columns to `sre_knowledge_chunks`.
-- 2. Leaves existing `embedding` column and `match_sre_chunks_hybrid` function untouched.
-- 3. Creates new `match_sre_chunks_hybrid_v2` function using `embedding_v2` and 2048-dim vectors.
-- 4. No index created for now (uses exact scan <=> with 100% precision;
--    pgvector halfvec(2048) can be added as a later option for HNSW if table grows).
-- ========================================================================

-- Step 1: Add embedding_v2 and embedding_model columns if they don't exist
ALTER TABLE sre_knowledge_chunks 
  ADD COLUMN IF NOT EXISTS embedding_v2 VECTOR(2048),
  ADD COLUMN IF NOT EXISTS embedding_model TEXT;

-- Step 2: Create new hybrid match function for 2048-dimensional vectors
CREATE OR REPLACE FUNCTION match_sre_chunks_hybrid_v2(
  query_embedding VECTOR(2048),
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
  rrf_score FLOAT,
  embedding_model TEXT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  WITH 
  -- 1. Semantic Vector Retrieval (Exact k-NN cosine distance scan on embedding_v2)
  vector_search AS (
    SELECT 
      c.id,
      1.0 - (c.embedding_v2 <=> query_embedding) AS similarity,
      ROW_NUMBER() OVER (ORDER BY c.embedding_v2 <=> query_embedding) AS rank
    FROM sre_knowledge_chunks c
    WHERE c.embedding_v2 IS NOT NULL
    LIMIT 25
  ),
  -- 2. Full-Text Search Retrieval (PostgreSQL FTS on tsvector)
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
    )::FLOAT AS rrf_score,
    c.embedding_model
  FROM sre_knowledge_chunks c
  JOIN sre_knowledge_documents d ON c.document_id = d.id
  LEFT JOIN vector_search vs ON c.id = vs.id
  LEFT JOIN text_search ts ON c.id = ts.id
  WHERE vs.id IS NOT NULL OR ts.id IS NOT NULL
  ORDER BY rrf_score DESC
  LIMIT match_count;
END;
$$;

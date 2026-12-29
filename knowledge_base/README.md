---
doc_id: INDEX-README
doc_type: index
title: "SRE Triage Knowledge Base Overview"
---
# SRE Triage Agent Knowledge Base

Platform: e-commerce on Kubernetes (api-gateway, checkout, payments, PostgreSQL + PgBouncer, Redis, Kafka).

**Runbooks (technical, alert-driven):** RB-001, RB-002, RB-003, RB-004, RB-005, RB-006, RB-007, RB-008, RB-009, RB-010
**SOPs (process, human/agent workflow):** SOP-001, SOP-002, SOP-003, SOP-004, SOP-005, SOP-006, SOP-007, SOP-008, SOP-009, SOP-010

## Typical Incident Flow
Alert -> SOP-001 (triage) -> matching runbook (RB-xxx) -> SOP-002 (declare, SEV1/2) -> SOP-003 (page) + SOP-004 (communicate) -> SOP-006 (evidence) -> SOP-009 (approval) -> remediation -> verify -> SOP-007 (postmortem) -> SOP-010 (tuning) -> SOP-008 (handoff when shift ends).

## Common Failure Chains
- RB-008 Disk -> RB-004 DB pool -> RB-001 Latency -> RB-002 5xx
- RB-005 Redis evictions -> RB-004 DB pool -> RB-001 Latency
- RB-010 Bad deploy -> RB-003 CrashLoop -> RB-006 Consumer lag
- RB-009 Cert expiry -> RB-002 5xx
- RB-008 Disk -> RB-007 Node pressure -> RB-003 CrashLoop

## Ingestion Notes
- One file = one document; chunk by `##` headers and keep the YAML front matter as metadata on each chunk.
- `manifest.json` holds the full relationship graph (nodes + typed edges) for graph-RAG or metadata filtering.
- Relationship types: may_cause / caused_by, follows / followed_by, leads_to / preceded_by.
- Every doc ID (RB-xxx / SOP-xxx) appears verbatim in text, so lexical and hybrid retrieval can follow links.

---
doc_id: SOP-007
doc_type: sop
title: "Blameless Postmortem and Follow-up"
tags: [postmortem, learning]
owner: SRE Lead
version: 1.0
last_reviewed: 2026-10-13
relations:
  leads_to: [SOP-008, SOP-010]
  preceded_by: [SOP-002]
---

# SOP-007: Blameless Postmortem and Follow-up

**Owner:** SRE Lead

## Purpose
Learn from incidents and prevent recurrence.

## Scope
All SEV1/SEV2 incidents; optional for SEV3.

## Procedure
1. Schedule review within 5 business days.
2. Draft the timeline from incident channel, pages, and evidence (SOP-006).
3. Identify contributing factors, not individuals; map to runbooks used and gaps found.
4. Define action items with owners and due dates; track in the backlog.
5. Update affected runbooks and alert thresholds (feeds SOP-010).
6. Publish and ingest the postmortem into the RAG knowledge base.

## Outputs
Postmortem document, action items, runbook updates.

## Related Documents (Knowledge Graph)

**Preceded by:**
- SOP-002 - Incident Declaration and Role Assignment

**Leads to:**
- SOP-008 - Shift Handoff
- SOP-010 - Alert Tuning and Noise Reduction

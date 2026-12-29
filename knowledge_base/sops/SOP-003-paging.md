---
doc_id: SOP-003
doc_type: sop
title: "Escalation and On-Call Paging"
tags: [paging, escalation]
owner: On-Call Program
version: 1.0
last_reviewed: 2026-10-13
relations:
  followed_by: [RB-002, RB-004, RB-009]
  preceded_by: [SOP-002]
---

# SOP-003: Escalation and On-Call Paging

**Owner:** On-Call Program

## Purpose
Reach the right human fast and escalate predictably.

## Scope
Any incident or alert requiring human intervention.

## Procedure
1. Page the primary on-call for the owning team via the paging tool.
2. If no acknowledgement in 5 min (SEV1) or 10 min (SEV2), page secondary, then the manager.
3. Escalate by domain: DBA (RB-004, RB-008), Data Platform (RB-006), Cloud Infra (RB-007), Security (RB-009), Dev team (RB-003, RB-010).
4. Include in the page: severity, runbook ID, evidence summary, and link to the incident channel.
5. Escalate to leadership if SEV1 lasts > 60 min.
6. Log all pages in the incident timeline.

## Outputs
Acknowledged pages, escalation log.

## Related Documents (Knowledge Graph)

**Applied by runbook:**
- RB-002 - Elevated 5xx Error Rate
- RB-004 - PostgreSQL Connection Pool Exhaustion
- RB-009 - TLS Certificate Expiry / Handshake Failures

**Preceded by:**
- SOP-002 - Incident Declaration and Role Assignment

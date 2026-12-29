---
doc_id: SOP-004
doc_type: sop
title: "Incident Communication and Status Updates"
tags: [communication, status-page]
owner: Communications Lead
version: 1.0
last_reviewed: 2026-10-13
relations:
  followed_by: [RB-001, RB-002, RB-009]
  preceded_by: [SOP-002]
---

# SOP-004: Incident Communication and Status Updates

**Owner:** Communications Lead

## Purpose
Keep customers and stakeholders accurately informed.

## Scope
SEV1 and customer-visible SEV2 incidents.

## Procedure
1. Post first status page update within 15 min of declaration: what is affected, not speculation.
2. Update every 30 min (SEV1) or 60 min (SEV2), even if there is no change.
3. Use templates: Investigating, Identified, Monitoring, Resolved.
4. Notify Support and Account teams in `#support-war-room`.
5. Do not share root-cause speculation externally until confirmed.
6. Post Resolved notice with a link to the postmortem commitment (SOP-007).

## Outputs
Status page entries, stakeholder notifications.

## Related Documents (Knowledge Graph)

**Applied by runbook:**
- RB-001 - High API Latency (p99 SLO Breach)
- RB-002 - Elevated 5xx Error Rate
- RB-009 - TLS Certificate Expiry / Handshake Failures

**Preceded by:**
- SOP-002 - Incident Declaration and Role Assignment

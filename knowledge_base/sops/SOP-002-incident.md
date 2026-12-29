---
doc_id: SOP-002
doc_type: sop
title: "Incident Declaration and Role Assignment"
tags: [incident, roles]
owner: Incident Management
version: 1.0
last_reviewed: 2026-10-13
relations:
  followed_by: [RB-001, RB-002, RB-004, RB-007, RB-009, RB-010]
  leads_to: [SOP-003, SOP-004, SOP-006, SOP-007, SOP-008]
  preceded_by: [SOP-001]
---

# SOP-002: Incident Declaration and Role Assignment

**Owner:** Incident Management

## Purpose
Start incidents quickly with clear ownership.

## Scope
SEV1 and SEV2 events.

## Procedure
1. Create an incident channel `#inc-YYYYMMDD-<service>`.
2. Assign Incident Commander (IC), Operations Lead, and Communications Lead; the Triage Agent acts as scribe/analyst.
3. Post initial summary: impact, start time, suspected runbook, current severity.
4. Page required responders via SOP-003.
5. Start status communications via SOP-004 for SEV1 (and SEV2 if customer-visible).
6. Capture diagnostics via SOP-006 before disruptive changes.
7. Run a 15-minute checkpoint cadence until resolved; then trigger SOP-007.

## Outputs
Incident channel, role roster, timeline.

## Related Documents (Knowledge Graph)

**Applied by runbook:**
- RB-001 - High API Latency (p99 SLO Breach)
- RB-002 - Elevated 5xx Error Rate
- RB-004 - PostgreSQL Connection Pool Exhaustion
- RB-007 - Kubernetes Node NotReady / Resource Exhaustion
- RB-009 - TLS Certificate Expiry / Handshake Failures
- RB-010 - Bad Deployment Detection and Rollback

**Preceded by:**
- SOP-001 - Alert Triage and Severity Classification

**Leads to:**
- SOP-003 - Escalation and On-Call Paging
- SOP-004 - Incident Communication and Status Updates
- SOP-006 - Diagnostic Evidence Collection
- SOP-007 - Blameless Postmortem and Follow-up
- SOP-008 - Shift Handoff

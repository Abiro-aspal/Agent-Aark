---
doc_id: SOP-001
doc_type: sop
title: "Alert Triage and Severity Classification"
tags: [triage, severity]
owner: SRE Lead
version: 1.0
last_reviewed: 2026-10-13
relations:
  followed_by: [RB-001, RB-002, RB-003, RB-004, RB-005, RB-006, RB-007, RB-008, RB-009, RB-010]
  leads_to: [SOP-002, SOP-010]
---

# SOP-001: Alert Triage and Severity Classification

**Owner:** SRE Lead

## Purpose
Give every alert a consistent severity and route it to the right runbook.

## Scope
All alerts reaching the SRE Triage Agent.

## Procedure
1. Deduplicate and group alerts by service and time window (5 min).
2. Match alert name to the runbook index (`manifest.json`) and load the runbook.
3. Assign severity: SEV1 = customer-facing outage or data loss risk; SEV2 = degraded service/SLO burn; SEV3 = no customer impact; SEV4 = informational.
4. Check for related active incidents; attach alert instead of opening duplicates.
5. For SEV1/SEV2, start SOP-002. For SEV3/4, create a ticket and follow the runbook at normal priority.
6. Record triage decision with reasoning (feeds SOP-007 and SOP-010).

## Outputs
Severity label, selected runbook, triage note.

## Related Documents (Knowledge Graph)

**Applied by runbook:**
- RB-001 - High API Latency (p99 SLO Breach)
- RB-002 - Elevated 5xx Error Rate
- RB-003 - Pod CrashLoopBackOff / OOMKilled
- RB-004 - PostgreSQL Connection Pool Exhaustion
- RB-005 - Redis Memory Pressure / Eviction Storm
- RB-006 - Kafka Consumer Lag
- RB-007 - Kubernetes Node NotReady / Resource Exhaustion
- RB-008 - Disk Space Exhaustion
- RB-009 - TLS Certificate Expiry / Handshake Failures
- RB-010 - Bad Deployment Detection and Rollback

**Leads to:**
- SOP-002 - Incident Declaration and Role Assignment
- SOP-010 - Alert Tuning and Noise Reduction

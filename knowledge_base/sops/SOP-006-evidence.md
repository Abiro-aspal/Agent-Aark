---
doc_id: SOP-006
doc_type: sop
title: "Diagnostic Evidence Collection"
tags: [evidence, forensics]
owner: SRE Team
version: 1.0
last_reviewed: 2026-10-13
relations:
  followed_by: [RB-001, RB-002, RB-003, RB-004, RB-005, RB-006, RB-007, RB-008, RB-010]
  preceded_by: [SOP-002, SOP-005, SOP-009]
---

# SOP-006: Diagnostic Evidence Collection

**Owner:** SRE Team

## Purpose
Preserve evidence before remediation so root cause analysis is possible.

## Scope
Before any disruptive action in any runbook.

## Procedure
1. Snapshot dashboards (latency, errors, saturation) for the incident window.
2. Save `kubectl describe` and logs for affected pods, including `--previous`.
3. Export DB state: `pg_stat_activity`, locks, replication status.
4. Record Kafka consumer group state and Redis INFO output.
5. Attach artifacts to the incident channel with timestamps.
6. Note the exact commands run and outputs observed.

## Outputs
Evidence bundle attached to incident.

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
- RB-010 - Bad Deployment Detection and Rollback

**Preceded by:**
- SOP-002 - Incident Declaration and Role Assignment
- SOP-005 - Rollback and Change Freeze
- SOP-009 - Safe Remediation and Approval Tiers

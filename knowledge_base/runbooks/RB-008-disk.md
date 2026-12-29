---
doc_id: RB-008
doc_type: runbook
title: "Disk Space Exhaustion"
service: nodes / postgres / kafka volumes
default_severity: SEV2
alerts: [DiskUsageHigh, PredictDiskFull4h]
tags: [disk, storage, capacity]
owner: SRE Team
version: 1.0
last_reviewed: 2026-10-13
relations:
  follows: [SOP-001, SOP-006, SOP-009, SOP-010]
  may_cause: [RB-004, RB-006, RB-007]
---

# RB-008: Disk Space Exhaustion

**Service:** nodes / postgres / kafka volumes | **Default severity:** SEV2 | **Triggering alerts:** DiskUsageHigh, PredictDiskFull4h

## Symptoms
- Filesystem > 85% or predicted full in 4h
- Write errors, read-only filesystem
- Slow IO

## Impact
Database write failures (RB-004), broker failures (RB-006), node DiskPressure (RB-007).

## Prerequisites
- Triage per SOP-001 completed and severity assigned.
- Collect evidence per SOP-006 before any disruptive step.
- All remediation actions are governed by SOP-009 approval tiers.

## Diagnosis Steps
1. **Find the volume** - `df -h`; `kubectl exec <pod> -- df -h`
2. **Find the growth source** - `du -xh --max-depth=2 / | sort -h | tail`
3. **Check logs and WAL** - Unrotated logs, Postgres WAL accumulation (stuck replication slot), Kafka retention.
4. **Check replication slots** - `SELECT slot_name, active FROM pg_replication_slots;`

## Remediation
1. Rotate/compress logs (Tier 1).
2. Drop inactive replication slot (Tier 3, DBA approval).
3. Expand PVC (Tier 2): `kubectl patch pvc ...`.
4. Reduce Kafka retention temporarily (Tier 2).

## Verification
Usage < 75% with stable growth.

## Escalation
Escalate to DBA or Data Platform for slot/retention decisions.

## Related Documents (Knowledge Graph)

**Can lead to:**
- RB-004 - PostgreSQL Connection Pool Exhaustion
- RB-006 - Kafka Consumer Lag
- RB-007 - Kubernetes Node NotReady / Resource Exhaustion

**Follows procedure:**
- SOP-001 - Alert Triage and Severity Classification
- SOP-006 - Diagnostic Evidence Collection
- SOP-009 - Safe Remediation and Approval Tiers
- SOP-010 - Alert Tuning and Noise Reduction

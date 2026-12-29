---
doc_id: RB-004
doc_type: runbook
title: "PostgreSQL Connection Pool Exhaustion"
service: postgres-primary
default_severity: SEV1
alerts: [PostgresConnectionsHigh, PgBouncerWaitingClients]
tags: [database, postgres, connections]
owner: SRE Team
version: 1.0
last_reviewed: 2026-10-13
relations:
  caused_by: [RB-005, RB-008]
  follows: [SOP-001, SOP-002, SOP-003, SOP-006, SOP-009]
  may_cause: [RB-001, RB-002, RB-006]
---

# RB-004: PostgreSQL Connection Pool Exhaustion

**Service:** postgres-primary | **Default severity:** SEV1 | **Triggering alerts:** PostgresConnectionsHigh, PgBouncerWaitingClients

## Symptoms
- Connections > 90% of max_connections
- PgBouncer cl_waiting > 0 for 2 min
- 'too many connections' in app logs

## Impact
Queries queue; latency (RB-001) then 5xx (RB-002); consumers stall (RB-006).

## Prerequisites
- Triage per SOP-001 completed and severity assigned.
- Collect evidence per SOP-006 before any disruptive step.
- All remediation actions are governed by SOP-009 approval tiers.

## Diagnosis Steps
1. **Measure saturation** - `SELECT state, count(*) FROM pg_stat_activity GROUP BY 1;`
2. **Find long/idle-in-transaction sessions** - `SELECT pid, now()-xact_start AS age, query FROM pg_stat_activity WHERE state='idle in transaction' ORDER BY age DESC LIMIT 10;`
3. **Find lock blockers** - `SELECT * FROM pg_blocking_pids(<pid>);`
4. **Check cache hit ratio** - Cache miss storm pushes load to DB -> RB-005.
5. **Check disk** - Slow IO from full disk -> RB-008.

## Remediation
1. Terminate idle-in-transaction sessions > 5 min: `SELECT pg_terminate_backend(pid)...` (Tier 2, approval required).
2. Restart the leaking client deployment (Tier 1).
3. Temporarily raise PgBouncer pool_size by 20% (Tier 2).
4. Never restart the primary without IC approval (Tier 3).

## Verification
Connections < 70%, cl_waiting = 0, p99 latency recovered.

## Escalation
Page DBA on-call if blockers are not identifiable in 10 min.

## Related Documents (Knowledge Graph)

**Can be caused by:**
- RB-005 - Redis Memory Pressure / Eviction Storm
- RB-008 - Disk Space Exhaustion

**Can lead to:**
- RB-001 - High API Latency (p99 SLO Breach)
- RB-002 - Elevated 5xx Error Rate
- RB-006 - Kafka Consumer Lag

**Follows procedure:**
- SOP-001 - Alert Triage and Severity Classification
- SOP-002 - Incident Declaration and Role Assignment
- SOP-003 - Escalation and On-Call Paging
- SOP-006 - Diagnostic Evidence Collection
- SOP-009 - Safe Remediation and Approval Tiers

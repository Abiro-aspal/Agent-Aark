---
doc_id: RB-001
doc_type: runbook
title: "High API Latency (p99 SLO Breach)"
service: api-gateway
default_severity: SEV2
alerts: [APIHighP99Latency, CheckoutLatencySLOBurn]
tags: [latency, slo, gateway]
owner: SRE Team
version: 1.0
last_reviewed: 2026-10-13
relations:
  caused_by: [RB-004, RB-005, RB-010]
  follows: [SOP-001, SOP-002, SOP-004, SOP-006, SOP-009]
  may_cause: [RB-002]
---

# RB-001: High API Latency (p99 SLO Breach)

**Service:** api-gateway | **Default severity:** SEV2 | **Triggering alerts:** APIHighP99Latency, CheckoutLatencySLOBurn

## Symptoms
- p99 latency > 1.5s for 5+ min
- Error budget burn rate > 6x
- Client timeouts rising

## Impact
Slow page loads and checkout; risk of cascading 5xx (see RB-002).

## Prerequisites
- Triage per SOP-001 completed and severity assigned.
- Collect evidence per SOP-006 before any disruptive step.
- All remediation actions are governed by SOP-009 approval tiers.

## Diagnosis Steps
1. **Identify the slow hop** - Check tracing dashboard (Tempo/Jaeger) for the slowest span by service. `kubectl top pods -n prod --sort-by=cpu`
2. **Check DB saturation** - Run `SELECT count(*), state FROM pg_stat_activity GROUP BY state;` High 'active' or waiting counts -> RB-004.
3. **Check cache health** - `redis-cli INFO stats | grep -E 'evicted|keyspace_misses'`. Rising evictions/misses -> RB-005.
4. **Check async backlog** - `kafka-consumer-groups --describe --group orders-consumer`. Lag growth -> RB-006.
5. **Check recent changes** - List deploys in last 60 min: `kubectl rollout history deploy -n prod`. Correlated release -> RB-010.
6. **Check node pressure** - `kubectl describe nodes | grep -A5 Conditions`. MemoryPressure/DiskPressure -> RB-007 / RB-008.

## Remediation
1. If root cause is a downstream runbook, execute that runbook; do not scale blindly.
2. If CPU-bound and no downstream cause: scale HPA `kubectl scale deploy api-gateway --replicas=+50%` (max 20) - allowed under SOP-009 Tier 1.
3. Enable gateway rate-limit on non-critical endpoints (Tier 2, needs approval per SOP-009).

## Verification
p99 < 800ms for 15 consecutive minutes and burn rate < 1x.

## Escalation
Escalate to Platform Team on-call if no cause is found in 20 min (SOP-003).

## Related Documents (Knowledge Graph)

**Can be caused by:**
- RB-004 - PostgreSQL Connection Pool Exhaustion
- RB-005 - Redis Memory Pressure / Eviction Storm
- RB-010 - Bad Deployment Detection and Rollback

**Can lead to:**
- RB-002 - Elevated 5xx Error Rate

**Follows procedure:**
- SOP-001 - Alert Triage and Severity Classification
- SOP-002 - Incident Declaration and Role Assignment
- SOP-004 - Incident Communication and Status Updates
- SOP-006 - Diagnostic Evidence Collection
- SOP-009 - Safe Remediation and Approval Tiers

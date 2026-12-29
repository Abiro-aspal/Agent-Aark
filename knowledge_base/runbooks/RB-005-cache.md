---
doc_id: RB-005
doc_type: runbook
title: "Redis Memory Pressure / Eviction Storm"
service: redis-cache
default_severity: SEV2
alerts: [RedisMemoryHigh, RedisEvictionsHigh]
tags: [cache, redis, memory]
owner: SRE Team
version: 1.0
last_reviewed: 2026-10-13
relations:
  follows: [SOP-001, SOP-006, SOP-009, SOP-010]
  may_cause: [RB-001, RB-004]
---

# RB-005: Redis Memory Pressure / Eviction Storm

**Service:** redis-cache | **Default severity:** SEV2 | **Triggering alerts:** RedisMemoryHigh, RedisEvictionsHigh

## Symptoms
- used_memory > 90% maxmemory
- evicted_keys rate rising
- Cache hit ratio < 70%

## Impact
Cache misses shift load to Postgres (RB-004) and raise latency (RB-001).

## Prerequisites
- Triage per SOP-001 completed and severity assigned.
- Collect evidence per SOP-006 before any disruptive step.
- All remediation actions are governed by SOP-009 approval tiers.

## Diagnosis Steps
1. **Check memory** - `redis-cli INFO memory | grep -E 'used_memory_human|maxmemory_human'`
2. **Find big keys** - `redis-cli --bigkeys` (run on replica).
3. **Check TTL hygiene** - `redis-cli INFO keyspace`; many keys with no expiry indicate a TTL bug.
4. **Check hit ratio** - keyspace_hits / (hits + misses).
5. **Check for recent deploy** - New caching logic or key format change -> RB-010.

## Remediation
1. Delete the offending key namespace by pattern on replica-verified list (Tier 2).
2. Scale Redis memory tier (Tier 2).
3. Enable `allkeys-lru` policy if currently `noeviction` (Tier 2).
4. Watch Postgres connections closely (RB-004) during recovery.

## Verification
Memory < 80%, hit ratio > 90%, DB connections normal.

## Escalation
Escalate to owning service team for TTL/key design fix.

## Related Documents (Knowledge Graph)

**Can lead to:**
- RB-001 - High API Latency (p99 SLO Breach)
- RB-004 - PostgreSQL Connection Pool Exhaustion

**Follows procedure:**
- SOP-001 - Alert Triage and Severity Classification
- SOP-006 - Diagnostic Evidence Collection
- SOP-009 - Safe Remediation and Approval Tiers
- SOP-010 - Alert Tuning and Noise Reduction

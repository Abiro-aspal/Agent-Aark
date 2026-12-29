---
doc_id: RB-006
doc_type: runbook
title: "Kafka Consumer Lag"
service: kafka / orders-consumer
default_severity: SEV2
alerts: [KafkaConsumerLagHigh, KafkaConsumerStalled]
tags: [kafka, lag, async]
owner: SRE Team
version: 1.0
last_reviewed: 2026-10-13
relations:
  caused_by: [RB-003, RB-004, RB-008]
  follows: [SOP-001, SOP-006, SOP-008, SOP-009]
---

# RB-006: Kafka Consumer Lag

**Service:** kafka / orders-consumer | **Default severity:** SEV2 | **Triggering alerts:** KafkaConsumerLagHigh, KafkaConsumerStalled

## Symptoms
- Lag > 50k messages and growing for 10 min
- Consumer group rebalancing repeatedly
- Delayed order confirmations

## Impact
Delayed downstream processing (emails, inventory, fulfilment). Data staleness.

## Prerequisites
- Triage per SOP-001 completed and severity assigned.
- Collect evidence per SOP-006 before any disruptive step.
- All remediation actions are governed by SOP-009 approval tiers.

## Diagnosis Steps
1. **Describe the group** - `kafka-consumer-groups --bootstrap-server $BS --describe --group orders-consumer`
2. **Check consumer pods** - Crashing consumers -> RB-003.
3. **Check downstream DB** - Slow writes or pool exhaustion -> RB-004.
4. **Check poison messages** - Same offset retried repeatedly in logs.
5. **Check broker health** - Under-replicated partitions, disk -> RB-008.

## Remediation
1. Scale consumers up to partition count (Tier 1).
2. Skip poison message to DLQ via runbook script `dlq-skip.sh <topic> <partition> <offset>` (Tier 2).
3. Pause non-critical producers if broker is unhealthy (Tier 2).

## Verification
Lag trending down and < 1k; no rebalances for 15 min.

## Escalation
Escalate to Data Platform on-call for broker-level issues.

## Related Documents (Knowledge Graph)

**Can be caused by:**
- RB-003 - Pod CrashLoopBackOff / OOMKilled
- RB-004 - PostgreSQL Connection Pool Exhaustion
- RB-008 - Disk Space Exhaustion

**Follows procedure:**
- SOP-001 - Alert Triage and Severity Classification
- SOP-006 - Diagnostic Evidence Collection
- SOP-008 - Shift Handoff
- SOP-009 - Safe Remediation and Approval Tiers

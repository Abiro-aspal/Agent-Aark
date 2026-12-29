---
doc_id: SOP-009
doc_type: sop
title: "Safe Remediation and Approval Tiers"
tags: [safety, approvals, agent]
owner: Security and SRE Leadership
version: 1.0
last_reviewed: 2026-10-13
relations:
  followed_by: [RB-001, RB-003, RB-004, RB-005, RB-006, RB-007, RB-008, RB-009, RB-010]
  leads_to: [SOP-006]
  preceded_by: [SOP-005]
---

# SOP-009: Safe Remediation and Approval Tiers

**Owner:** Security and SRE Leadership

## Purpose
Define what the Triage Agent may do autonomously versus what needs human approval.

## Scope
Every remediation action in every runbook.

## Procedure
1. Tier 0 - Read-only: queries, describes, log reads. Always allowed.
2. Tier 1 - Low risk, reversible: scale up replicas, restart a single stateless deployment, rotate logs. Agent may execute, then notify the channel.
3. Tier 2 - Moderate risk: terminate DB sessions, drain nodes, raise resource limits, change cache policy, expand volumes. Requires explicit approval from the IC or service owner.
4. Tier 3 - High risk: DB restarts, replication slot drops, rollback with migrations, manual certificate install, data deletion. Requires IC and domain owner approval.
5. Always run SOP-006 evidence capture before Tier 2/3 actions.
6. State the expected effect, rollback plan, and verification criteria with every approval request.
7. Log every action with approver and outcome.

## Outputs
Approved action log.

## Related Documents (Knowledge Graph)

**Applied by runbook:**
- RB-001 - High API Latency (p99 SLO Breach)
- RB-003 - Pod CrashLoopBackOff / OOMKilled
- RB-004 - PostgreSQL Connection Pool Exhaustion
- RB-005 - Redis Memory Pressure / Eviction Storm
- RB-006 - Kafka Consumer Lag
- RB-007 - Kubernetes Node NotReady / Resource Exhaustion
- RB-008 - Disk Space Exhaustion
- RB-009 - TLS Certificate Expiry / Handshake Failures
- RB-010 - Bad Deployment Detection and Rollback

**Preceded by:**
- SOP-005 - Rollback and Change Freeze

**Leads to:**
- SOP-006 - Diagnostic Evidence Collection

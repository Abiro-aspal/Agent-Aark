---
doc_id: RB-003
doc_type: runbook
title: "Pod CrashLoopBackOff / OOMKilled"
service: kubernetes workloads
default_severity: SEV2
alerts: [KubePodCrashLooping, ContainerOOMKilled]
tags: [kubernetes, oom, crashloop]
owner: SRE Team
version: 1.0
last_reviewed: 2026-10-13
relations:
  caused_by: [RB-007, RB-010]
  follows: [SOP-001, SOP-005, SOP-006, SOP-009]
  may_cause: [RB-002, RB-006]
---

# RB-003: Pod CrashLoopBackOff / OOMKilled

**Service:** kubernetes workloads | **Default severity:** SEV2 | **Triggering alerts:** KubePodCrashLooping, ContainerOOMKilled

## Symptoms
- Pod restarts > 3 in 10 min
- Last state reason OOMKilled or Error
- Replicas below desired count

## Impact
Reduced capacity; can trigger 5xx (RB-002) and consumer lag (RB-006).

## Prerequisites
- Triage per SOP-001 completed and severity assigned.
- Collect evidence per SOP-006 before any disruptive step.
- All remediation actions are governed by SOP-009 approval tiers.

## Diagnosis Steps
1. **Get the reason** - `kubectl describe pod <pod> -n prod` -> Last State, Exit Code (137 = OOM, 1 = app error).
2. **Read previous logs** - `kubectl logs <pod> -n prod --previous --tail=200`.
3. **Check config/secret changes** - `kubectl rollout history deploy/<name>`; diff ConfigMap versions.
4. **Check dependencies at startup** - Failed DB/Redis connection at boot -> RB-004 / RB-005.
5. **Check node** - If many pods on one node are failing -> RB-007.

## Remediation
1. OOMKilled: raise memory limit by 25% temporarily (Tier 2, SOP-009) and open ticket for profiling.
2. Bad config/image: rollback via RB-010.
3. Dependency failure: fix dependency, then `kubectl rollout restart deploy/<name>` (Tier 1).

## Verification
All pods Ready, 0 restarts in 30 min.

## Escalation
Escalate to owning dev team if exit code is app error with no recent change.

## Related Documents (Knowledge Graph)

**Can be caused by:**
- RB-007 - Kubernetes Node NotReady / Resource Exhaustion
- RB-010 - Bad Deployment Detection and Rollback

**Can lead to:**
- RB-002 - Elevated 5xx Error Rate
- RB-006 - Kafka Consumer Lag

**Follows procedure:**
- SOP-001 - Alert Triage and Severity Classification
- SOP-005 - Rollback and Change Freeze
- SOP-006 - Diagnostic Evidence Collection
- SOP-009 - Safe Remediation and Approval Tiers

---
doc_id: RB-007
doc_type: runbook
title: "Kubernetes Node NotReady / Resource Exhaustion"
service: k8s nodes
default_severity: SEV2
alerts: [KubeNodeNotReady, NodeMemoryPressure, NodeCPUSaturation]
tags: [kubernetes, node, capacity]
owner: SRE Team
version: 1.0
last_reviewed: 2026-10-13
relations:
  caused_by: [RB-008]
  follows: [SOP-001, SOP-002, SOP-006, SOP-009]
  may_cause: [RB-003]
---

# RB-007: Kubernetes Node NotReady / Resource Exhaustion

**Service:** k8s nodes | **Default severity:** SEV2 | **Triggering alerts:** KubeNodeNotReady, NodeMemoryPressure, NodeCPUSaturation

## Symptoms
- Node status NotReady > 3 min
- Pods evicted or Pending
- kubelet unresponsive

## Impact
Capacity loss; pods rescheduled; can cause crashloops (RB-003).

## Prerequisites
- Triage per SOP-001 completed and severity assigned.
- Collect evidence per SOP-006 before any disruptive step.
- All remediation actions are governed by SOP-009 approval tiers.

## Diagnosis Steps
1. **Identify node** - `kubectl get nodes`; `kubectl describe node <node>`
2. **Check conditions** - MemoryPressure, DiskPressure (-> RB-008), PIDPressure.
3. **Check noisy neighbours** - `kubectl top pods --all-namespaces --sort-by=memory`
4. **Check cloud events** - Instance retirement, spot interruption, network issues.

## Remediation
1. Cordon and drain: `kubectl cordon <node>` then `kubectl drain <node> --ignore-daemonsets --delete-emptydir-data` (Tier 2).
2. Replace node via autoscaling group (Tier 2).
3. Set resource limits on offending workload; open ticket (Tier 1).

## Verification
All nodes Ready; no Pending pods; cluster headroom > 25%.

## Escalation
Escalate to Cloud Infra on-call if multiple nodes affected (possible AZ issue) -> declare incident (SOP-002).

## Related Documents (Knowledge Graph)

**Can be caused by:**
- RB-008 - Disk Space Exhaustion

**Can lead to:**
- RB-003 - Pod CrashLoopBackOff / OOMKilled

**Follows procedure:**
- SOP-001 - Alert Triage and Severity Classification
- SOP-002 - Incident Declaration and Role Assignment
- SOP-006 - Diagnostic Evidence Collection
- SOP-009 - Safe Remediation and Approval Tiers

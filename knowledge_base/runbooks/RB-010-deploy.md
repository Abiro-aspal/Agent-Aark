---
doc_id: RB-010
doc_type: runbook
title: "Bad Deployment Detection and Rollback"
service: all services (CI/CD)
default_severity: SEV2
alerts: [PostDeployErrorSpike, CanaryAnalysisFailed]
tags: [deploy, rollback, release]
owner: SRE Team
version: 1.0
last_reviewed: 2026-10-13
relations:
  follows: [SOP-001, SOP-002, SOP-005, SOP-006, SOP-009]
  may_cause: [RB-001, RB-002, RB-003]
---

# RB-010: Bad Deployment Detection and Rollback

**Service:** all services (CI/CD) | **Default severity:** SEV2 | **Triggering alerts:** PostDeployErrorSpike, CanaryAnalysisFailed

## Symptoms
- Error/latency regression within 30 min of a deploy
- Canary failing
- New crash patterns after release

## Impact
Source of many incidents; fixes RB-001, RB-002, RB-003 symptoms when they are release-induced.

## Prerequisites
- Triage per SOP-001 completed and severity assigned.
- Collect evidence per SOP-006 before any disruptive step.
- All remediation actions are governed by SOP-009 approval tiers.

## Diagnosis Steps
1. **Confirm correlation** - Compare metric inflection time with deploy timestamp (`kubectl rollout history`, CI/CD log).
2. **Check diff** - Review commit range, config, and migration changes.
3. **Check DB migrations** - Irreversible migrations block simple rollback; consult DBA first.

## Remediation
1. Roll back: `kubectl rollout undo deploy/<name>` (Tier 1 if previous version healthy and no migration; otherwise Tier 3).
2. Freeze further deploys (SOP-005).
3. Open postmortem item for test gap.

## Verification
Metrics return to pre-deploy baseline for 30 min.

## Escalation
Notify release owner; escalate to Eng Manager if rollback fails.

## Related Documents (Knowledge Graph)

**Can lead to:**
- RB-001 - High API Latency (p99 SLO Breach)
- RB-002 - Elevated 5xx Error Rate
- RB-003 - Pod CrashLoopBackOff / OOMKilled

**Follows procedure:**
- SOP-001 - Alert Triage and Severity Classification
- SOP-002 - Incident Declaration and Role Assignment
- SOP-005 - Rollback and Change Freeze
- SOP-006 - Diagnostic Evidence Collection
- SOP-009 - Safe Remediation and Approval Tiers

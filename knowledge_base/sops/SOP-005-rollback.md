---
doc_id: SOP-005
doc_type: sop
title: "Rollback and Change Freeze"
tags: [rollback, change-management]
owner: Release Engineering
version: 1.0
last_reviewed: 2026-10-13
relations:
  followed_by: [RB-002, RB-003, RB-010]
  leads_to: [SOP-006, SOP-009]
---

# SOP-005: Rollback and Change Freeze

**Owner:** Release Engineering

## Purpose
Reverse risky changes safely and prevent further churn.

## Scope
Release-correlated incidents (see RB-010).

## Procedure
1. Confirm correlation between change and symptoms with timestamps.
2. Check the change for irreversible components (DB migrations, data backfills). If present, involve the DBA before rollback.
3. Obtain approval per SOP-009 tier, then execute rollback.
4. Announce change freeze in `#deployments`; block pipeline for affected service.
5. Verify via the runbook's verification criteria.
6. Lift the freeze only with IC approval after a fix is validated in staging.

## Outputs
Rollback record, freeze notice.

## Related Documents (Knowledge Graph)

**Applied by runbook:**
- RB-002 - Elevated 5xx Error Rate
- RB-003 - Pod CrashLoopBackOff / OOMKilled
- RB-010 - Bad Deployment Detection and Rollback

**Leads to:**
- SOP-006 - Diagnostic Evidence Collection
- SOP-009 - Safe Remediation and Approval Tiers

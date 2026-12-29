---
doc_id: RB-002
doc_type: runbook
title: "Elevated 5xx Error Rate"
service: api-gateway / checkout
default_severity: SEV1
alerts: [Http5xxRateHigh, CheckoutErrorRatioHigh]
tags: [errors, 5xx, sev1]
owner: SRE Team
version: 1.0
last_reviewed: 2026-10-13
relations:
  caused_by: [RB-001, RB-003, RB-004, RB-009, RB-010]
  follows: [SOP-001, SOP-002, SOP-003, SOP-004, SOP-005, SOP-006]
---

# RB-002: Elevated 5xx Error Rate

**Service:** api-gateway / checkout | **Default severity:** SEV1 | **Triggering alerts:** Http5xxRateHigh, CheckoutErrorRatioHigh

## Symptoms
- 5xx ratio > 2% for 3 min
- Spikes of 502/503/504 from ingress
- Payment failures reported by support

## Impact
Customer-visible failures; revenue loss. Treat as SEV1 if checkout or payments are affected.

## Prerequisites
- Triage per SOP-001 completed and severity assigned.
- Collect evidence per SOP-006 before any disruptive step.
- All remediation actions are governed by SOP-009 approval tiers.

## Diagnosis Steps
1. **Classify the error** - Split by status code: 502/504 = upstream unreachable/timeouts; 500 = app bug; 503 = no healthy backends.
2. **Check pod health** - `kubectl get pods -n prod | grep -v Running`. CrashLoopBackOff -> RB-003.
3. **Check TLS** - `echo | openssl s_client -connect api.example.com:443 2>/dev/null | openssl x509 -noout -dates`. Expired/near-expiry -> RB-009.
4. **Check DB errors** - Search logs for `too many connections` / `timeout acquiring connection` -> RB-004.
5. **Check release timing** - Error onset within 15 min of a deploy -> RB-010 (rollback).

## Remediation
1. Declare incident (SOP-002) immediately if SEV1 criteria met.
2. Apply the matching downstream runbook.
3. If a deploy correlates, rollback first, investigate later (SOP-005).

## Verification
5xx ratio < 0.5% for 10 min; synthetic checkout transaction passes.

## Escalation
Page Incident Commander and service owner (SOP-003). Post status page update within 15 min (SOP-004).

## Related Documents (Knowledge Graph)

**Can be caused by:**
- RB-001 - High API Latency (p99 SLO Breach)
- RB-003 - Pod CrashLoopBackOff / OOMKilled
- RB-004 - PostgreSQL Connection Pool Exhaustion
- RB-009 - TLS Certificate Expiry / Handshake Failures
- RB-010 - Bad Deployment Detection and Rollback

**Follows procedure:**
- SOP-001 - Alert Triage and Severity Classification
- SOP-002 - Incident Declaration and Role Assignment
- SOP-003 - Escalation and On-Call Paging
- SOP-004 - Incident Communication and Status Updates
- SOP-005 - Rollback and Change Freeze
- SOP-006 - Diagnostic Evidence Collection

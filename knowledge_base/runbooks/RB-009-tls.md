---
doc_id: RB-009
doc_type: runbook
title: "TLS Certificate Expiry / Handshake Failures"
service: ingress / cert-manager
default_severity: SEV1
alerts: [CertExpiringSoon, TLSHandshakeErrors]
tags: [tls, certificates, security]
owner: SRE Team
version: 1.0
last_reviewed: 2026-10-13
relations:
  follows: [SOP-001, SOP-002, SOP-003, SOP-004, SOP-009]
  may_cause: [RB-002]
---

# RB-009: TLS Certificate Expiry / Handshake Failures

**Service:** ingress / cert-manager | **Default severity:** SEV1 | **Triggering alerts:** CertExpiringSoon, TLSHandshakeErrors

## Symptoms
- Cert expires < 14 days (warning) / < 3 days (critical)
- Clients report SSL errors
- cert-manager Certificate not Ready

## Impact
Total outage for affected hostnames; surfaces as 5xx/connection errors (RB-002).

## Prerequisites
- Triage per SOP-001 completed and severity assigned.
- Collect evidence per SOP-006 before any disruptive step.
- All remediation actions are governed by SOP-009 approval tiers.

## Diagnosis Steps
1. **Check expiry** - `kubectl get certificate -A`; `openssl s_client` as in RB-002.
2. **Check cert-manager** - `kubectl describe certificate <name>`; `kubectl logs -n cert-manager deploy/cert-manager`
3. **Check ACME challenge** - DNS/HTTP challenge failing? `kubectl get challenges -A`

## Remediation
1. Force renewal: delete the Secret or annotate Certificate to re-issue (Tier 2).
2. If ACME blocked, install manually issued cert from Security team (Tier 3).
3. Verify ingress reloads.

## Verification
Handshake succeeds; expiry > 60 days; alerts clear.

## Escalation
Page Security on-call if manual issuance is required (SOP-003).

## Related Documents (Knowledge Graph)

**Can lead to:**
- RB-002 - Elevated 5xx Error Rate

**Follows procedure:**
- SOP-001 - Alert Triage and Severity Classification
- SOP-002 - Incident Declaration and Role Assignment
- SOP-003 - Escalation and On-Call Paging
- SOP-004 - Incident Communication and Status Updates
- SOP-009 - Safe Remediation and Approval Tiers

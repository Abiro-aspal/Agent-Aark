---
doc_id: SOP-010
doc_type: sop
title: "Alert Tuning and Noise Reduction"
tags: [alerts, tuning]
owner: SRE Team
version: 1.0
last_reviewed: 2026-10-13
relations:
  followed_by: [RB-005, RB-008]
  preceded_by: [SOP-001, SOP-007]
---

# SOP-010: Alert Tuning and Noise Reduction

**Owner:** SRE Team

## Purpose
Reduce false positives and improve signal quality.

## Scope
Alert rules feeding the Triage Agent.

## Procedure
1. Weekly review: alerts fired, actionable ratio, time-to-ack.
2. Mark alerts that required no action as noisy; propose threshold, duration, or grouping change.
3. Use postmortem findings (SOP-007) to add missing alerts.
4. Test changes in staging or silence-mode before enabling.
5. Update alert-to-runbook mappings in `manifest.json` and re-ingest.
6. Track metrics: noise ratio target < 20%.

## Outputs
Alert rule changes, updated mappings.

## Related Documents (Knowledge Graph)

**Applied by runbook:**
- RB-005 - Redis Memory Pressure / Eviction Storm
- RB-008 - Disk Space Exhaustion

**Preceded by:**
- SOP-001 - Alert Triage and Severity Classification
- SOP-007 - Blameless Postmortem and Follow-up

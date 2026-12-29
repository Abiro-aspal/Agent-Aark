---
doc_id: SOP-008
doc_type: sop
title: "Shift Handoff"
tags: [handoff, continuity]
owner: On-Call Program
version: 1.0
last_reviewed: 2026-10-13
relations:
  followed_by: [RB-006]
  preceded_by: [SOP-002, SOP-007]
---

# SOP-008: Shift Handoff

**Owner:** On-Call Program

## Purpose
Ensure continuity between on-call shifts and between agent sessions.

## Scope
End of every on-call shift or when ownership changes.

## Procedure
1. List open incidents, their severity, current runbook, and next action.
2. List mitigations still in place (e.g. temporary scale-ups, paused producers) with revert criteria.
3. List watch items (e.g. lag trending, disk growth).
4. Confirm the incoming engineer acknowledges in writing.
5. Update the handoff log; the Triage Agent loads it at session start.

## Outputs
Handoff note.

## Related Documents (Knowledge Graph)

**Applied by runbook:**
- RB-006 - Kafka Consumer Lag

**Preceded by:**
- SOP-002 - Incident Declaration and Role Assignment
- SOP-007 - Blameless Postmortem and Follow-up

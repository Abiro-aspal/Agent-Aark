import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateL1Eligibility } from '../src/data/knowledgeBase';
import { evaluatePolicy } from '../src/lib/agent/policy';
import { searchRunbooks } from '../src/lib/tools/searchRunbooks';
import { getAuditEvents, clearAuditTrail } from '../src/lib/agent/audit';

test('Degraded Retrieval Policy: searchRunbooks returns embeddingStatus and storageEngine', async () => {
  const res = await searchRunbooks({ query: 'PostgreSQL connection pool exhaustion' });
  assert.ok(res.embeddingStatus === 'ok' || res.embeddingStatus === 'degraded_lexical_only');
  assert.ok(res.storageEngineUsed === 'supabase' || res.storageEngineUsed === 'local_memory');
  assert.ok(Array.isArray(res.chunks));
  assert.ok(Array.isArray(res.citations));
});

test('Degraded Retrieval Policy: evaluateL1Eligibility matrix', () => {
  // Case 1: OK + Grounding score >= threshold (85)
  const case1 = evaluateL1Eligibility({
    articleOrId: 'RB-003', // RB-003 is L1 and autoResolvable
    confidenceScore: 92,
    minGroundingScore: 85,
    embeddingStatus: 'ok',
  });
  assert.equal(case1.eligible, true, 'L1 auto-resolution should be eligible when embeddingStatus is ok and score >= min');

  // Case 2: OK + Grounding score < threshold (85)
  const case2 = evaluateL1Eligibility({
    articleOrId: 'RB-003',
    confidenceScore: 78,
    minGroundingScore: 85,
    embeddingStatus: 'ok',
  });
  assert.equal(case2.eligible, false, 'Should be ineligible when score is below minimum grounding score');
  assert.match(case2.reason, /below minimum threshold/i);

  // Case 3: Degraded lexical only + High score (95)
  const case3 = evaluateL1Eligibility({
    articleOrId: 'RB-003',
    confidenceScore: 95,
    minGroundingScore: 85,
    embeddingStatus: 'degraded_lexical_only',
  });
  assert.equal(case3.eligible, false, 'Auto-resolution MUST be forbidden when embeddingStatus is degraded_lexical_only');
  assert.match(case3.reason, /Retrieval is degraded/i);

  // Case 4: Degraded lexical only + Low score (60)
  const case4 = evaluateL1Eligibility({
    articleOrId: 'RB-003',
    confidenceScore: 60,
    minGroundingScore: 85,
    embeddingStatus: 'degraded_lexical_only',
  });
  assert.equal(case4.eligible, false, 'Auto-resolution forbidden when degraded');

  // Case 5: Unverified / undefined embeddingStatus
  const case5 = evaluateL1Eligibility({
    articleOrId: 'RB-003',
    confidenceScore: 95,
    minGroundingScore: 85,
  });
  assert.equal(case5.eligible, false, 'Auto-resolution forbidden when embeddingStatus is unverified');
});

test('Degraded Retrieval Policy: Policy Engine blocks system_auto when retrieval is degraded', () => {
  // Degraded: system_auto blocked to pending_approval
  const degradedDecision = evaluatePolicy({
    toolName: 'resolveIncident',
    toolInputRecord: 'INC0010020',
    authorization: {
      actor: 'system_auto',
      intent: 'resolve',
      targetRecord: 'INC0010020',
    },
    isL1Eligible: true,
    runbookLevel: 'L1',
    embeddingStatus: 'degraded_lexical_only',
  });

  assert.equal(degradedDecision.decision, 'pending_approval');
  assert.match(degradedDecision.reason, /Retrieval is degraded/i);

  // Non-degraded (OK): system_auto allowed
  const okDecision = evaluatePolicy({
    toolName: 'resolveIncident',
    toolInputRecord: 'INC0010020',
    authorization: {
      actor: 'system_auto',
      intent: 'resolve',
      targetRecord: 'INC0010020',
    },
    isL1Eligible: true,
    runbookLevel: 'L1',
    embeddingStatus: 'ok',
  });

  assert.equal(okDecision.decision, 'allow');
});

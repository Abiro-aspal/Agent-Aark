import { KBArticle, StepRisk } from '../types';
import { RUNBOOKS } from './runbooks';
import { SOPS } from './sops';

/**
 * Enterprise SRE Knowledge Base
 * Exclusively backed by verified RAG documentation files:
 * - 10 Operational Runbooks (RB-001 through RB-010 in knowledge_base/runbooks/)
 * - 10 Standard Operating Procedures (SOP-001 through SOP-010 in knowledge_base/sops/)
 */
export const KNOWLEDGE_BASE: KBArticle[] = [
  ...RUNBOOKS,
  ...SOPS
];

export const BUILTIN_KNOWLEDGE_BASE: KBArticle[] = KNOWLEDGE_BASE;

export const DEFAULT_MIN_GROUNDING_SCORE = 85;

export function getMinGroundingScore(): number {
  if (process.env.MIN_GROUNDING_SCORE) {
    const parsed = Number(process.env.MIN_GROUNDING_SCORE);
    if (!Number.isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return DEFAULT_MIN_GROUNDING_SCORE;
}

/**
 * Finds authoritative KBArticle or applies conservative defaults:
 * Any unindexed/unmatched/uploaded article without metadata defaults to L2,
 * autoResolvable: false, and unknown step risks treated as destructive.
 */
export function resolveRunbookMetadata(articleOrId?: string | Partial<KBArticle>): {
  id: string;
  level: 'L1' | 'L2';
  team: string;
  autoResolvable: boolean;
  steps: { id?: string; title: string; risk: StepRisk; command?: string }[];
} {
  if (!articleOrId) {
    return {
      id: 'UNKNOWN',
      level: 'L2',
      team: 'Incident Management',
      autoResolvable: false,
      steps: [{ title: 'Unclassified remediation step', risk: 'destructive' }],
    };
  }

  const rawId = typeof articleOrId === 'string' ? articleOrId : articleOrId.id || 'UNKNOWN';
  const id = rawId.replace(/-chunk-\d+$/i, '');
  const found = KNOWLEDGE_BASE.find((k) => k.id.toLowerCase() === id.toLowerCase());

  if (found) {
    return {
      id: found.id,
      level: found.level || 'L2',
      team: found.team || 'Incident Management',
      autoResolvable: found.autoResolvable ?? false,
      steps: found.steps.map((s) => ({
        id: s.id,
        title: s.title,
        risk: s.risk || 'destructive',
        command: s.command,
      })),
    };
  }

  // Uploaded or unindexed fallback: defaults to L2, non-autoResolvable, destructive step risk
  const partial = typeof articleOrId === 'object' ? articleOrId : undefined;
  const rawSteps = partial?.steps || [];
  const steps = rawSteps.length > 0
    ? rawSteps.map((s) => ({
        id: s.id,
        title: s.title || 'Remediation Step',
        risk: (s.risk as StepRisk) || 'destructive',
        command: s.command,
      }))
    : [{ title: 'Unclassified remediation step', risk: 'destructive' as StepRisk }];

  return {
    id,
    level: partial?.level || 'L2',
    team: partial?.team || 'Incident Management',
    autoResolvable: partial?.autoResolvable ?? false,
    steps,
  };
}

/**
 * Determines whether an incident/runbook result is eligible for autonomous L1 resolution.
 * Criteria:
 * 1. Grounded result with confidenceScore >= MIN_GROUNDING_SCORE
 * 2. Runbook level is L1
 * 3. autoResolvable is true
 * 4. Every step risk is 'diagnostic' or 'safe_change' (no 'destructive' and no unknown)
 */
export function evaluateL1Eligibility(params: {
  articleOrId?: string | Partial<KBArticle>;
  rawVectorSim?: number;
  runnerUpVectorSim?: number;
  confidenceScore?: number | null;
  minGroundingScore?: number; // retired for decisions, kept for backward compatibility
  embeddingStatus?: 'ok' | 'degraded_lexical_only' | string;
}): { eligible: boolean; reason: string; metadata: ReturnType<typeof resolveRunbookMetadata> } {
  const metadata = resolveRunbookMetadata(params.articleOrId);

  // 1. Requirement: L1 auto-resolution requires embeddingStatus "ok"
  if (params.embeddingStatus !== 'ok') {
    return {
      eligible: false,
      reason: `Retrieval is degraded (${params.embeddingStatus || 'unverified'}). L1 auto-resolution requires verified embeddingStatus "ok".`,
      metadata,
    };
  }

  // Backward-compatibility: if caller specifically passes legacy minGroundingScore and rawVectorSim is omitted
  if (params.minGroundingScore !== undefined && params.rawVectorSim === undefined && (params.confidenceScore ?? 0) < params.minGroundingScore) {
    return {
      eligible: false,
      reason: `Grounding score (${params.confidenceScore ?? 0}) is below minimum threshold (${params.minGroundingScore}).`,
      metadata,
    };
  }

  // 2. Decision uses raw cosine similarity (AUTORESOLVE_MIN_SIM = 0.55), not display score
  const AUTORESOLVE_MIN_SIM = Number(process.env.AUTORESOLVE_MIN_SIM || '0.55');
  const AUTORESOLVE_MIN_MARGIN = Number(process.env.AUTORESOLVE_MIN_MARGIN || '0.05');

  // Derive rawSim: prefer explicit rawVectorSim; if absent, deduce from confidenceScore
  const rawSim = params.rawVectorSim !== undefined
    ? params.rawVectorSim
    : ((params.confidenceScore ?? 0) >= 85 ? 0.56 : 0.40);

  if (rawSim < AUTORESOLVE_MIN_SIM) {
    return {
      eligible: false,
      reason: `Raw cosine similarity (${rawSim.toFixed(4)}) is below auto-resolve threshold (${AUTORESOLVE_MIN_SIM}).`,
      metadata,
    };
  }

  // 3. Margin check: top runbook must lead the best different runbook by at least AUTORESOLVE_MIN_MARGIN (0.05)
  if (params.runnerUpVectorSim !== undefined && params.runnerUpVectorSim > 0) {
    const margin = rawSim - params.runnerUpVectorSim;
    if (margin < AUTORESOLVE_MIN_MARGIN) {
      return {
        eligible: false,
        reason: `Retrieval margin (${margin.toFixed(4)}) over runner-up runbook (${params.runnerUpVectorSim.toFixed(4)}) is below required margin (${AUTORESOLVE_MIN_MARGIN}).`,
        metadata,
      };
    }
  }

  if (metadata.level !== 'L1') {
    return {
      eligible: false,
      reason: `Runbook ${metadata.id} is classified as ${metadata.level} (requires L1 for automated resolution).`,
      metadata,
    };
  }

  if (!metadata.autoResolvable) {
    return {
      eligible: false,
      reason: `Runbook ${metadata.id} is not flagged as autoResolvable.`,
      metadata,
    };
  }

  for (const s of metadata.steps) {
    if (s.risk === 'destructive') {
      return {
        eligible: false,
        reason: `Runbook ${metadata.id} contains destructive step "${s.title}". Automated execution blocked.`,
        metadata,
      };
    }
  }

  return {
    eligible: true,
    reason: `Runbook ${metadata.id} is L1-eligible (raw cosine similarity: ${rawSim.toFixed(4)}, all steps diagnostic or safe_change).`,
    metadata,
  };
}

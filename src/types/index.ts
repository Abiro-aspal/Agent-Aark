export type SeverityLevel = 'P1 - CRITICAL' | 'P2 - HIGH' | 'P3 - MEDIUM' | 'P4 - LOW';

export type StepRisk = 'diagnostic' | 'safe_change' | 'destructive';

export interface RemediationStep {
  id: string;
  stepNumber: number;
  title: string;
  action: string;
  command?: string;
  expectedOutput?: string;
  warningNote?: string;
  risk?: StepRisk;
}

export interface KBArticle {
  id: string;
  title: string;
  category: 
    | 'Networking & Gateway' 
    | 'Database & Storage' 
    | 'Kubernetes & Containers' 
    | 'Auth & Security' 
    | 'Cloud & Infrastructure' 
    | 'Application Runtime';
  errorCodes: string[];
  keywords: string[];
  severity: SeverityLevel;
  summary: string;
  rootCause: string;
  symptoms: string[];
  steps: RemediationStep[];
  escalationPath: string;
  affectedServices: string[];
  estimatedResolutionMinutes: number;
  authoritativeDocUrl?: string;
  level?: 'L1' | 'L2';
  team?: string;
  autoResolvable?: boolean;
}

export interface TriageResult {
  matchedArticle: KBArticle;
  confidenceScore: number | null;
  matchedKeywords: string[];
  matchedErrorCode?: string;
  severity: SeverityLevel;
  severityReason: string;
  stepProgress: Record<string, boolean>;
  ticketDraft?: {
    ticketId: string;
    title: string;
    priority: string;
    system: string;
    service: string;
    assigneeTeam: string;
    markdownBody: string;
  };
  isEscalated?: boolean;
  isResolved?: boolean;
  isAiGenerated?: boolean;
  isGrounded?: boolean;
  modelUsed?: string;
  aiReasoning?: string;
  aiFollowUps?: { question: string; answer: string; timestamp: string }[];
  retrievedSources?: CitationSource[];
  retrievedChunks?: RetrievedChunk[];
  ragEngineUsed?: string;
  isOutOfKnowledgeBase?: boolean;
  isDegraded?: boolean;
  embeddingStatus?: 'ok' | 'degraded_lexical_only';
  productionCaution?: string;
  ragasMetrics?: RagasMetrics;
}

export interface RagasMetrics {
  ragasScore: number; // 0-100 composite harmonic mean
  faithfulness: number; // 0-100 (groundedness in context, absence of hallucination)
  answerRelevance: number; // 0-100 (directness in answering the incident root cause)
  contextPrecision: number; // 0-100 (signal-to-noise ratio in retrieved SOP chunks)
  contextRecall: number; // 0-100 (coverage of required diagnostic knowledge)
  commandSafetyScore: number; // 0-100 (command idempotency and non-destructive rating)
  critique: {
    faithfulnessExplanation: string;
    answerRelevanceExplanation: string;
    contextPrecisionExplanation: string;
    contextRecallExplanation: string;
    safetyExplanation: string;
  };
  evaluatedAt: string;
}

export interface RetrievedChunk {
  id: string;
  documentId: string;
  documentTitle: string;
  category: string;
  sectionTitle: string;
  content: string;
  commandSnippets?: string[];
  score: number;
  vectorScore?: number;
  lexicalScore?: number;
  matchedErrorCode?: string;
  rawSim?: number;
  rawVectorSim?: number;
  matchStatus?: 'match' | 'possible_match' | 'no_match';
}

export interface CitationSource {
  chunkId: string;
  documentId: string;
  title: string;
  section: string;
  confidenceScore: number;
  category: string;
  rawSim?: number;
  rawVectorSim?: number;
  matchStatus?: 'match' | 'possible_match' | 'no_match';
}

export interface IngestResult {
  documentId: string;
  title: string;
  chunkCount: number;
  storageEngine: 'supabase' | 'local_memory';
  elapsedMs: number;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'agent' | 'system';
  timestamp: string;
  content: string;
  rawSnippet?: string;
  triageResult?: TriageResult;
  processingTimeMs?: number;
  isAiGenerated?: boolean;
  modelUsed?: string;
  aiReasoning?: string;
  /** True when the agent rejected the input for lacking diagnostic content */
  isRejection?: boolean;
  /** True when the rejection was because the input was a greeting (friendlier styling) */
  isGreetingReply?: boolean;
  /** True when input was blocked by SRE Perimeter Guardrails */
  isGuardBlocked?: boolean;
  /** Guard model used for inspection */
  guardModel?: string;
  /** Clickable source citations for grounded RAG answer */
  retrievedSources?: CitationSource[];
  /** True when message is an incident resolution / closure confirmation */
  isResolution?: boolean;
  /** True while this message is actively streaming tokens from the AI */
  isStreaming?: boolean;
  /** High-level streaming stage description */
  streamingStatus?: string;
  /** Live streaming deep reasoning tokens from Nemotron-3 Ultra 550B */
  streamingReasoning?: string;
  /** Live streaming output content tokens */
  streamingContent?: string;
  /** Evaluated RAGAS assessment metrics */
  ragasMetrics?: RagasMetrics;
}

export interface SessionIncident {
  id: string;
  title: string;
  severity: SeverityLevel;
  timestamp: string;
  status: 'Investigating' | 'Remediating' | 'Resolved' | 'Escalated';
  articleId?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  isAdmin?: boolean;
  team?: string;
  clusterAccess?: string;
  avatarInitials?: string;
}

export type ServiceNowRecordType = 'incident' | 'ritm' | 'sctask';

export interface ServiceNowIncident {
  sys_id: string;
  number: string;
  short_description: string;
  description: string;
  state: string;
  stateLabel?: string;
  priority: string;
  urgency: string;
  impact: string;
  category: string;
  sys_created_on: string;
  sys_updated_on: string;
  work_notes?: string;
  close_notes?: string;
  close_code?: string;
  isTriagedByNivi?: boolean;
  isTriagedByAark?: boolean;
  triageResult?: TriageResult;
  servicenowUrl?: string;
  recordType?: ServiceNowRecordType;
  tableName?: string;
  parentItem?: string;
  request?: string;
  assigned_to?: string;
  assigned_to_name?: string;
  assignment_group?: string;
  assignment_group_name?: string;
  caller_id?: string;
  caller_id_name?: string;
}

export type ServiceNowRecord = ServiceNowIncident;

export interface ServiceNowSyncStatus {
  connected: boolean;
  instanceUrl: string;
  instanceName: string;
  lastSyncTimestamp?: string;
  totalCount: number;
  newCount: number;
  inProgressCount: number;
  resolvedCount: number;
  autoIngestActive: boolean;
  countsByType?: {
    incident: number;
    ritm: number;
    sctask: number;
  };
}

export interface ServiceNowDashboardInfo {
  sys_id: string;
  name: string;
  description: string;
  workspaceUrl: string;
  classicUrl: string;
  active: boolean;
  tabCount?: number;
}

export interface AssigneeWorkload {
  name: string;
  totalTickets: number;
  incidentCount: number;
  ritmCount: number;
  sctaskCount: number;
  inProgressCount: number;
  resolvedCount: number;
  tickets: Array<{
    number: string;
    type: ServiceNowRecordType;
    title: string;
    priority: string;
    stateLabel: string;
    url: string;
  }>;
}

export interface ServiceNowDashboardMetrics {
  dashboard: ServiceNowDashboardInfo;
  kpis: {
    totalRecords: number;
    incidentCount: number;
    ritmCount: number;
    sctaskCount: number;
    autoTriageCount: number;
    autoResolutionRate: number;
    avgMttrMinutes: number;
    baselineMttrHours: number;
    mttrReductionPercent: number;
    ragasCompositeScore: number;
  };
  byPriority: {
    p1Critical: number;
    p2High: number;
    p3Moderate: number;
    p4Low: number;
  };
  byState: {
    newOrPending: number;
    inProgress: number;
    resolvedOrClosed: number;
  };
  byAssignee: AssigneeWorkload[];
  ragasBreakdown: {
    faithfulness: number;
    answerRelevance: number;
    contextPrecision: number;
    hallucinationRate: number;
  };
  recentTriageFeed: Array<{
    number: string;
    type: ServiceNowRecordType;
    title: string;
    priority: string;
    stateLabel: string;
    time: string;
    ragasScore: number;
    actionTaken: string;
    url: string;
    assignedToName?: string;
  }>;
}



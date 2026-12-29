import { KBArticle } from '../types';

export const SOPS: KBArticle[] = [
  {
    id: 'SOP-001',
    title: 'Alert Triage and Severity Classification',
    category: 'Application Runtime',
    level: 'L1',
    team: 'Incident Management',
    autoResolvable: false,
    errorCodes: ['SOP-001', 'SEV1', 'SEV2', 'SEV3', 'SEV4', 'AlertTriage'],
    keywords: ['alert triage', 'severity classification', 'sev1 sev2', 'incident classification', 'triage procedure'],
    severity: 'P2 - HIGH',
    summary: 'Standard operating procedure for classifying raw alerts, determining impact scope, and mapping to corresponding runbooks.',
    rootCause: 'Ambiguous or unclassified alert requires systematic triage against corporate severity matrix.',
    symptoms: ['Incoming unclassified telemetry', 'Multiple competing alerts during major incident'],
    estimatedResolutionMinutes: 5,
    affectedServices: ['All Production Services'],
    escalationPath: 'Escalate to Primary On-Call SRE',
    authoritativeDocUrl: 'https://docs.enterprise-it.internal/sops/SOP-001-triage',
    steps: [
      {
        id: 'sop-001-step-1',
        stepNumber: 1,
        title: 'Assess Customer Impact & Scope',
        action: 'Determine whether alert impacts active user transactions, data integrity, or core revenue paths.',
        command: 'curl -s https://api.production.internal/healthz/metrics | jq .active_transactions_drop',
        expectedOutput: 'Drop percentage < 1% for SEV2/3, > 5% indicates SEV1.',
        risk: 'diagnostic'
      },
      {
        id: 'sop-001-step-2',
        stepNumber: 2,
        title: 'Assign Formal Incident Severity',
        action: 'Designate SEV1 (Critical Outage), SEV2 (Degraded SLO), SEV3 (Minor), or SEV4 (Informational).',
        expectedOutput: 'Severity level assigned and logged.',
        risk: 'diagnostic'
      },
      {
        id: 'sop-001-step-3',
        stepNumber: 3,
        title: 'Route to Authoritative Service Runbook',
        action: 'Consult 00-alert-to-runbook mapping table to invoke matching runbook (RB-001 to RB-010).',
        risk: 'diagnostic'
      }
    ]
  },
  {
    id: 'SOP-002',
    title: 'Incident Declaration and Role Assignment',
    category: 'Application Runtime',
    level: 'L2',
    team: 'Incident Management',
    autoResolvable: false,
    errorCodes: ['SOP-002', 'IncidentDeclaration', 'IncidentCommander'],
    keywords: ['incident declaration', 'role assignment', 'incident commander', 'scribe', 'ops lead'],
    severity: 'P1 - CRITICAL',
    summary: 'Protocol for formally declaring a SEV1/SEV2 incident and staffing key Incident Commander, Operations Lead, and Communications roles.',
    rootCause: 'Major production incident requires coordinated multi-engineer command structure.',
    symptoms: ['Declared SEV1 or SEV2 incident requiring formal war room'],
    estimatedResolutionMinutes: 10,
    affectedServices: ['Enterprise Production Services'],
    escalationPath: 'Page Incident Commander on-call rotation',
    authoritativeDocUrl: 'https://docs.enterprise-it.internal/sops/SOP-002-incident',
    steps: [
      {
        id: 'sop-002-step-1',
        stepNumber: 1,
        title: 'Spin Up Incident War Room & Slack Channel',
        action: 'Declare incident via Slack bot command: `/incident declare [SEV1] Production Outage`.',
        command: '/incident declare SEV1 "Outage affecting Core Services"',
        expectedOutput: '#incident-YYYYMMDD war room channel created with Zoom audio bridge.',
        risk: 'safe_change'
      },
      {
        id: 'sop-002-step-2',
        stepNumber: 2,
        title: 'Assign Primary Command Roles',
        action: 'Assign Incident Commander (IC), Operations Lead (OL), and Communications Lead (CL).',
        risk: 'diagnostic'
      },
      {
        id: 'sop-002-step-3',
        stepNumber: 3,
        title: 'Establish 15-Minute Sync Cadence',
        action: 'Set timer for 15-minute voice sync checkpoints to review progress against mitigation hypothesis.',
        risk: 'diagnostic'
      }
    ]
  },
  {
    id: 'SOP-003',
    title: 'Escalation and On-Call Paging',
    category: 'Application Runtime',
    level: 'L2',
    team: 'Incident Management',
    autoResolvable: false,
    errorCodes: ['SOP-003', 'OnCallPaging', 'EscalationPolicy'],
    keywords: ['on-call paging', 'pagerduty', 'escalation path', 'page tier 2', 'ops pager'],
    severity: 'P2 - HIGH',
    summary: 'Rules and thresholds for dispatching high-urgency pages to secondary tiers, database administrators, and cloud leads.',
    rootCause: 'Primary responder unable to isolate root cause within SLA window (15 mins for SEV1, 30 mins for SEV2).',
    symptoms: ['SLA escalation window exceeded', 'Specialized domain expertise required (DBA, Network, Cloud)'],
    estimatedResolutionMinutes: 8,
    affectedServices: ['PagerDuty', 'OpsGenie', 'On-Call Fleets'],
    escalationPath: 'Escalate to Tier 2 Engineering Manager',
    authoritativeDocUrl: 'https://docs.enterprise-it.internal/sops/SOP-003-paging',
    steps: [
      {
        id: 'sop-003-step-1',
        stepNumber: 1,
        title: 'Check Primary SLA Escalation Timer',
        action: 'Verify if incident has remained un-mitigated past 15 minutes of investigation.',
        expectedOutput: 'If >15m elapsed without clear root cause, initiate Tier 2 paging.',
        risk: 'diagnostic'
      },
      {
        id: 'sop-003-step-2',
        stepNumber: 2,
        title: 'Trigger Domain Specialist Page',
        action: 'Page specific on-call team via PagerDuty CLI or web portal.',
        command: 'pd page --service="Database Platform" --message="Escalation: SEV1 Lock Contention in PROD"',
        expectedOutput: 'Page dispatched; ACK expected within 5 minutes.',
        risk: 'safe_change'
      }
    ]
  },
  {
    id: 'SOP-004',
    title: 'Incident Communication and Status Updates',
    category: 'Application Runtime',
    level: 'L2',
    team: 'Incident Management',
    autoResolvable: false,
    errorCodes: ['SOP-004', 'StatusUpdate', 'CustomerNotice'],
    keywords: ['incident communication', 'status page update', 'external communication', 'customer notice'],
    severity: 'P2 - HIGH',
    summary: 'Guidelines for broadcasting timely, accurate status updates to internal executives and external customer status pages.',
    rootCause: 'Customer-impacting incident necessitates transparent, regular status communication.',
    symptoms: ['Public service degradation', 'Executive inquiries during active outage'],
    estimatedResolutionMinutes: 10,
    affectedServices: ['Status Page', 'Executive Notification Hub'],
    escalationPath: 'Escalate to Communications Lead',
    authoritativeDocUrl: 'https://docs.enterprise-it.internal/sops/SOP-004-communication',
    steps: [
      {
        id: 'sop-004-step-1',
        stepNumber: 1,
        title: 'Draft Initial Customer Acknowledgment',
        action: 'Publish standard "Investigating Issues with API Gateway" notice on status.company.com within 15 mins.',
        command: 'curl -X POST https://status.enterprise.internal/api/incident -d \'{"status":"investigating"}\'',
        expectedOutput: 'Status page updated.',
        risk: 'safe_change'
      },
      {
        id: 'sop-004-step-2',
        stepNumber: 2,
        title: 'Send Internal Executive Flash Note',
        action: 'Post structured update to #exec-incident-alerts summarizing impacted systems, current hypothesis, and next check-in time.',
        risk: 'diagnostic'
      }
    ]
  },
  {
    id: 'SOP-005',
    title: 'Rollback and Change Freeze',
    category: 'Application Runtime',
    level: 'L2',
    team: 'Incident Management',
    autoResolvable: false,
    errorCodes: ['SOP-005', 'ChangeFreeze', 'DeploymentHalt'],
    keywords: ['rollback protocol', 'change freeze', 'halt deployments', 'code freeze', 'emergency rollback'],
    severity: 'P1 - CRITICAL',
    summary: 'Procedures for enacting an immediate enterprise-wide change freeze and triggering binary or schema rollbacks.',
    rootCause: 'Production instability correlated with recent releases requires halting active deployments to eliminate variables.',
    symptoms: ['Incident following recent release', 'Multiple unrelated errors following deploy'],
    estimatedResolutionMinutes: 10,
    affectedServices: ['GitHub Actions', 'ArgoCD', 'CI/CD Pipelines'],
    escalationPath: 'Page Release Engineering Lead',
    authoritativeDocUrl: 'https://docs.enterprise-it.internal/sops/SOP-005-rollback',
    steps: [
      {
        id: 'sop-005-step-1',
        stepNumber: 1,
        title: 'Enact Production Change Freeze',
        action: 'Disable automated CI/CD deployment pipelines in ArgoCD / GitHub Actions.',
        command: 'argocd app set --all --sync-policy manual',
        expectedOutput: 'All applications set to manual sync; automated deployments suspended.',
        risk: 'destructive'
      },
      {
        id: 'sop-005-step-2',
        stepNumber: 2,
        title: 'Execute Service Rollback to Known Good Version',
        action: 'Roll back offending deployment to prior stable release tag.',
        command: 'kubectl rollout undo deployment/<service> -n production',
        expectedOutput: 'deployment rolled back successfully.',
        risk: 'safe_change'
      }
    ]
  },
  {
    id: 'SOP-006',
    title: 'Diagnostic Evidence Collection',
    category: 'Application Runtime',
    level: 'L1',
    team: 'Software',
    autoResolvable: false,
    errorCodes: ['SOP-006', 'EvidenceCollection', 'ForensicBundle'],
    keywords: ['diagnostic evidence', 'evidence collection', 'heap dump', 'pcap capture', 'forensic logs'],
    severity: 'P2 - HIGH',
    summary: 'Preservation of ephemeral telemetry, heap snapshots, core dumps, and network traces prior to container recycling.',
    rootCause: 'Remediation (e.g. pod restart or node drain) will destroy critical debugging context if evidence is not captured first.',
    symptoms: ['Imminent pod restart or node termination where memory leak or deadlock occurred'],
    estimatedResolutionMinutes: 8,
    affectedServices: ['K8s Workloads', 'Diagnostic Bastion'],
    escalationPath: 'Escalate to SRE Lead',
    authoritativeDocUrl: 'https://docs.enterprise-it.internal/sops/SOP-006-evidence',
    steps: [
      {
        id: 'sop-006-step-1',
        stepNumber: 1,
        title: 'Capture Container Logs & Thread Dump',
        action: 'Dump full un-truncated logs and Java/Node stack snapshot before killing pod.',
        command: 'kubectl logs <pod-name> -n production --tail=5000 > /tmp/crash_evidence.log && jcmd 1 Thread.print > /tmp/thread_dump.txt',
        expectedOutput: 'Files saved to /tmp/.',
        risk: 'diagnostic'
      },
      {
        id: 'sop-006-step-2',
        stepNumber: 2,
        title: 'Capture Prometheus & Cluster Event Snapshot',
        action: 'Export cluster events from the last 30 minutes surrounding incident start time.',
        command: 'kubectl get events -n production --sort-by=\'.lastTimestamp\' > /tmp/cluster_events.txt',
        expectedOutput: 'Event timeline exported.',
        risk: 'diagnostic'
      }
    ]
  },
  {
    id: 'SOP-007',
    title: 'Blameless Postmortem and Follow-up',
    category: 'Application Runtime',
    level: 'L2',
    team: 'Incident Management',
    autoResolvable: false,
    errorCodes: ['SOP-007', 'Postmortem', 'RootCauseAnalysis'],
    keywords: ['blameless postmortem', 'incident review', 'five whys', 'action items', 'postmortem template'],
    severity: 'P3 - MEDIUM',
    summary: 'Standard for conducting blameless retrospectives, establishing Five Whys root cause, and tracking prevention action items.',
    rootCause: 'Post-incident analysis required to prevent recurrence and improve architectural resilience.',
    symptoms: ['Resolved SEV1 or SEV2 incident requiring formal documentation within 48 hours'],
    estimatedResolutionMinutes: 60,
    affectedServices: ['Jira', 'Confluence Knowledge Base'],
    escalationPath: 'Escalate to Engineering VP / Reliability Director',
    authoritativeDocUrl: 'https://docs.enterprise-it.internal/sops/SOP-007-postmortem',
    steps: [
      {
        id: 'sop-007-step-1',
        stepNumber: 1,
        title: 'Create Postmortem Document from Template',
        action: 'Create Confluence incident page with exact timeline, customer impact metrics, and detection delay.',
        expectedOutput: 'Draft postmortem ready for stakeholder review.',
        risk: 'diagnostic'
      },
      {
        id: 'sop-007-step-2',
        stepNumber: 2,
        title: 'Convene Cross-Team Retrospective',
        action: 'Host blameless review meeting within 48h to walk through timeline and identify systemic failure points.',
        risk: 'diagnostic'
      },
      {
        id: 'sop-007-step-3',
        stepNumber: 3,
        title: 'File Tracked Action Items in Jira',
        action: 'File preventative tickets with designated engineering owners and 30-day completion SLAs.',
        risk: 'safe_change'
      }
    ]
  },
  {
    id: 'SOP-008',
    title: 'Shift Handoff',
    category: 'Application Runtime',
    level: 'L1',
    team: 'Service Desk',
    autoResolvable: false,
    errorCodes: ['SOP-008', 'ShiftHandoff', 'OnCallRotation'],
    keywords: ['shift handoff', 'on-call rotation', 'shift handover', 'active alerts review'],
    severity: 'P3 - MEDIUM',
    summary: 'Checklist for transferring on-call responsibilities between outgoing and incoming SRE rotations.',
    rootCause: 'Shift turnover introduces communication gaps if active incidents or ongoing maintenance are not transferred cleanly.',
    symptoms: ['End of weekly on-call shift or global follow-the-sun rotation transfer'],
    estimatedResolutionMinutes: 15,
    affectedServices: ['On-Call Rotation', 'Slack #sre-handoff'],
    escalationPath: 'Escalate to On-Call Program Manager',
    authoritativeDocUrl: 'https://docs.enterprise-it.internal/sops/SOP-008-handoff',
    steps: [
      {
        id: 'sop-008-step-1',
        stepNumber: 1,
        title: 'Review Active Alerts & Silences',
        action: 'Check Alertmanager for un-acknowledged warnings and active silences.',
        command: 'amtool alert query --silenced=false',
        expectedOutput: 'Review of current active firing alerts.',
        risk: 'diagnostic'
      },
      {
        id: 'sop-008-step-2',
        stepNumber: 2,
        title: 'Post Handoff Summary to Slack',
        action: 'Publish shift recap covering resolved tickets, ongoing investigations, and planned maintenance.',
        risk: 'diagnostic'
      }
    ]
  },
  {
    id: 'SOP-009',
    title: 'Safe Remediation and Approval Tiers',
    category: 'Application Runtime',
    level: 'L1',
    team: 'ITSM Engineering',
    autoResolvable: false,
    errorCodes: ['SOP-009', 'ApprovalTiers', 'SafetyGuardrails'],
    keywords: ['approval tiers', 'safe remediation', 'tier 1 tier 2 tier 3', 'autonomous actions', 'sre permissions'],
    severity: 'P3 - MEDIUM',
    summary: 'Defines permission boundaries for automated and human remediation: Tier 1 (Safe read/restart), Tier 2 (Scale/drain with notice), Tier 3 (Destructive/data actions requiring explicit executive approval).',
    rootCause: 'Operational safeguards required to prevent accidental data corruption or cluster-wide destruction during triage.',
    symptoms: ['Agent or operator proposing high-impact operational commands'],
    estimatedResolutionMinutes: 5,
    affectedServices: ['Cluster RBAC', 'Agent Execution Policy'],
    escalationPath: 'Escalate to Security & SRE Leadership',
    authoritativeDocUrl: 'https://docs.enterprise-it.internal/sops/SOP-009-safety',
    steps: [
      {
        id: 'sop-009-step-1',
        stepNumber: 1,
        title: 'Verify Command Safety Tier',
        action: 'Classify proposed command: Tier 1 (Autonomous execute: logs, describe, pod restart), Tier 2 (Requires operator confirmation: node drain, HPA scale, DB session kill), Tier 3 (Requires dual approval: DB failover, data deletion).',
        expectedOutput: 'Command verified against Tier 1/2/3 policy matrix.',
        risk: 'diagnostic'
      },
      {
        id: 'sop-009-step-2',
        stepNumber: 2,
        title: 'Obtain Required Approval Sign-Off',
        action: 'If Tier 2 or 3, log justification and confirm approval in ticket before execution.',
        risk: 'diagnostic'
      }
    ]
  },
  {
    id: 'SOP-010',
    title: 'Alert Tuning and Noise Reduction',
    category: 'Application Runtime',
    level: 'L2',
    team: 'ITSM Engineering',
    autoResolvable: false,
    errorCodes: ['SOP-010', 'AlertTuning', 'NoiseReduction'],
    keywords: ['alert tuning', 'noise reduction', 'alert fatigue', 'flapping alert', 'promql threshold'],
    severity: 'P3 - MEDIUM',
    summary: 'Process for reviewing flapping or noisy alerts, adjusting thresholds in Prometheus/Datadog, and retiring obsolete monitors.',
    rootCause: 'Alert fatigue caused by excessive false positives or flapping metric thresholds.',
    symptoms: ['Alert firing more than 5 times daily without actionable intervention needed'],
    estimatedResolutionMinutes: 30,
    affectedServices: ['Prometheus Rules', 'Alertmanager'],
    escalationPath: 'Escalate to SRE Monitoring Team',
    authoritativeDocUrl: 'https://docs.enterprise-it.internal/sops/SOP-010-alerts',
    steps: [
      {
        id: 'sop-010-step-1',
        stepNumber: 1,
        title: 'Identify Flapping Alerts in Grafana',
        action: 'Query firing alert history over the last 14 days to identify alerts with high state oscillation.',
        command: 'curl -s "http://prometheus:9090/api/v1/query?query=changes(ALERTS{alertstate=\'firing\'}[1d]) > 10"',
        expectedOutput: 'List of alerts changing state > 10 times in 24 hours.',
        risk: 'diagnostic'
      },
      {
        id: 'sop-010-step-2',
        stepNumber: 2,
        title: 'Tune PromQL Duration Window or Threshold',
        action: 'Update `for: 5m` duration window or adjust percentile threshold to filter transient network blips.',
        risk: 'safe_change'
      }
    ]
  }
];

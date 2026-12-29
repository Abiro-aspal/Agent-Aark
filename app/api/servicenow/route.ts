import { NextRequest, NextResponse } from 'next/server';
import {
  fetchServiceNowRecords,
  createServiceNowRecord,
  updateServiceNowRecord,
  triageAndResolveServiceNowRecord,
  autoIngestAndTriageNewRecords,
  getServiceNowSyncStatus,
  getOrCreateServiceNowDashboard,
  getServiceNowDashboardMetrics,
} from '../../../lib/servicenow';
<<<<<<< HEAD
import { createIncidentLifecycle } from '../../../lib/servicenow/lifecycle';
import { ServiceNowIncident, ServiceNowRecordType } from '../../../types';
import { requireAdmin, requireAuth } from '../../../lib/auth';
import { z } from 'zod';
import { parseJsonBody, rateLimitUser } from '@/lib/apiSecurity';
import { consumeRemediationApproval, createRemediationApproval } from '@/lib/agent/remediationApprovals';

const serviceNowActionSchema = z.enum([
  'create_dashboard', 'ingest_auto', 'triage_single', 'multi_agent_remediate',
  'remediate_cpu', 'create_demo', 'sync_ticket', 'create', 'resolve',
  'reject_incident', 'reject_alert',
]);
const ADMIN_ACTIONS = new Set([
  'create_dashboard',
  'ingest_auto',
  'triage_single',
  'multi_agent_remediate',
  'remediate_cpu',
  'resolve',
  'reject_incident',
  'reject_alert',
]);
const serviceNowBodySchema = z.object({
  action: serviceNowActionSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  recordType: z.enum(['all', 'incident', 'ritm', 'sctask']).optional(),
  targetState: z.enum(['2', '3', '6']).optional(),
  recordNumber: z.string().max(100).optional(),
  incidentNumber: z.string().max(100).optional(),
  incident: z.record(z.string(), z.unknown()).optional(),
  record: z.record(z.string(), z.unknown()).optional(),
  approvalId: z.string().max(100).optional(),
  sampleIndex: z.number().int().min(0).max(100).optional(),
  ticketDraft: z.record(z.string(), z.unknown()).optional(),
  short_description: z.string().max(10_000).optional(),
  title: z.string().max(1_000).optional(),
  description: z.string().max(20_000).optional(),
  symptoms: z.string().max(20_000).optional(),
  priority: z.union([z.string().max(50), z.number()]).optional(),
  category: z.string().max(100).optional(),
  work_notes: z.string().max(20_000).optional(),
  sysId: z.string().max(100).optional(),
  sys_id: z.string().max(100).optional(),
  resolutionNotes: z.string().max(20_000).optional(),
  closeNotes: z.string().max(20_000).optional(),
  reason: z.string().max(10_000).optional(),
  rejectionReason: z.string().max(10_000).optional(),
});

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if ('response' in auth) return auth.response;
  const { searchParams } = new URL(req.url);
  const action = searchParams.get('action') || 'list';
  const state = searchParams.get('state') || undefined;
  const typeParam = searchParams.get('type') || 'all';
  const type = typeParam as ServiceNowRecordType | 'all';
  const limitStr = searchParams.get('limit');
  const limit = limitStr ? parseInt(limitStr, 10) : 30;
  if (!['list', 'status', 'dashboard', 'dashboard_metrics'].includes(action) ||
      (type !== 'all' && !['incident', 'ritm', 'sctask'].includes(type)) ||
      !Number.isInteger(limit) || limit < 1 || limit > 100 ||
      (state !== undefined && state.length > 50)) {
    return NextResponse.json({ success: false, error: 'Invalid ServiceNow query parameters' }, { status: 400 });
  }
=======
import { ServiceNowIncident, ServiceNowRecordType } from '../../../types';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const action = searchParams.get('action') || 'list';
  const state = searchParams.get('state') || undefined;
  const typeParam = searchParams.get('type') as ServiceNowRecordType | 'all' | null;
  const type = typeParam || 'all';
  const limitStr = searchParams.get('limit');
  const limit = limitStr ? parseInt(limitStr, 10) : 30;
>>>>>>> origin/main

  try {
    if (action === 'status') {
      const status = await getServiceNowSyncStatus();
      return NextResponse.json(status);
    }

    if (action === 'dashboard' || action === 'dashboard_metrics') {
      const metrics = await getServiceNowDashboardMetrics();
      return NextResponse.json({
        success: true,
        ...metrics,
      });
    }

    // Default: list records across INC, RITM, and SCTASK
    const records = await fetchServiceNowRecords({ limit, state, type });
    return NextResponse.json({
      success: true,
      count: records.length,
      incidents: records, // keep incidents key for backwards compatibility
      records,
    });
  } catch (error: any) {
    console.error('[API /api/servicenow GET Error]:', error);
    return NextResponse.json(
<<<<<<< HEAD
      { success: false, error: 'Failed to communicate with ServiceNow' },
=======
      { success: false, error: error.message || 'Failed to communicate with ServiceNow' },
>>>>>>> origin/main
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
<<<<<<< HEAD
  const auth = requireAuth(req);
  if ('response' in auth) return auth.response;
  try {
    const parsed = await parseJsonBody(req, serviceNowBodySchema, 512 * 1024);
    if ('response' in parsed) return parsed.response;
    const body: any = parsed.data;
    const action = body.action || 'ingest_auto';
    if (ADMIN_ACTIONS.has(action)) {
      const admin = requireAdmin(req);
      if ('response' in admin) return admin.response;
    }
=======
  try {
    const body = await req.json();
    const action = body.action || 'ingest_auto';
>>>>>>> origin/main

    // 0. Ensure / create ServiceNow Platform Analytics Dashboard
    if (action === 'create_dashboard') {
      const dashboard = await getOrCreateServiceNowDashboard();
      return NextResponse.json({
        success: true,
        action: 'create_dashboard',
        dashboard,
      });
    }

    // 1. Auto-ingest newly created records (INC, RITM, SCTASK), run RAG triage, and update ServiceNow
    if (action === 'ingest_auto') {
      const limit = body.limit || 6;
      const recordType = (body.recordType || 'all') as ServiceNowRecordType | 'all';
      const result = await autoIngestAndTriageNewRecords(limit, undefined, recordType);
      return NextResponse.json({
        success: true,
        action: 'ingest_auto',
        ...result,
      });
    }

    // 2. Triage a single specific record (INC, RITM, or SCTASK) from ServiceNow
    if (action === 'triage_single') {
      const record: ServiceNowIncident = body.incident || body.record;
      if (!record || !record.sys_id) {
        return NextResponse.json(
          { success: false, error: 'Missing incident/record payload or sys_id' },
          { status: 400 }
        );
      }
<<<<<<< HEAD
      const targetState = body.targetState || '2';
=======
      const targetState = body.targetState || (record.recordType === 'incident' ? '6' : '3');
>>>>>>> origin/main
      const result = await triageAndResolveServiceNowRecord(record, targetState);
      return NextResponse.json({
        success: true,
        action: 'triage_single',
        ...result,
      });
    }

<<<<<<< HEAD
    // 2.5 Multi-Agent Autonomous Remediation Loop
    if (action === 'multi_agent_remediate' || action === 'remediate_cpu') {
      const limited = await rateLimitUser(auth.user.id, 'servicenow-remediation', 5, 15 * 60 * 1000);
      if (limited) return limited;

      const recordNumber = body.recordNumber || body.incidentNumber;
      if (!recordNumber) {
        return NextResponse.json({ success: false, error: 'Missing recordNumber' }, { status: 400 });
      }

      const admin = requireAdmin(req);
      if ('response' in admin) return admin.response;

      let approval = null;
      if (body.approvalId) {
        approval = await consumeRemediationApproval(body.approvalId, recordNumber);
        if (!approval) {
          return NextResponse.json({ success: false, error: 'Approval is invalid, expired, or already used' }, { status: 409 });
        }
      }

      const { runMultiAgentRemediation } = await import('../../../lib/agent/multiAgentOrchestrator');
      const result = await runMultiAgentRemediation({
        recordNumber,
        ...(approval ? { approval: { pid: approval.pid, instanceId: approval.instanceId } } : {}),
        authorizedBy: `admin:${admin.user.email}`,
      });

      if (result.requiresApproval && result.approvalData) {
        const pending = await createRemediationApproval({
          recordNumber,
          pid: result.approvalData.pid,
          instanceId: result.approvalData.instanceId,
        });
        return NextResponse.json({ ...result, approvalId: pending.id });
      }
      return NextResponse.json(result);
    }

=======
>>>>>>> origin/main
    // 3. Create a demo/sample record in ServiceNow (Incident, RITM, or SCTASK)
    if (action === 'create_demo') {
      const requestedType: ServiceNowRecordType = body.recordType || 'incident';

      const demoPool: Record<ServiceNowRecordType, any[]> = {
        incident: [
          {
            short_description: 'PostgreSQL connection exhaustion on production-db-primary: FATAL: remaining connection slots are reserved',
            description: 'org.postgresql.util.PSQLException: FATAL: remaining connection slots are reserved for non-replication superuser connections.\nHikariPool-1 - Connection is not available, request timed out after 30000ms.\nActive connections: 100/100. Latency spiking to 12.4s across checkout-service.',
            category: 'Database & Storage',
            urgency: '1',
            impact: '1',
            priority: '1',
          },
          {
            short_description: 'Kubernetes CrashLoopBackOff: Container web-backend in pod web-backend-7f8d6 terminated with exit code 137',
            description: 'Kubelet alert: OOMKilled - Container web-backend exceeded memory limit of 512Mi. Last state: Terminated with exit code 137. Restart count: 6 within 10 minutes.',
            category: 'Kubernetes & Containers',
            urgency: '1',
            impact: '2',
            priority: '2',
          },
          {
            short_description: 'NGINX Ingress 504 Gateway Time-out on /api/v2/payments: upstream timed out (110: Connection timed out)',
            description: '2026/10/15 15:40:12 [error] 142#142: *8912 upstream timed out (110: Connection timed out) while reading response header from upstream, client: 10.244.2.1, server: api.acme.corp, request: POST /api/v2/payments HTTP/1.1.',
            category: 'Networking & Gateway',
            urgency: '1',
            impact: '1',
            priority: '1',
          },
        ],
        ritm: [
          {
            short_description: 'Service Catalog Request: Provision PostgreSQL Read Replica for Analytics Service',
            description: 'Requester requests high-throughput read replica on AWS RDS Aurora PostgreSQL 15.4 to relieve primary node read latency. Target VPC: vpc-prod-east-1. Subnets: db-private-a, db-private-b.',
            category: 'Service Catalog',
            urgency: '2',
            impact: '2',
            priority: '2',
          },
          {
            short_description: 'Service Catalog Request: IAM Role & OIDC Trust Configuration for EKS Cluster',
            description: 'Service Account order-processing-sa requires IAM permissions for S3 bucket telemetry-archive-prod and SQS queue order-events.fifo.',
            category: 'Auth & Security',
            urgency: '2',
            impact: '3',
            priority: '3',
          },
          {
            short_description: 'Service Catalog Request: Kubernetes Ingress TLS Certificate Renewal',
            description: 'Urgent renewal requested for wildcard *.acme-cloud.internal TLS cert expiring in 72 hours. Validate Let\'s Encrypt DNS-01 ACME challenge.',
            category: 'Service Catalog',
            urgency: '1',
            impact: '2',
            priority: '2',
          },
        ],
        sctask: [
          {
            short_description: 'Catalog Task: Rotate SSL/TLS Wildcard Certificate on Ingress ALB',
            description: 'Fulfillment task for RITM: update AWS Certificate Manager (ACM) ARN on alb.ingress.k8s.internal listener 443 and verify handshake validation.',
            category: 'Application Runtime',
            urgency: '2',
            impact: '2',
            priority: '2',
          },
          {
            short_description: 'Catalog Task: Expand Redis Cluster Node Cache Memory Limit from 4GB to 8GB',
            description: 'Fulfillment task: adjust redis maxmemory parameter to 8192mb and restart node redis-node-3 with volatile-lru eviction policy.',
            category: 'Database & Storage',
            urgency: '2',
            impact: '2',
            priority: '2',
          },
          {
            short_description: 'Catalog Task: Patch and Flush SQS Dead Letter Queue (DLQ) for Payment Gateway',
            description: 'Execute redrive policy for payment-processing-dlq: replay 48 unhandled webhook payloads back to primary queue after downstream API patch.',
            category: 'Cloud & Infrastructure',
            urgency: '2',
            impact: '3',
            priority: '3',
          },
        ],
      };

      const options = demoPool[requestedType] || demoPool.incident;
      const chosen = body.sampleIndex !== undefined 
        ? options[body.sampleIndex % options.length] 
        : options[Math.floor(Math.random() * options.length)];

<<<<<<< HEAD
      if (requestedType === 'incident') {
        const lifecycleResult = await createIncidentLifecycle({
          title: chosen.short_description,
          severity: chosen.priority === '1' ? 'P1 - CRITICAL' : chosen.priority === '2' ? 'P2 - HIGH' : 'P3 - MEDIUM',
          component: chosen.category,
          category: chosen.category,
          symptoms: chosen.description,
        });

        return NextResponse.json({
          success: true,
          action: 'create_demo',
          incident: lifecycleResult.incident,
          record: lifecycleResult.incident,
          message: `Successfully created test INCIDENT record ${lifecycleResult.incident.number} in ServiceNow! You can now ingest and triage it with RAG.`,
        });
      }

=======
>>>>>>> origin/main
      const created = await createServiceNowRecord({
        ...chosen,
        type: requestedType,
      });

      return NextResponse.json({
        success: true,
        action: 'create_demo',
        incident: created,
        record: created,
        message: `Successfully created test ${requestedType.toUpperCase()} record ${created.number} in ServiceNow! You can now ingest and triage it with RAG.`,
      });
    }

    // 4. Sync a local ticket draft to ServiceNow (can specify recordType: incident | ritm | sctask)
    if (action === 'sync_ticket') {
      const draft = body.ticketDraft;
      if (!draft) {
        return NextResponse.json({ success: false, error: 'Missing ticketDraft' }, { status: 400 });
      }

      const syncType: ServiceNowRecordType = body.recordType || 'incident';

<<<<<<< HEAD
      if (syncType === 'incident') {
        // Build description strictly from structured fields, ignoring draft.markdownBody and raw chat text
        const lifecycleResult = await createIncidentLifecycle({
          title: draft.title || 'Incident reported via SRE Copilot',
          severity: draft.priority,
          component: draft.system || draft.service || 'Core Infrastructure',
          category: draft.service || 'Infrastructure',
          rootCause: (draft as any).rootCause,
          symptoms: (draft as any).symptoms || (draft as any).title,
          steps: (draft as any).steps,
        });

        return NextResponse.json({
          success: true,
          action: 'sync_ticket',
          incident: lifecycleResult.incident,
          record: lifecycleResult.incident,
        });
      }

      const created = await createServiceNowRecord({
        type: syncType,
        short_description: draft.title || `${syncType.toUpperCase()} reported via Agent AARK SRE Copilot`,
        description: draft.title || '',
        category: draft.service || 'Infrastructure',
        urgency: draft.priority?.includes('P1') ? '1' : draft.priority?.includes('P2') ? '2' : '3',
        impact: draft.priority?.includes('P1') ? '1' : '2',
        state: '1',
      });

=======
      const created = await createServiceNowRecord({
        type: syncType,
        short_description: draft.title || `${syncType.toUpperCase()} reported via Agent Nivi SRE Copilot`,
        description: draft.markdownBody || draft.title || '',
        category: draft.service || 'Infrastructure',
        urgency: draft.priority?.includes('P1') ? '1' : draft.priority?.includes('P2') ? '2' : '3',
        impact: draft.priority?.includes('P1') ? '1' : '2',
        state: '2', // In Progress / Work in Progress
      });

      // Update with work notes
      if (draft.markdownBody) {
        await updateServiceNowRecord(created.sys_id, {
          work_notes: `[Agent Nivi SRE Copilot Sync]\n${draft.markdownBody}`,
        }, created.tableName || 'incident');
      }

>>>>>>> origin/main
      return NextResponse.json({
        success: true,
        action: 'sync_ticket',
        incident: created,
        record: created,
      });
    }

<<<<<<< HEAD
    // 5. Create a ticket in ServiceNow directly (with consolidated conversation or custom fields)
    if (action === 'create') {
      const title = body.short_description || body.title || 'Operational Incident reported via Agent AARK';
      const desc = body.description || body.symptoms || title;
      const prio = body.priority || '2';
      const category = body.category || 'Database & Storage';

      const lifecycleResult = await createIncidentLifecycle({
        title,
        symptoms: desc,
        severity: prio === '1' ? 'P1 - CRITICAL' : prio === '2' ? 'P2 - HIGH' : 'P3 - MEDIUM',
        category,
        component: category,
      });

      if (body.work_notes) {
        try {
          await updateServiceNowRecord(lifecycleResult.incident.sys_id, {
            work_notes: body.work_notes,
          });
        } catch (wnErr) {
          console.warn('[ServiceNow create] Work note writeback warning:', wnErr);
        }
      }

      return NextResponse.json({
        success: true,
        action: 'create',
        incident: lifecycleResult.incident,
        record: lifecycleResult.incident,
      });
    }

    // 6. Resolve an incident in ServiceNow (mark status as solved / resolved, State 6)
    if (action === 'resolve') {
      const recNumber = body.incidentNumber || body.recordNumber;
      const sysId = body.sysId || body.sys_id;
      const resolutionNotes = body.resolutionNotes || body.closeNotes || '[Agent AARK Automated Verification] Remediation completed and verified healthy.';

      if (!sysId && !recNumber) {
        return NextResponse.json({ success: false, error: 'Missing sysId or incidentNumber' }, { status: 400 });
      }

      let targetSysId = sysId;
      if (!targetSysId && recNumber) {
        const found = await fetchServiceNowRecords({ limit: 5 });
        const match = found.find(r => r.number.toUpperCase() === recNumber.toUpperCase());
        if (match) targetSysId = match.sys_id;
      }

      if (!targetSysId) {
        return NextResponse.json({ success: false, error: `Could not find record sys_id for ${recNumber}` }, { status: 404 });
      }

      const updated = await updateServiceNowRecord(targetSysId, {
        state: '6', // State 6 = Resolved
        close_code: 'Solution provided',
        close_notes: resolutionNotes,
        work_notes: `Incident resolved and verified by Agent AARK: ${resolutionNotes}`,
      });

      return NextResponse.json({
        success: true,
        action: 'resolve',
        incident: updated,
        record: updated,
        message: `Incident ${updated?.number || recNumber} successfully marked as Solved/Resolved in ServiceNow (State 6)!`,
      });
    }

    // 7. Reject an incident approval (declined by SRE Operator, State 7 Closed with rejection work note)
    if (action === 'reject_incident' || action === 'reject_alert') {
      const recNumber = body.incidentNumber || body.recordNumber;
      const sysId = body.sysId || body.sys_id;
      const reason = body.reason || body.rejectionReason || 'Rejected by SRE Operator — false positive or manual remediation requested.';

      if (!sysId && !recNumber) {
        return NextResponse.json({ success: false, error: 'Missing sysId or incidentNumber' }, { status: 400 });
      }

      let targetSysId = sysId;
      if (!targetSysId && recNumber) {
        const found = await fetchServiceNowRecords({ limit: 10 });
        const match = found.find(r => r.number.toUpperCase() === recNumber.toUpperCase());
        if (match) targetSysId = match.sys_id;
      }

      if (!targetSysId) {
        return NextResponse.json({ success: false, error: `Could not find record sys_id for ${recNumber}` }, { status: 404 });
      }

      const updated = await updateServiceNowRecord(targetSysId, {
        state: '7', // State 7 = Closed
        close_code: 'Closed/Rejected',
        close_notes: `[Agent AARK Operator Rejection] Reason: ${reason}`,
        work_notes: `[Agent AARK Approval Gate] High-priority CloudWatch alert rejected by SRE Operator.\n• Decision: REJECTED\n• Reason: ${reason}\n• Timestamp: ${new Date().toISOString()}`,
      });

      return NextResponse.json({
        success: true,
        action: 'reject_incident',
        incident: updated,
        record: updated,
        message: `Incident ${updated?.number || recNumber} was rejected and closed in ServiceNow.`,
      });
    }

=======
>>>>>>> origin/main
    return NextResponse.json({ success: false, error: `Unknown action: ${action}` }, { status: 400 });
  } catch (error: any) {
    console.error('[API /api/servicenow POST Error]:', error);
    return NextResponse.json(
<<<<<<< HEAD
      { success: false, error: 'ServiceNow operation failed' },
=======
      { success: false, error: error.message || 'ServiceNow operation failed' },
>>>>>>> origin/main
      { status: 500 }
    );
  }
}

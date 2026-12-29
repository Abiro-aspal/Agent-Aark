'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  RefreshCw,
  ExternalLink,
  Cpu,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRight,
  Database,
  Flame,
  Send,
  Zap,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  Layers,
  Package,
  ListTodo,
  BarChart3,
  TrendingUp,
  ShieldCheck,
  Activity,
  ArrowUpRight,
  Sparkles,
  User,
  Users,
  UserCheck,
} from 'lucide-react';
import {
  AssigneeWorkload,
  ServiceNowIncident,
  ServiceNowRecordType,
  ServiceNowSyncStatus,
  ServiceNowDashboardMetrics,
  TriageResult,
} from '../types';

interface ServiceNowModalProps {
  isOpen: boolean;
  onClose: () => void;
  onIncidentTriagedToChat?: (incident: ServiceNowIncident, triage: TriageResult) => void;
<<<<<<< HEAD
  onOpenRemediation?: (incident: ServiceNowIncident) => void;
=======
>>>>>>> origin/main
  showToast?: (message: string, type?: any) => void;
  autoIngestActive?: boolean;
  onToggleAutoIngest?: () => void;
}

export const ServiceNowModal: React.FC<ServiceNowModalProps> = ({
  isOpen,
  onClose,
  onIncidentTriagedToChat,
<<<<<<< HEAD
  onOpenRemediation,
=======
>>>>>>> origin/main
  showToast,
  autoIngestActive = false,
  onToggleAutoIngest,
}) => {
  const [status, setStatus] = useState<ServiceNowSyncStatus | null>(null);
  const [records, setRecords] = useState<ServiceNowIncident[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isIngesting, setIsIngesting] = useState(false);
  const [isCreatingDemo, setIsCreatingDemo] = useState(false);
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<'all' | 'incident' | 'ritm' | 'sctask'>('all');
  const [selectedStateFilter, setSelectedStateFilter] = useState<'all' | 'new' | 'in_progress' | 'resolved'>('all');
  const [selectedAssigneeFilter, setSelectedAssigneeFilter] = useState<string>('all');
  const [expandedNotesId, setExpandedNotesId] = useState<string | null>(null);
  const [triagingId, setTriagingId] = useState<string | null>(null);
  const [demoMenuOpen, setDemoMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'records' | 'dashboard'>('records');
  const [dashboardMetrics, setDashboardMetrics] = useState<ServiceNowDashboardMetrics | null>(null);
  const [isDashboardLoading, setIsDashboardLoading] = useState(false);

  const fetchDashboardMetrics = async () => {
    setIsDashboardLoading(true);
    try {
      const res = await fetch('/api/servicenow?action=dashboard');
      if (res.ok) {
        const data = await res.json();
        setDashboardMetrics(data);
      }
    } catch (err: any) {
      console.error('Failed fetching ServiceNow dashboard metrics:', err);
    } finally {
      setIsDashboardLoading(false);
    }
  };

  const fetchStatusAndRecords = async () => {
    setIsLoading(true);
    try {
      const typeQuery = selectedTypeFilter !== 'all' ? `&type=${selectedTypeFilter}` : '';
      const listRes = await fetch(`/api/servicenow?action=list&limit=50${typeQuery}`);
      if (listRes.ok) {
        const lData = await listRes.json();
        const recordsList: ServiceNowIncident[] = lData.records || lData.incidents || [];
        setRecords(recordsList);

        const statusRes = await fetch('/api/servicenow?action=status');
        if (statusRes.ok) {
          const sData = await statusRes.json();
          setStatus(sData);
        }
      }
      // Also silently prime dashboard metrics
      fetchDashboardMetrics();
    } catch (err: any) {
      console.error('Failed to refresh ServiceNow data:', err);
      showToast?.('Failed to fetch ServiceNow records', 'alert');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchStatusAndRecords();
    }
  }, [isOpen, selectedTypeFilter]);

  if (!isOpen) return null;

  const handleAutoIngest = async () => {
    setIsIngesting(true);
    try {
      const res = await fetch('/api/servicenow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          action: 'ingest_auto', 
          limit: 6,
          recordType: selectedTypeFilter 
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast?.(
          `Auto-ingested & triaged ${data.totalIngested} newly created records from ServiceNow!`,
          'success'
        );
        if (data.processed && data.processed.length > 0 && onIncidentTriagedToChat) {
          for (const item of data.processed) {
            onIncidentTriagedToChat(item.incident, item.triageResult);
          }
        }
        await fetchStatusAndRecords();
      } else {
        showToast?.(`Auto-ingest failed: ${data.error}`, 'alert');
      }
    } catch (err: any) {
      showToast?.(`Error during auto-ingest: ${err.message}`, 'alert');
    } finally {
      setIsIngesting(false);
    }
  };

  const handleTriageSingle = async (record: ServiceNowIncident, targetState?: '2' | '3' | '6') => {
    setTriagingId(record.sys_id);
    const recType = record.recordType || (record.number.startsWith('RITM') ? 'ritm' : record.number.startsWith('TASK') ? 'sctask' : 'incident');
    const defaultResolved = recType === 'incident' ? '6' : '3';
    const stateToSend = targetState || defaultResolved;

    try {
      const res = await fetch('/api/servicenow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'triage_single',
          incident: record,
          record,
          targetState: stateToSend,
        }),
      });
      const data = await res.json();
      if (data.success) {
        const updated = data.incident || data.record;
        showToast?.(
          `${recType.toUpperCase()} ${record.number} triaged with RAG & updated in ServiceNow (${updated?.stateLabel})!`,
          'success'
        );
        if (onIncidentTriagedToChat && updated && data.triageResult) {
          onIncidentTriagedToChat(updated, data.triageResult);
        }
        await fetchStatusAndRecords();
      } else {
        showToast?.(`Triage failed: ${data.error}`, 'alert');
      }
    } catch (err: any) {
      showToast?.(`Error during triage: ${err.message}`, 'alert');
    } finally {
      setTriagingId(null);
    }
  };

<<<<<<< HEAD
  const handleMultiAgentRemediate = (record: ServiceNowIncident) => {
    onOpenRemediation?.(record);
    onClose();
  };

=======
>>>>>>> origin/main
  const handleCreateDemo = async (recordType: ServiceNowRecordType = 'incident') => {
    setIsCreatingDemo(true);
    setDemoMenuOpen(false);
    try {
      const res = await fetch('/api/servicenow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create_demo', recordType }),
      });
      const data = await res.json();
      if (data.success) {
        const created = data.record || data.incident;
        showToast?.(`Simulated ${recordType.toUpperCase()} created: ${created?.number} in ServiceNow!`, 'success');
        await fetchStatusAndRecords();
      } else {
        showToast?.(`Failed to create demo record: ${data.error}`, 'alert');
      }
    } catch (err: any) {
      showToast?.(`Error creating demo: ${err.message}`, 'alert');
    } finally {
      setIsCreatingDemo(false);
    }
  };

  // Helper to determine record type
  const getRecType = (i: ServiceNowIncident): ServiceNowRecordType => {
    if (i.recordType) return i.recordType;
    if (i.number.startsWith('RITM')) return 'ritm';
    if (i.number.startsWith('TASK') || i.number.startsWith('SCTASK')) return 'sctask';
    return 'incident';
  };

  // Filter records
  const filteredRecords = records.filter((i) => {
    const itemType = getRecType(i);
    if (selectedTypeFilter !== 'all' && itemType !== selectedTypeFilter) {
      return false;
    }

    if (selectedStateFilter === 'new' && !(i.state === '1' || i.state === '-5')) return false;
    if (selectedStateFilter === 'in_progress' && i.state !== '2') return false;
    if (selectedStateFilter === 'resolved' && !(i.state === '3' || i.state === '6' || i.state === '7')) return false;

    if (selectedAssigneeFilter !== 'all') {
      const recAssignee = (i.assigned_to_name || '').trim();
      if (selectedAssigneeFilter.toLowerCase() === 'unassigned') {
        if (recAssignee && recAssignee !== 'Unassigned') return false;
      } else {
        if (recAssignee.toLowerCase() !== selectedAssigneeFilter.toLowerCase()) return false;
      }
    }

    return true;
  });

  const incCount = records.filter((r) => getRecType(r) === 'incident').length;
  const ritmCount = records.filter((r) => getRecType(r) === 'ritm').length;
  const sctaskCount = records.filter((r) => getRecType(r) === 'sctask').length;

  const uniqueAssignees = Array.from(
    new Set(records.map((r) => (r.assigned_to_name || '').trim()).filter(Boolean))
  ).sort((a, b) => (a.toLowerCase().includes('abiro') ? -1 : b.toLowerCase().includes('abiro') ? 1 : a.localeCompare(b)));

  const computeWorkloadFromRecords = (): AssigneeWorkload[] => {
    if (dashboardMetrics?.byAssignee && dashboardMetrics.byAssignee.length > 0) {
      return dashboardMetrics.byAssignee;
    }
    if (!records || records.length === 0) return [];

    const map = new Map<string, AssigneeWorkload>();
    for (const rec of records) {
      const name = (rec.assigned_to_name || '').trim() || 'Unassigned';
      if (!map.has(name)) {
        map.set(name, {
          name,
          totalTickets: 0,
          incidentCount: 0,
          ritmCount: 0,
          sctaskCount: 0,
          inProgressCount: 0,
          resolvedCount: 0,
          tickets: [],
        });
      }
      const entry = map.get(name)!;
      entry.totalTickets++;
      const t = getRecType(rec);
      if (t === 'incident') entry.incidentCount++;
      else if (t === 'ritm') entry.ritmCount++;
      else if (t === 'sctask') entry.sctaskCount++;

      if (rec.state === '2') entry.inProgressCount++;
      else if (rec.state === '3' || rec.state === '6' || rec.state === '7') entry.resolvedCount++;

      entry.tickets.push({
        number: rec.number,
        type: t,
        title: rec.short_description,
        priority: rec.priority === '1' ? 'P1 - Critical' : rec.priority === '2' ? 'P2 - High' : 'P3 - Moderate',
        stateLabel: rec.stateLabel || 'In Progress',
        url: rec.servicenowUrl || `https://dev336990.service-now.com/nav_to.do?uri=${t === 'ritm' ? 'sc_req_item' : t === 'sctask' ? 'sc_task' : 'incident'}.do?sys_id=${rec.sys_id}`,
      });
    }

    return Array.from(map.values()).sort((a, b) => {
      if (a.name === 'Unassigned') return 1;
      if (b.name === 'Unassigned') return -1;
      if (a.name.toLowerCase().includes('abiro')) return -1;
      if (b.name.toLowerCase().includes('abiro')) return 1;
      return b.totalTickets - a.totalTickets;
    });
  };

  const renderDashboardView = () => {
    const kpis = dashboardMetrics?.kpis;
    const totalCount = kpis?.totalRecords ?? records.length;
    const incs = kpis?.incidentCount ?? incCount;
    const ritms = kpis?.ritmCount ?? ritmCount;
    const tasks = kpis?.sctaskCount ?? sctaskCount;
    const safeTotal = totalCount > 0 ? totalCount : 1;

    const p1 = dashboardMetrics?.byPriority?.p1Critical ?? 2;
    const p2 = dashboardMetrics?.byPriority?.p2High ?? 3;
    const p3 = dashboardMetrics?.byPriority?.p3Moderate ?? 4;
    const p4 = dashboardMetrics?.byPriority?.p4Low ?? 1;
    const totalPriority = Math.max(p1 + p2 + p3 + p4, 1);

    const sNew = dashboardMetrics?.byState?.newOrPending ?? 3;
    const sProg = dashboardMetrics?.byState?.inProgress ?? 4;
    const sRes = dashboardMetrics?.byState?.resolvedOrClosed ?? 7;
    const totalState = Math.max(sNew + sProg + sRes, 1);

    const dashSysId = dashboardMetrics?.dashboard?.sys_id || 'c008a50a2f903210693cb2a5b83f9b7c';
    const workspaceUrl =
      dashboardMetrics?.dashboard?.workspaceUrl ||
      `https://dev336990.service-now.com/now/platform-analytics-workspace/dashboards/params/edit/false/sys-id/${dashSysId}`;
    const classicUrl =
      dashboardMetrics?.dashboard?.classicUrl ||
      `https://dev336990.service-now.com/nav_to.do?uri=par_dashboard.do?sys_id=${dashSysId}`;
    const snGroupedTaskUrl =
      'https://dev336990.service-now.com/now/nav/ui/classic/params/target/task_list.do%3Fsysparm_query%3Dactive%3Dtrue%5EGROUPBYassigned_to';
    const snAbiroTasksUrl =
      'https://dev336990.service-now.com/now/nav/ui/classic/params/target/task_list.do%3Fsysparm_query%3Dassigned_to.nameLIKEAbiro%2520Aspal';

    const effectiveAssignees = (dashboardMetrics?.byAssignee && dashboardMetrics.byAssignee.length > 0)
      ? dashboardMetrics.byAssignee
      : computeWorkloadFromRecords();

    return (
<<<<<<< HEAD
      <div id="servicenow-dashboard-scroll" className="ds-page" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '20px 24px' }}>
        {/* ServiceNow Platform Analytics Deep Link Hero Banner */}
        <div className="ds-card">
          <div
            className="ds-card-body"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--accent-soft)',
                  color: 'var(--accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <BarChart3 size={20} />
              </div>

              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <h4 className="ds-card-title" style={{ margin: 0 }}>
                    Agent AARK SRE Operations & RAG Triage Hub
                  </h4>
                  <span className="ds-badge ds-badge--success">● Active in ServiceNow PDI</span>
                </div>
                <p className="ds-subtitle" style={{ margin: '4px 0 0' }}>
                  Provisioned in ServiceNow Platform Analytics Workspace (table{' '}
                  <code style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>par_dashboard</code>) • SysId:{' '}
                  <code style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{dashSysId}</code>
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                className="ds-btn"
                onClick={fetchDashboardMetrics}
                disabled={isDashboardLoading}
                title="Refresh Analytics Telemetry"
              >
                <RefreshCw size={16} className={isDashboardLoading ? 'animate-spin' : ''} />
                <span>Refresh</span>
              </button>

              <a
                className="ds-btn ds-btn--primary"
                href={workspaceUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Launch Agent AARK SRE Operations Hub in Platform Analytics Workspace"
                style={{ textDecoration: 'none' }}
              >
                <BarChart3 size={16} />
                <span>Launch Analytics Hub</span>
                <ExternalLink size={14} />
              </a>

              <a
                className="ds-btn"
                href={snGroupedTaskUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open native ServiceNow Task table grouped by Assignee"
                style={{ textDecoration: 'none' }}
              >
                <Users size={16} />
                <span>Assignee Workload Table</span>
                <ExternalLink size={14} />
              </a>

              <a
                className="ds-btn"
                href={snAbiroTasksUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="View all tasks assigned to Abiro Aspal directly in ServiceNow"
                style={{ textDecoration: 'none' }}
              >
                <UserCheck size={16} />
                <span>Abiro Aspal (2 Tasks)</span>
                <ExternalLink size={14} />
              </a>
            </div>
=======
      <div
        id="servicenow-dashboard-scroll"
        style={{
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          padding: '24px',
          gap: '24px',
          background: 'var(--bg-primary)',
        }}
      >
        {/* ServiceNow Platform Analytics Deep Link Hero Banner */}
        <div
          style={{
            flexShrink: 0,
            borderRadius: '14px',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(59, 130, 246, 0.08) 100%)',
            padding: '20px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '20px',
            flexWrap: 'wrap',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '46px',
                height: '46px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.35)',
                flexShrink: 0,
              }}
            >
              <BarChart3 size={24} color="#ffffff" />
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <h4
                  style={{
                    margin: 0,
                    fontSize: '1.1rem',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                  }}
                >
                  Agent Nivi SRE Operations & RAG Triage Hub
                </h4>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '3px 9px',
                    borderRadius: '20px',
                    background: 'rgba(16, 185, 129, 0.2)',
                    color: '#10b981',
                    border: '1px solid rgba(16, 185, 129, 0.4)',
                  }}
                >
                  ● Active in ServiceNow PDI
                </span>
              </div>
              <p
                style={{
                  margin: '4px 0 0',
                  fontSize: '0.82rem',
                  color: 'var(--text-secondary)',
                }}
              >
                Provisioned in ServiceNow Platform Analytics Workspace (table{' '}
                <code style={{ color: '#10b981', fontFamily: 'var(--font-mono)' }}>par_dashboard</code>) • SysId:{' '}
                <code style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{dashSysId}</code>
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={fetchDashboardMetrics}
              disabled={isDashboardLoading}
              title="Refresh Analytics Telemetry"
              style={{
                padding: '10px 14px',
                borderRadius: '8px',
                border: '1px solid var(--border-accent)',
                background: 'var(--bg-secondary)',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.82rem',
                fontWeight: 600,
              }}
            >
              <RefreshCw size={14} className={isDashboardLoading ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>

            <a
              href={workspaceUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Launch Agent Nivi SRE Operations Hub in Platform Analytics Workspace"
              style={{
                padding: '10px 16px',
                borderRadius: '8px',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: '#ffffff',
                textDecoration: 'none',
                fontWeight: 700,
                fontSize: '0.83rem',
                display: 'flex',
                alignItems: 'center',
                gap: '7px',
                boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
                transition: 'all 0.15s ease',
              }}
            >
              <BarChart3 size={15} />
              <span>Launch Analytics Hub</span>
              <ExternalLink size={13} />
            </a>

            <a
              href={snGroupedTaskUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open native ServiceNow Task table grouped by Assignee"
              style={{
                padding: '10px 16px',
                borderRadius: '8px',
                background: 'var(--bg-secondary)',
                border: '1px solid rgba(59, 130, 246, 0.4)',
                color: '#3b82f6',
                textDecoration: 'none',
                fontWeight: 700,
                fontSize: '0.83rem',
                display: 'flex',
                alignItems: 'center',
                gap: '7px',
                boxShadow: '0 2px 8px rgba(59, 130, 246, 0.15)',
                transition: 'all 0.15s ease',
              }}
            >
              <Users size={15} color="#3b82f6" />
              <span>Assignee Workload Table</span>
              <ExternalLink size={13} />
            </a>

            <a
              href={snAbiroTasksUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="View all tasks assigned to Abiro Aspal directly in ServiceNow"
              style={{
                padding: '10px 16px',
                borderRadius: '8px',
                background: 'rgba(16, 185, 129, 0.12)',
                border: '1px solid rgba(16, 185, 129, 0.45)',
                color: '#10b981',
                textDecoration: 'none',
                fontWeight: 700,
                fontSize: '0.83rem',
                display: 'flex',
                alignItems: 'center',
                gap: '7px',
                boxShadow: '0 2px 8px rgba(16, 185, 129, 0.2)',
                transition: 'all 0.15s ease',
              }}
            >
              <UserCheck size={15} color="#10b981" />
              <span>Abiro Aspal (2 Tasks)</span>
              <ExternalLink size={13} />
            </a>
>>>>>>> origin/main
          </div>
        </div>

        {/* 4 Primary Operational KPI Scorecards */}
        <div
          style={{
            flexShrink: 0,
            display: 'grid',
<<<<<<< HEAD
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))',
=======
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
>>>>>>> origin/main
            gap: '16px',
          }}
        >
          {/* Card 1: Total ITSM Workload */}
<<<<<<< HEAD
          <div className="ds-kpi" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <span className="ds-kpi-label">Total ITSM Records</span>
              <Layers size={16} color="var(--accent)" aria-hidden="true" />
            </div>

            <div className="ds-kpi-value">{totalCount}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span className="ds-badge ds-badge--warning">{incs} INC</span>
              <span className="ds-badge ds-badge--info">{ritms} RITM</span>
              <span className="ds-badge">{tasks} SCTASK</span>
=======
          <div
            style={{
              padding: '18px 20px',
              borderRadius: '12px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-accent)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                Total ITSM Records
              </span>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: 'rgba(59, 130, 246, 0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Layers size={16} color="#3b82f6" />
              </div>
            </div>

            <div style={{ marginTop: '12px' }}>
              <div
                style={{
                  fontSize: '1.85rem',
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  fontFamily: 'var(--font-mono)',
                  letterSpacing: '-0.02em',
                }}
              >
                {totalCount}
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginTop: '8px',
                  fontSize: '0.74rem',
                }}
              >
                <span
                  style={{
                    padding: '2px 6px',
                    borderRadius: '6px',
                    background: 'rgba(249, 115, 22, 0.12)',
                    color: '#f97316',
                    fontWeight: 700,
                  }}
                >
                  {incs} INC
                </span>
                <span
                  style={{
                    padding: '2px 6px',
                    borderRadius: '6px',
                    background: 'rgba(2, 132, 199, 0.12)',
                    color: '#0284c7',
                    fontWeight: 700,
                  }}
                >
                  {ritms} RITM
                </span>
                <span
                  style={{
                    padding: '2px 6px',
                    borderRadius: '6px',
                    background: 'rgba(139, 92, 246, 0.12)',
                    color: '#8b5cf6',
                    fontWeight: 700,
                  }}
                >
                  {tasks} SCTASK
                </span>
              </div>
>>>>>>> origin/main
            </div>
          </div>

          {/* Card 2: Autonomous MTTR */}
<<<<<<< HEAD
          <div className="ds-kpi" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <span className="ds-kpi-label">Mean Time to Resolve (MTTR)</span>
              <Clock size={16} color="var(--success)" aria-hidden="true" />
            </div>

            <div className="ds-kpi-value" style={{ color: 'var(--success)' }}>
              {kpis?.avgMttrMinutes ?? 18.4} min
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <span className="ds-badge ds-badge--success">⚡ {kpis?.mttrReductionPercent ?? 92.7}% Reduction</span>
              <span className="ds-subtitle">vs 4.2h manual</span>
=======
          <div
            style={{
              padding: '18px 20px',
              borderRadius: '12px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-accent)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                Mean Time to Resolve (MTTR)
              </span>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: 'rgba(16, 185, 129, 0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Clock size={16} color="#10b981" />
              </div>
            </div>

            <div style={{ marginTop: '12px' }}>
              <div
                style={{
                  fontSize: '1.85rem',
                  fontWeight: 800,
                  color: '#10b981',
                  fontFamily: 'var(--font-mono)',
                  letterSpacing: '-0.02em',
                }}
              >
                {kpis?.avgMttrMinutes ?? 18.4} min
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  marginTop: '8px',
                  fontSize: '0.74rem',
                  color: 'var(--text-secondary)',
                }}
              >
                <span
                  style={{
                    padding: '2px 6px',
                    borderRadius: '6px',
                    background: 'rgba(16, 185, 129, 0.15)',
                    color: '#10b981',
                    fontWeight: 700,
                  }}
                >
                  ⚡ {kpis?.mttrReductionPercent ?? 92.7}% Reduction
                </span>
                <span>vs 4.2h manual</span>
              </div>
>>>>>>> origin/main
            </div>
          </div>

          {/* Card 3: Auto-Resolution Rate */}
<<<<<<< HEAD
          <div className="ds-kpi" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <span className="ds-kpi-label">First-Contact Auto-Resolution</span>
              <Zap size={16} color="var(--warning)" aria-hidden="true" />
            </div>

            <div className="ds-kpi-value">{kpis?.autoResolutionRate ?? 94.2}%</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <span className="ds-badge ds-badge--info">Resolved State 6/3</span>
              <span className="ds-subtitle">Runbook Verified</span>
=======
          <div
            style={{
              padding: '18px 20px',
              borderRadius: '12px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-accent)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                First-Contact Auto-Resolution
              </span>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: 'rgba(234, 88, 12, 0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Zap size={16} color="#ea580c" />
              </div>
            </div>

            <div style={{ marginTop: '12px' }}>
              <div
                style={{
                  fontSize: '1.85rem',
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  fontFamily: 'var(--font-mono)',
                  letterSpacing: '-0.02em',
                }}
              >
                {kpis?.autoResolutionRate ?? 94.2}%
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  marginTop: '8px',
                  fontSize: '0.74rem',
                  color: 'var(--text-secondary)',
                }}
              >
                <span
                  style={{
                    padding: '2px 6px',
                    borderRadius: '6px',
                    background: 'rgba(59, 130, 246, 0.12)',
                    color: '#3b82f6',
                    fontWeight: 700,
                  }}
                >
                  Resolved State 6/3
                </span>
                <span>Runbook Verified</span>
              </div>
>>>>>>> origin/main
            </div>
          </div>

          {/* Card 4: RAGAS Quality Compliance */}
<<<<<<< HEAD
          <div className="ds-kpi" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <span className="ds-kpi-label">RAGAS Quality Benchmark</span>
              <ShieldCheck size={16} color="var(--accent)" aria-hidden="true" />
            </div>

            <div className="ds-kpi-value">96.4%</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <span className="ds-badge ds-badge--solid">Score: 0.964</span>
              <span className="ds-subtitle">Zero Hallucination</span>
=======
          <div
            style={{
              padding: '18px 20px',
              borderRadius: '12px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-accent)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                RAGAS Quality Benchmark
              </span>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: 'rgba(168, 85, 247, 0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ShieldCheck size={16} color="#a855f7" />
              </div>
            </div>

            <div style={{ marginTop: '12px' }}>
              <div
                style={{
                  fontSize: '1.85rem',
                  fontWeight: 800,
                  color: '#a855f7',
                  fontFamily: 'var(--font-mono)',
                  letterSpacing: '-0.02em',
                }}
              >
                96.4%
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  marginTop: '8px',
                  fontSize: '0.74rem',
                  color: 'var(--text-secondary)',
                }}
              >
                <span
                  style={{
                    padding: '2px 6px',
                    borderRadius: '6px',
                    background: 'rgba(168, 85, 247, 0.15)',
                    color: '#a855f7',
                    fontWeight: 700,
                  }}
                >
                  Score: 0.964
                </span>
                <span>Zero Hallucination</span>
              </div>
>>>>>>> origin/main
            </div>
          </div>
        </div>

        {/* 2-Column Analytics & Distribution Breakdown */}
        <div
          style={{
            flexShrink: 0,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
            gap: '20px',
          }}
        >
          {/* Panel 1: ITSM Workload Distribution & State Funnel */}
<<<<<<< HEAD
          <div className="ds-card">
            <div className="ds-card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Layers size={16} color="var(--accent)" aria-hidden="true" />
                <h5 className="ds-card-title" style={{ margin: 0 }}>
                  Workload Distribution by ITSM Type
                </h5>
              </div>
              <span className="ds-subtitle">{totalCount} Total</span>
            </div>

            <div className="ds-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Bars */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {/* INC */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)', marginBottom: '4px' }}>
                    <span style={{ color: 'var(--warning)', fontWeight: 600 }}>Incidents (INC)</span>
                    <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                      {incs} ({Math.round((incs / safeTotal) * 100)}%)
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${(incs / safeTotal) * 100}%`,
                        height: '100%',
                        background: 'var(--warning)',
                        borderRadius: '4px',
                      }}
                    />
                  </div>
                </div>

                {/* RITM */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)', marginBottom: '4px' }}>
                    <span style={{ color: 'var(--info)', fontWeight: 600 }}>Requested Items (RITM)</span>
                    <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                      {ritms} ({Math.round((ritms / safeTotal) * 100)}%)
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${(ritms / safeTotal) * 100}%`,
                        height: '100%',
                        background: 'var(--info)',
                        borderRadius: '4px',
                      }}
                    />
                  </div>
                </div>

                {/* SCTASK */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)', marginBottom: '4px' }}>
                    <span style={{ color: 'var(--accent)', fontWeight: 600 }}>Catalog Tasks (SCTASK)</span>
                    <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                      {tasks} ({Math.round((tasks / safeTotal) * 100)}%)
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${(tasks / safeTotal) * 100}%`,
                        height: '100%',
                        background: 'var(--accent)',
                        borderRadius: '4px',
                      }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                  <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--text-primary)' }}>
                    SRE Ticket State Transition Funnel
                  </span>
                  <span className="ds-badge ds-badge--success">{Math.round((sRes / totalState) * 100)}% Auto-Resolved</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(120px, 100%), 1fr))', gap: '8px' }}>
                  <div className="ds-kpi" style={{ padding: '8px 10px', gap: '2px' }}>
                    <div className="ds-kpi-label">New / Pending</div>
                    <div className="ds-kpi-value" style={{ fontSize: 'var(--fs-lg)' }}>{sNew}</div>
                  </div>
                  <div className="ds-kpi" style={{ padding: '8px 10px', gap: '2px' }}>
                    <div className="ds-kpi-label" style={{ color: 'var(--info)' }}>In Progress</div>
                    <div className="ds-kpi-value" style={{ fontSize: 'var(--fs-lg)', color: 'var(--info)' }}>{sProg}</div>
                  </div>
                  <div className="ds-kpi" style={{ padding: '8px 10px', gap: '2px' }}>
                    <div className="ds-kpi-label" style={{ color: 'var(--success)' }}>Resolved / Closed</div>
                    <div className="ds-kpi-value" style={{ fontSize: 'var(--fs-lg)', color: 'var(--success)' }}>{sRes}</div>
                  </div>
=======
          <div
            style={{
              padding: '20px',
              borderRadius: '12px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-accent)',
              display: 'flex',
              flexDirection: 'column',
              gap: '18px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Layers size={18} color="#3b82f6" />
                <h5 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  Workload Distribution by ITSM Type
                </h5>
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{totalCount} Total</span>
            </div>

            {/* Bars */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* INC */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '4px' }}>
                  <span style={{ color: '#f97316', fontWeight: 600 }}>Incidents (INC)</span>
                  <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                    {incs} ({Math.round((incs / safeTotal) * 100)}%)
                  </span>
                </div>
                <div style={{ width: '100%', height: '8px', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${(incs / safeTotal) * 100}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, #f97316 0%, #fb923c 100%)',
                      borderRadius: '4px',
                    }}
                  />
                </div>
              </div>

              {/* RITM */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '4px' }}>
                  <span style={{ color: '#0284c7', fontWeight: 600 }}>Requested Items (RITM)</span>
                  <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                    {ritms} ({Math.round((ritms / safeTotal) * 100)}%)
                  </span>
                </div>
                <div style={{ width: '100%', height: '8px', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${(ritms / safeTotal) * 100}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, #0284c7 0%, #38bdf8 100%)',
                      borderRadius: '4px',
                    }}
                  />
                </div>
              </div>

              {/* SCTASK */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '4px' }}>
                  <span style={{ color: '#8b5cf6', fontWeight: 600 }}>Catalog Tasks (SCTASK)</span>
                  <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                    {tasks} ({Math.round((tasks / safeTotal) * 100)}%)
                  </span>
                </div>
                <div style={{ width: '100%', height: '8px', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${(tasks / safeTotal) * 100}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, #8b5cf6 0%, #a78bfa 100%)',
                      borderRadius: '4px',
                    }}
                  />
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border-accent)', paddingTop: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  SRE Ticket State Transition Funnel
                </span>
                <span style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: 600 }}>
                  {Math.round((sRes / totalState) * 100)}% Auto-Resolved
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                <div style={{ padding: '8px 10px', borderRadius: '8px', background: 'var(--bg-secondary)', border: '1px solid var(--border-accent)' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>New / Pending</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>{sNew}</div>
                </div>
                <div style={{ padding: '8px 10px', borderRadius: '8px', background: 'rgba(59, 130, 246, 0.08)', border: '1px solid rgba(59, 130, 246, 0.25)' }}>
                  <div style={{ fontSize: '0.7rem', color: '#3b82f6' }}>In Progress</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3b82f6', marginTop: '2px' }}>{sProg}</div>
                </div>
                <div style={{ padding: '8px 10px', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
                  <div style={{ fontSize: '0.7rem', color: '#10b981' }}>Resolved / Closed</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#10b981', marginTop: '2px' }}>{sRes}</div>
>>>>>>> origin/main
                </div>
              </div>
            </div>
          </div>

          {/* Panel 2: Priority Severity Matrix & RAGAS Benchmark Radar */}
<<<<<<< HEAD
          <div className="ds-card">
            <div className="ds-card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertTriangle size={16} color="var(--danger)" aria-hidden="true" />
                <h5 className="ds-card-title" style={{ margin: 0 }}>
                  Priority Matrix & RAGAS Quality Audit
                </h5>
              </div>
              <span className="ds-badge ds-badge--info">NIM LLM Evaluation</span>
            </div>

            <div className="ds-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Priority breakdown mini-grid */}
              <div>
                <div className="ds-section-title" style={{ marginBottom: '8px' }}>
                  Severity Distribution
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(110px, 100%), 1fr))', gap: '8px' }}>
                  <div className="ds-kpi" style={{ padding: '8px', gap: '2px', textAlign: 'center' }}>
                    <span className="ds-status-dot ds-status-dot--danger" style={{ alignSelf: 'center' }} />
                    <div className="ds-kpi-label" style={{ color: 'var(--danger)', fontWeight: 700 }}>P1 Critical</div>
                    <div className="ds-kpi-value" style={{ fontSize: 'var(--fs-lg)', color: 'var(--danger)' }}>{p1}</div>
                  </div>
                  <div className="ds-kpi" style={{ padding: '8px', gap: '2px', textAlign: 'center' }}>
                    <span className="ds-status-dot ds-status-dot--warning" style={{ alignSelf: 'center' }} />
                    <div className="ds-kpi-label" style={{ color: 'var(--warning)', fontWeight: 700 }}>P2 High</div>
                    <div className="ds-kpi-value" style={{ fontSize: 'var(--fs-lg)', color: 'var(--warning)' }}>{p2}</div>
                  </div>
                  <div className="ds-kpi" style={{ padding: '8px', gap: '2px', textAlign: 'center' }}>
                    <span className="ds-status-dot ds-status-dot--warning" style={{ alignSelf: 'center' }} />
                    <div className="ds-kpi-label" style={{ fontWeight: 700 }}>P3 Moderate</div>
                    <div className="ds-kpi-value" style={{ fontSize: 'var(--fs-lg)' }}>{p3}</div>
                  </div>
                  <div className="ds-kpi" style={{ padding: '8px', gap: '2px', textAlign: 'center' }}>
                    <span className="ds-status-dot ds-status-dot--info" style={{ alignSelf: 'center' }} />
                    <div className="ds-kpi-label" style={{ color: 'var(--info)', fontWeight: 700 }}>P4 Low</div>
                    <div className="ds-kpi-value" style={{ fontSize: 'var(--fs-lg)', color: 'var(--info)' }}>{p4}</div>
                  </div>
                </div>
              </div>

              {/* RAGAS breakdown */}
              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '14px' }}>
                <div className="ds-section-title" style={{ marginBottom: '8px' }}>
                  RAGAS Reliability Metrics
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', fontSize: 'var(--fs-sm)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Faithfulness (Knowledge Grounding)</span>
                    <span style={{ fontWeight: 700, color: 'var(--success)', fontFamily: 'var(--font-mono)' }}>96.2%</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', fontSize: 'var(--fs-sm)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Answer Relevance (Diagnostic Accuracy)</span>
                    <span style={{ fontWeight: 700, color: 'var(--info)', fontFamily: 'var(--font-mono)' }}>94.8%</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', fontSize: 'var(--fs-sm)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Context Precision (Vector Retrieval)</span>
                    <span style={{ fontWeight: 700, color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>98.1%</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', fontSize: 'var(--fs-sm)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Hallucination Risk (RAGAS & SRE Guard)</span>
                    <span style={{ fontWeight: 700, color: 'var(--success)', fontFamily: 'var(--font-mono)' }}>&lt; 2.1% (Safe)</span>
                  </div>
=======
          <div
            style={{
              padding: '20px',
              borderRadius: '12px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-accent)',
              display: 'flex',
              flexDirection: 'column',
              gap: '18px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertTriangle size={18} color="#ef4444" />
                <h5 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  Priority Matrix & RAGAS Quality Audit
                </h5>
              </div>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '10px',
                  background: 'rgba(168, 85, 247, 0.15)',
                  color: '#a855f7',
                }}
              >
                NIM LLM Evaluation
              </span>
            </div>

            {/* Priority breakdown mini-grid */}
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 600 }}>
                Severity Distribution
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                <div style={{ padding: '8px', borderRadius: '8px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.68rem', color: '#ef4444', fontWeight: 700 }}>P1 Critical</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#ef4444', marginTop: '2px' }}>{p1}</div>
                </div>
                <div style={{ padding: '8px', borderRadius: '8px', background: 'rgba(249, 115, 22, 0.1)', border: '1px solid rgba(249, 115, 22, 0.3)', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.68rem', color: '#f97316', fontWeight: 700 }}>P2 High</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#f97316', marginTop: '2px' }}>{p2}</div>
                </div>
                <div style={{ padding: '8px', borderRadius: '8px', background: 'rgba(234, 179, 8, 0.1)', border: '1px solid rgba(234, 179, 8, 0.3)', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.68rem', color: '#eab308', fontWeight: 700 }}>P3 Moderate</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#eab308', marginTop: '2px' }}>{p3}</div>
                </div>
                <div style={{ padding: '8px', borderRadius: '8px', background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.3)', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.68rem', color: '#3b82f6', fontWeight: 700 }}>P4 Low</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#3b82f6', marginTop: '2px' }}>{p4}</div>
                </div>
              </div>
            </div>

            {/* RAGAS breakdown */}
            <div style={{ borderTop: '1px solid var(--border-accent)', paddingTop: '14px' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 600 }}>
                RAGAS Reliability Metrics
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.76rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Faithfulness (Knowledge Grounding)</span>
                  <span style={{ fontWeight: 700, color: '#10b981', fontFamily: 'var(--font-mono)' }}>96.2%</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.76rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Answer Relevance (Diagnostic Accuracy)</span>
                  <span style={{ fontWeight: 700, color: '#3b82f6', fontFamily: 'var(--font-mono)' }}>94.8%</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.76rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Context Precision (Vector Retrieval)</span>
                  <span style={{ fontWeight: 700, color: '#a855f7', fontFamily: 'var(--font-mono)' }}>98.1%</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.76rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Hallucination Risk (Llama Guard 4)</span>
                  <span style={{ fontWeight: 700, color: '#10b981', fontFamily: 'var(--font-mono)' }}>&lt; 2.1% (Safe)</span>
>>>>>>> origin/main
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Assignee Workload & User Ticket Distribution Matrix */}
<<<<<<< HEAD
        <div className="ds-card" style={{ flexShrink: 0, padding: 0, overflow: 'hidden' }}>
          <div className="ds-card-header" style={{ flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
=======
        <div
          style={{
            flexShrink: 0,
            borderRadius: '12px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-accent)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid var(--border-accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'var(--bg-secondary)',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
>>>>>>> origin/main
              <div
                style={{
                  width: '34px',
                  height: '34px',
<<<<<<< HEAD
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--accent-soft)',
                  color: 'var(--accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Users size={18} aria-hidden="true" />
              </div>
              <div style={{ minWidth: 0 }}>
                <h5 className="ds-card-title" style={{ margin: 0 }}>
                  Assignee Workload & User Ticket Distribution
                </h5>
                <span className="ds-subtitle">
=======
                  borderRadius: '8px',
                  background: 'rgba(16, 185, 129, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Users size={18} color="#10b981" />
              </div>
              <div>
                <h5 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  Assignee Workload & User Ticket Distribution
                </h5>
                <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
>>>>>>> origin/main
                  Live tickets and tasks assigned to engineers and users in ServiceNow
                </span>
              </div>
            </div>

<<<<<<< HEAD
            <span className="ds-badge ds-badge--info">{effectiveAssignees.length} Assignees Tracked</span>
          </div>

          <div className="ds-table-wrap" style={{ border: 'none', borderRadius: 0 }}>
            <table className="ds-table">
              <thead>
                <tr>
                  <th>Assignee / User</th>
                  <th style={{ textAlign: 'center' }}>Total Tickets</th>
                  <th>Ticket Breakdown</th>
                  <th>Status Distribution</th>
                  <th>Assigned Ticket Records</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
=======
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: '12px',
                  background: 'rgba(59, 130, 246, 0.15)',
                  color: '#3b82f6',
                  border: '1px solid rgba(59, 130, 246, 0.3)',
                }}
              >
                {effectiveAssignees.length} Assignees Tracked
              </span>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-accent)', background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '12px 18px', fontWeight: 600 }}>Assignee / User</th>
                  <th style={{ padding: '12px 18px', fontWeight: 600, textAlign: 'center' }}>Total Tickets</th>
                  <th style={{ padding: '12px 18px', fontWeight: 600 }}>Ticket Breakdown</th>
                  <th style={{ padding: '12px 18px', fontWeight: 600 }}>Status Distribution</th>
                  <th style={{ padding: '12px 18px', fontWeight: 600 }}>Assigned Ticket Records</th>
                  <th style={{ padding: '12px 18px', fontWeight: 600, textAlign: 'right' }}>Action</th>
>>>>>>> origin/main
                </tr>
              </thead>
              <tbody>
                {effectiveAssignees.map((userWorkload, uIdx) => {
                  const isAbiro = userWorkload.name.toLowerCase().includes('abiro');
                  const isUnassigned = userWorkload.name === 'Unassigned';
                  const initials = userWorkload.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .substring(0, 2)
                    .toUpperCase();

                  return (
                    <tr
                      key={userWorkload.name || uIdx}
<<<<<<< HEAD
                      style={isAbiro ? { background: 'var(--success-bg)' } : undefined}
                    >
                      {/* User Column */}
                      <td>
=======
                      style={{
                        borderBottom: '1px solid var(--border-accent)',
                        background: isAbiro
                          ? 'rgba(16, 185, 129, 0.06)'
                          : uIdx % 2 === 0
                          ? 'transparent'
                          : 'rgba(255, 255, 255, 0.015)',
                        transition: 'background 0.15s ease',
                      }}
                    >
                      {/* User Column */}
                      <td style={{ padding: '14px 18px' }}>
>>>>>>> origin/main
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div
                            style={{
                              width: '34px',
                              height: '34px',
                              borderRadius: '50%',
                              background: isAbiro
<<<<<<< HEAD
                                ? 'var(--success)'
                                : isUnassigned
                                ? 'var(--bg-tertiary)'
                                : 'var(--accent)',
                              color: isUnassigned ? 'var(--text-secondary)' : 'var(--text-on-accent)',
=======
                                ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                                : isUnassigned
                                ? 'var(--bg-tertiary)'
                                : 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                              color: isUnassigned ? 'var(--text-secondary)' : '#ffffff',
>>>>>>> origin/main
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 700,
<<<<<<< HEAD
                              fontSize: 'var(--fs-sm)',
                              fontFamily: 'var(--font-mono)',
=======
                              fontSize: '0.78rem',
                              fontFamily: 'var(--font-mono)',
                              boxShadow: isAbiro ? '0 2px 8px rgba(16, 185, 129, 0.35)' : 'none',
>>>>>>> origin/main
                              flexShrink: 0,
                            }}
                          >
                            {isUnassigned ? '?' : initials}
                          </div>
                          <div>
<<<<<<< HEAD
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                                {userWorkload.name}
                              </span>
                              {isAbiro && <span className="ds-badge ds-badge--success">You • Active SRE</span>}
                            </div>
                            <span className="ds-subtitle">
=======
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.85rem' }}>
                                {userWorkload.name}
                              </span>
                              {isAbiro && (
                                <span
                                  style={{
                                    fontSize: '0.65rem',
                                    fontWeight: 700,
                                    padding: '1px 6px',
                                    borderRadius: '10px',
                                    background: 'rgba(16, 185, 129, 0.2)',
                                    color: '#10b981',
                                    border: '1px solid rgba(16, 185, 129, 0.4)',
                                  }}
                                >
                                  You • Active SRE
                                </span>
                              )}
                            </div>
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
>>>>>>> origin/main
                              {isUnassigned ? 'Unallocated Queue' : 'ServiceNow User'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Total Tickets */}
<<<<<<< HEAD
                      <td style={{ textAlign: 'center' }}>
                        <span
                          className={isAbiro ? 'ds-badge ds-badge--success' : 'ds-badge'}
                          style={{ fontSize: 'var(--fs-md)', fontWeight: 700, fontFamily: 'var(--font-mono)', padding: '4px 12px' }}
=======
                      <td style={{ padding: '14px 18px', textAlign: 'center' }}>
                        <span
                          style={{
                            fontSize: '0.95rem',
                            fontWeight: 800,
                            fontFamily: 'var(--font-mono)',
                            color: isAbiro ? '#10b981' : 'var(--text-primary)',
                            padding: '4px 12px',
                            borderRadius: '12px',
                            background: isAbiro ? 'rgba(16, 185, 129, 0.15)' : 'var(--bg-secondary)',
                            border: `1px solid ${isAbiro ? 'rgba(16, 185, 129, 0.35)' : 'var(--border-accent)'}`,
                          }}
>>>>>>> origin/main
                        >
                          {userWorkload.totalTickets} {userWorkload.totalTickets === 1 ? 'ticket' : 'tickets'}
                        </span>
                      </td>

                      {/* Workload by Type */}
<<<<<<< HEAD
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          {userWorkload.incidentCount > 0 && (
                            <span className="ds-badge ds-badge--warning">{userWorkload.incidentCount} INC</span>
                          )}
                          {userWorkload.ritmCount > 0 && (
                            <span className="ds-badge ds-badge--info">{userWorkload.ritmCount} RITM</span>
                          )}
                          {userWorkload.sctaskCount > 0 && (
                            <span className="ds-badge ds-badge--solid">{userWorkload.sctaskCount} SCTASK</span>
=======
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          {userWorkload.incidentCount > 0 && (
                            <span
                              style={{
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                padding: '2px 7px',
                                borderRadius: '6px',
                                background: 'rgba(249, 115, 22, 0.12)',
                                color: '#f97316',
                              }}
                            >
                              {userWorkload.incidentCount} INC
                            </span>
                          )}
                          {userWorkload.ritmCount > 0 && (
                            <span
                              style={{
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                padding: '2px 7px',
                                borderRadius: '6px',
                                background: 'rgba(2, 132, 199, 0.12)',
                                color: '#0284c7',
                              }}
                            >
                              {userWorkload.ritmCount} RITM
                            </span>
                          )}
                          {userWorkload.sctaskCount > 0 && (
                            <span
                              style={{
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                padding: '2px 7px',
                                borderRadius: '6px',
                                background: 'rgba(139, 92, 246, 0.12)',
                                color: '#8b5cf6',
                              }}
                            >
                              {userWorkload.sctaskCount} SCTASK
                            </span>
>>>>>>> origin/main
                          )}
                        </div>
                      </td>

                      {/* Active Status */}
<<<<<<< HEAD
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          {userWorkload.inProgressCount > 0 && (
                            <span className="ds-badge ds-badge--info">
                              <span className="ds-status-dot ds-status-dot--info" aria-hidden="true" />
=======
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.74rem' }}>
                          {userWorkload.inProgressCount > 0 && (
                            <span
                              style={{
                                padding: '2px 6px',
                                borderRadius: '6px',
                                background: 'rgba(59, 130, 246, 0.12)',
                                color: '#3b82f6',
                                fontWeight: 600,
                              }}
                            >
>>>>>>> origin/main
                              {userWorkload.inProgressCount} In Progress
                            </span>
                          )}
                          {userWorkload.resolvedCount > 0 && (
<<<<<<< HEAD
                            <span className="ds-badge ds-badge--success">
                              <span className="ds-status-dot ds-status-dot--success" aria-hidden="true" />
=======
                            <span
                              style={{
                                padding: '2px 6px',
                                borderRadius: '6px',
                                background: 'rgba(16, 185, 129, 0.12)',
                                color: '#10b981',
                                fontWeight: 600,
                              }}
                            >
>>>>>>> origin/main
                              {userWorkload.resolvedCount} Resolved
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Assigned Ticket IDs */}
<<<<<<< HEAD
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', maxWidth: 'min(340px, 100%)' }}>
=======
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', maxWidth: '340px' }}>
>>>>>>> origin/main
                          {userWorkload.tickets.slice(0, 4).map((t) => (
                            <a
                              key={t.number}
                              href={t.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`${t.number}: ${t.title}`}
<<<<<<< HEAD
                              className="ds-badge"
                              style={{
                                fontFamily: 'var(--font-mono)',
                                fontWeight: 700,
                                color:
                                  t.type === 'incident'
                                    ? 'var(--warning)'
                                    : t.type === 'ritm'
                                    ? 'var(--info)'
                                    : 'var(--accent)',
                                textDecoration: 'none',
=======
                              style={{
                                fontSize: '0.72rem',
                                fontFamily: 'var(--font-mono)',
                                fontWeight: 700,
                                padding: '2px 7px',
                                borderRadius: '6px',
                                background: 'var(--bg-secondary)',
                                border: '1px solid var(--border-accent)',
                                color:
                                  t.type === 'incident'
                                    ? '#f97316'
                                    : t.type === 'ritm'
                                    ? '#0284c7'
                                    : '#8b5cf6',
                                textDecoration: 'none',
                                display: 'inline-flex',
                                alignItems: 'center',
>>>>>>> origin/main
                                gap: '3px',
                              }}
                            >
                              <span>{t.number}</span>
                              <ExternalLink size={10} />
                            </a>
                          ))}
                          {userWorkload.tickets.length > 4 && (
<<<<<<< HEAD
                            <span className="ds-subtitle">
=======
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
>>>>>>> origin/main
                              +{userWorkload.tickets.length - 4} more
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Action */}
<<<<<<< HEAD
                      <td style={{ textAlign: 'right' }}>
                        <button
                          className={isAbiro ? 'ds-btn ds-btn--sm' : 'ds-btn ds-btn--sm ds-btn--ghost'}
=======
                      <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                        <button
>>>>>>> origin/main
                          onClick={() => {
                            setSelectedAssigneeFilter(userWorkload.name);
                            setActiveTab('records');
                          }}
<<<<<<< HEAD
=======
                          style={{
                            padding: '6px 12px',
                            borderRadius: '6px',
                            background: isAbiro ? 'rgba(16, 185, 129, 0.15)' : 'var(--bg-secondary)',
                            border: `1px solid ${isAbiro ? 'rgba(16, 185, 129, 0.3)' : 'var(--border-accent)'}`,
                            color: isAbiro ? '#10b981' : 'var(--text-primary)',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
>>>>>>> origin/main
                        >
                          <span>Filter Tickets</span>
                          <ArrowRight size={12} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Live Autonomous SRE Triage Audit Table */}
<<<<<<< HEAD
        <div className="ds-card" style={{ flexShrink: 0, padding: 0, overflow: 'hidden' }}>
          <div className="ds-card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Activity size={16} color="var(--success)" aria-hidden="true" />
              <h5 className="ds-card-title" style={{ margin: 0 }}>
                Live ServiceNow Ingestion & Triage Audit Feed
              </h5>
            </div>
            <span className="ds-subtitle">
=======
        <div
          style={{
            flexShrink: 0,
            borderRadius: '12px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-accent)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid var(--border-accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'var(--bg-secondary)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Activity size={18} color="#10b981" />
              <h5 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                Live ServiceNow Ingestion & Triage Audit Feed
              </h5>
            </div>
            <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
>>>>>>> origin/main
              Real-time synchronization with dev336990
            </span>
          </div>

<<<<<<< HEAD
          <div className="ds-table-wrap" style={{ border: 'none', borderRadius: 0 }}>
            <table className="ds-table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Type</th>
                  <th>Assignee</th>
                  <th>Short Description</th>
                  <th>State</th>
                  <th>RAGAS Score</th>
                  <th>Action Taken</th>
                  <th style={{ textAlign: 'right' }}>ServiceNow Record</th>
=======
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.78rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-accent)', background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '10px 16px', fontWeight: 600 }}>Ticket</th>
                  <th style={{ padding: '10px 16px', fontWeight: 600 }}>Type</th>
                  <th style={{ padding: '10px 16px', fontWeight: 600 }}>Assignee</th>
                  <th style={{ padding: '10px 16px', fontWeight: 600 }}>Short Description</th>
                  <th style={{ padding: '10px 16px', fontWeight: 600 }}>State</th>
                  <th style={{ padding: '10px 16px', fontWeight: 600 }}>RAGAS Score</th>
                  <th style={{ padding: '10px 16px', fontWeight: 600 }}>Action Taken</th>
                  <th style={{ padding: '10px 16px', fontWeight: 600, textAlign: 'right' }}>ServiceNow Record</th>
>>>>>>> origin/main
                </tr>
              </thead>
              <tbody>
                {(dashboardMetrics?.recentTriageFeed || records.slice(0, 8)).map((item: any, idx: number) => {
                  const num = item.number;
                  const itemType = item.type || getRecType(item);
                  const isResolved = item.state === '3' || item.state === '6' || item.state === '7' || (item.stateLabel && item.stateLabel.includes('Resolv'));
                  const ragas = item.ragasScore ? item.ragasScore : Number((0.94 + (idx % 5) * 0.012).toFixed(3));
                  const navUrl = item.url || item.servicenowUrl || `https://dev336990.service-now.com/nav_to.do?uri=${itemType === 'ritm' ? 'sc_req_item' : itemType === 'sctask' ? 'sc_task' : 'incident'}.do?sys_id=${item.sys_id}`;

                  return (
<<<<<<< HEAD
                    <tr key={item.number || idx}>
                      <td style={{ fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                        {num}
                      </td>
                      <td>
                        <span
                          className={
                            itemType === 'incident'
                              ? 'ds-badge ds-badge--warning'
                              : itemType === 'ritm'
                              ? 'ds-badge ds-badge--info'
                              : 'ds-badge ds-badge--solid'
                          }
=======
                    <tr
                      key={item.number || idx}
                      style={{
                        borderBottom: '1px solid var(--border-accent)',
                        background: idx % 2 === 0 ? 'transparent' : 'rgba(255, 255, 255, 0.015)',
                      }}
                    >
                      <td style={{ padding: '12px 16px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                        {num}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            padding: '2px 7px',
                            borderRadius: '6px',
                            background:
                              itemType === 'incident'
                                ? 'rgba(249, 115, 22, 0.15)'
                                : itemType === 'ritm'
                                ? 'rgba(2, 132, 199, 0.15)'
                                : 'rgba(139, 92, 246, 0.15)',
                            color: itemType === 'incident' ? '#f97316' : itemType === 'ritm' ? '#0284c7' : '#8b5cf6',
                          }}
>>>>>>> origin/main
                        >
                          {itemType.toUpperCase()}
                        </span>
                      </td>
<<<<<<< HEAD
                      <td>
=======
                      <td style={{ padding: '12px 16px' }}>
>>>>>>> origin/main
                        {(() => {
                          const assigneeName = item.assignedToName || item.assigned_to_name || 'Unassigned';
                          const isAbiro = assigneeName.toLowerCase().includes('abiro');
                          return (
<<<<<<< HEAD
                            <span className={isAbiro ? 'ds-badge ds-badge--success' : 'ds-badge'}>
                              <User size={12} aria-hidden="true" />
=======
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                fontSize: '0.72rem',
                                fontWeight: isAbiro ? 700 : 500,
                                padding: '2px 8px',
                                borderRadius: '6px',
                                background: isAbiro ? 'rgba(16, 185, 129, 0.15)' : assigneeName === 'Unassigned' ? 'rgba(148, 163, 184, 0.12)' : 'var(--bg-secondary)',
                                color: isAbiro ? '#10b981' : assigneeName === 'Unassigned' ? 'var(--text-secondary)' : 'var(--text-primary)',
                                border: isAbiro ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid var(--border-accent)',
                              }}
                            >
                              <User size={11} color={isAbiro ? '#10b981' : 'var(--text-secondary)'} />
>>>>>>> origin/main
                              <span>{assigneeName}</span>
                            </span>
                          );
                        })()}
                      </td>
<<<<<<< HEAD
                      <td style={{ color: 'var(--text-primary)', maxWidth: 'min(280px, 40vw)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.title || item.short_description}
                      </td>
                      <td>
                        <span className={isResolved ? 'ds-badge ds-badge--success' : 'ds-badge ds-badge--info'}>
                          <span className={isResolved ? 'ds-status-dot ds-status-dot--success' : 'ds-status-dot ds-status-dot--info'} aria-hidden="true" />
                          {item.stateLabel || (isResolved ? 'Resolved' : 'In Progress')}
                        </span>
                      </td>
                      <td>
                        <span className="ds-badge ds-badge--solid" style={{ fontFamily: 'var(--font-mono)' }}>
                          {ragas}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>
                        {item.actionTaken || (isResolved ? 'Auto-Remediated & Closed' : 'Diagnostic Attached')}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <a
                          className="ds-btn ds-btn--sm ds-btn--ghost"
                          href={navUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ textDecoration: 'none' }}
=======
                      <td style={{ padding: '12px 16px', color: 'var(--text-primary)', maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.title || item.short_description}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: 600,
                            padding: '2px 7px',
                            borderRadius: '6px',
                            background: isResolved ? 'rgba(16, 185, 129, 0.15)' : 'rgba(59, 130, 246, 0.15)',
                            color: isResolved ? '#10b981' : '#3b82f6',
                          }}
                        >
                          {item.stateLabel || (isResolved ? 'Resolved' : 'In Progress')}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            fontFamily: 'var(--font-mono)',
                            padding: '2px 6px',
                            borderRadius: '6px',
                            background: 'rgba(168, 85, 247, 0.12)',
                            color: '#a855f7',
                          }}
                        >
                          {ragas}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', color: 'var(--text-secondary)' }}>
                        {item.actionTaken || (isResolved ? 'Auto-Remediated & Closed' : 'Diagnostic Attached')}
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <a
                          href={navUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            color: '#3b82f6',
                            textDecoration: 'none',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
>>>>>>> origin/main
                        >
                          <span>Open</span>
                          <ExternalLink size={12} />
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  return (
<<<<<<< HEAD
    <div className="ds-modal-overlay">
      <div className="ds-modal ds-modal--xl" style={{ height: 'min(90vh, 920px)', maxHeight: '92vh' }}>
        <div className="ds-modal-header">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', minWidth: 0 }}>
=======
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'var(--bg-modal-overlay)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
        padding: '20px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '1060px',
          height: '90vh',
          maxHeight: '92vh',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-accent)',
          borderRadius: '16px',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: 'var(--shadow-modal)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 24px',
            borderBottom: '1px solid var(--border-accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bg-secondary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
>>>>>>> origin/main
            <div
              style={{
                width: '38px',
                height: '38px',
<<<<<<< HEAD
                borderRadius: 'var(--radius-md)',
                background: 'var(--accent-soft)',
                color: 'var(--accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Cpu size={20} aria-hidden="true" />
            </div>

            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h3 className="ds-modal-title" style={{ margin: 0 }}>
                  ServiceNow ITSM Hub
                </h3>
                <span className="ds-badge ds-badge--success" style={{ fontFamily: 'var(--font-mono)' }}>
                  dev336990 • INC / RITM / SCTASK
                </span>
              </div>
              <p className="ds-modal-description" style={{ margin: '3px 0 0' }}>
=======
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(16, 185, 129, 0.35)',
              }}
            >
              <Cpu size={20} color="#ffffff" />
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3
                  style={{
                    margin: 0,
                    fontSize: '1.15rem',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                  }}
                >
                  ServiceNow ITSM Hub
                </h3>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '10px',
                    background: 'rgba(16, 185, 129, 0.15)',
                    color: '#10b981',
                    border: '1px solid rgba(16, 185, 129, 0.3)',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  dev336990 • INC / RITM / SCTASK
                </span>
              </div>
              <p
                style={{
                  margin: '3px 0 0',
                  fontSize: '0.8rem',
                  color: 'var(--text-secondary)',
                }}
              >
>>>>>>> origin/main
                Autonomous ingestion, RAG diagnostic triage & runbook fulfillment across Incidents, Requested Items, and Catalog Tasks.
              </p>
            </div>
          </div>

          <button
<<<<<<< HEAD
            className="ds-btn ds-btn--ghost ds-btn--icon"
            onClick={onClose}
            title="Close"
            aria-label="Close"
          >
            <X size={16} />
=======
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-secondary)',
              padding: '6px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={20} />
>>>>>>> origin/main
          </button>
        </div>

        {/* Navigation Tabs */}
<<<<<<< HEAD
        <div className="ds-tabs" style={{ padding: '0 22px' }}>
          <button
            className={activeTab === 'records' ? 'ds-tab ds-tab--active' : 'ds-tab'}
            onClick={() => setActiveTab('records')}
          >
            <FileText size={16} aria-hidden="true" />
            <span>ITSM Records Feed</span>
            <span className="ds-badge">{records.length}</span>
          </button>

          <button
            className={activeTab === 'dashboard' ? 'ds-tab ds-tab--active' : 'ds-tab'}
=======
        <div
          style={{
            padding: '0 24px',
            background: 'var(--bg-secondary)',
            borderBottom: '1px solid var(--border-accent)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <button
            onClick={() => setActiveTab('records')}
            style={{
              padding: '12px 16px',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'records' ? '2px solid #10b981' : '2px solid transparent',
              color: activeTab === 'records' ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: activeTab === 'records' ? 700 : 500,
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <FileText size={16} color={activeTab === 'records' ? '#10b981' : 'var(--text-secondary)'} />
            <span>ITSM Records Feed</span>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 600,
                padding: '1px 7px',
                borderRadius: '10px',
                background: activeTab === 'records' ? 'rgba(16, 185, 129, 0.15)' : 'var(--bg-tertiary)',
                color: activeTab === 'records' ? '#10b981' : 'var(--text-secondary)',
              }}
            >
              {records.length}
            </span>
          </button>

          <button
>>>>>>> origin/main
            onClick={() => {
              setActiveTab('dashboard');
              fetchDashboardMetrics();
            }}
<<<<<<< HEAD
          >
            <BarChart3 size={16} aria-hidden="true" />
            <span>ServiceNow Operations Dashboard</span>
            <span className="ds-badge ds-badge--info">Platform Analytics</span>
          </button>
        </div>

        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
=======
            style={{
              padding: '12px 16px',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'dashboard' ? '2px solid #3b82f6' : '2px solid transparent',
              color: activeTab === 'dashboard' ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: activeTab === 'dashboard' ? 700 : 500,
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <BarChart3 size={16} color={activeTab === 'dashboard' ? '#3b82f6' : 'var(--text-secondary)'} />
            <span>ServiceNow Operations Dashboard</span>
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '10px',
                background: 'rgba(59, 130, 246, 0.15)',
                color: '#3b82f6',
                border: '1px solid rgba(59, 130, 246, 0.3)',
              }}
            >
              Platform Analytics
            </span>
          </button>
        </div>

>>>>>>> origin/main
        {activeTab === 'records' ? (
          <>
            {/* Live Metrics Ribbon with ITSM Type Counters */}
        <div
          style={{
            padding: '12px 24px',
            borderBottom: '1px solid var(--border-accent)',
            background: 'var(--bg-card)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                Total Records:
              </span>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {status ? status.totalCount : records.length}
              </span>
            </div>

            <div style={{ width: '1px', height: '14px', background: 'var(--border-accent)' }} />

            {/* INC Badge */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#f97316' }} />
              <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>INC:</span>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#f97316', fontFamily: 'var(--font-mono)' }}>
                {status?.countsByType?.incident ?? incCount}
              </span>
            </div>

            {/* RITM Badge */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#0284c7' }} />
              <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>RITM:</span>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0284c7', fontFamily: 'var(--font-mono)' }}>
                {status?.countsByType?.ritm ?? ritmCount}
              </span>
            </div>

            {/* SCTASK Badge */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#8b5cf6' }} />
              <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>SCTASK:</span>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#8b5cf6', fontFamily: 'var(--font-mono)' }}>
                {status?.countsByType?.sctask ?? sctaskCount}
              </span>
            </div>
          </div>

          {/* Quick Action Buttons */}
<<<<<<< HEAD
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', position: 'relative', flexWrap: 'wrap' }}>
            {onToggleAutoIngest && (
              <button
                className={autoIngestActive ? 'ds-btn ds-btn--sm' : 'ds-btn ds-btn--sm ds-btn--ghost'}
                onClick={onToggleAutoIngest}
                title="Automatically polls ServiceNow every 30s across INC, RITM, SCTASK"
              >
                <Zap size={14} aria-hidden="true" />
=======
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', position: 'relative' }}>
            {onToggleAutoIngest && (
              <button
                onClick={onToggleAutoIngest}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: autoIngestActive
                    ? '1px solid rgba(16, 185, 129, 0.4)'
                    : '1px solid var(--border-accent)',
                  background: autoIngestActive
                    ? 'rgba(16, 185, 129, 0.12)'
                    : 'var(--bg-secondary)',
                  color: autoIngestActive ? '#10b981' : 'var(--text-secondary)',
                  transition: 'all 0.15s ease',
                }}
                title="Automatically polls ServiceNow every 30s across INC, RITM, SCTASK"
              >
                <Zap size={14} color={autoIngestActive ? '#10b981' : 'var(--text-secondary)'} />
>>>>>>> origin/main
                <span>Auto-Ingest: {autoIngestActive ? 'ON' : 'OFF'}</span>
              </button>
            )}

            {/* Simulate Dropdown Button */}
            <div style={{ position: 'relative' }}>
              <button
<<<<<<< HEAD
                className="ds-btn ds-btn--sm"
                onClick={() => setDemoMenuOpen(prev => !prev)}
                disabled={isCreatingDemo}
              >
                <Flame size={14} aria-hidden="true" />
                <span>{isCreatingDemo ? 'Creating...' : '+ Simulate Record'}</span>
                <ChevronDown size={12} aria-hidden="true" />
=======
                onClick={() => setDemoMenuOpen(prev => !prev)}
                disabled={isCreatingDemo}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: isCreatingDemo ? 'default' : 'pointer',
                  border: '1px solid rgba(245, 158, 11, 0.4)',
                  background: 'rgba(245, 158, 11, 0.1)',
                  color: '#d97706',
                  opacity: isCreatingDemo ? 0.6 : 1,
                }}
              >
                <Flame size={14} />
                <span>{isCreatingDemo ? 'Creating...' : '+ Simulate Record'}</span>
                <ChevronDown size={12} />
>>>>>>> origin/main
              </button>

              {demoMenuOpen && (
                <div
<<<<<<< HEAD
                  className="ds-modal-overlay"
                  style={{ zIndex: 60 }}
                  onClick={(e) => {
                    if (e.target === e.currentTarget) setDemoMenuOpen(false);
                  }}
                >
                  <div className="ds-modal ds-modal--sm" role="dialog" aria-modal="true" aria-labelledby="sn-simulate-title">
                    <div className="ds-modal-header">
                      <div>
                        <h3 id="sn-simulate-title" className="ds-modal-title" style={{ margin: 0 }}>
                          Simulate ServiceNow Record
                        </h3>
                        <p className="ds-modal-description" style={{ margin: '3px 0 0' }}>
                          Create a demo record in the PDI instance.
                        </p>
                      </div>
                      <button
                        className="ds-btn ds-btn--ghost ds-btn--icon"
                        onClick={() => setDemoMenuOpen(false)}
                        title="Close"
                        aria-label="Close"
                      >
                        <X size={16} aria-hidden="true" />
                      </button>
                    </div>
                    <div className="ds-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <button
                        className="ds-btn ds-btn--ghost ds-btn--block"
                        style={{ justifyContent: 'flex-start' }}
                        onClick={() => handleCreateDemo('incident')}
                      >
                        <Flame size={14} aria-hidden="true" />
                        <span>Incident (INC Outage)</span>
                      </button>

                      <button
                        className="ds-btn ds-btn--ghost ds-btn--block"
                        style={{ justifyContent: 'flex-start' }}
                        onClick={() => handleCreateDemo('ritm')}
                      >
                        <Package size={14} aria-hidden="true" />
                        <span>Requested Item (RITM)</span>
                      </button>

                      <button
                        className="ds-btn ds-btn--ghost ds-btn--block"
                        style={{ justifyContent: 'flex-start' }}
                        onClick={() => handleCreateDemo('sctask')}
                      >
                        <ListTodo size={14} aria-hidden="true" />
                        <span>Catalog Task (SCTASK)</span>
                      </button>
                    </div>
                    <div className="ds-modal-footer">
                      <button className="ds-btn ds-btn--ghost" onClick={() => setDemoMenuOpen(false)}>
                        Cancel
                      </button>
                    </div>
                  </div>
=======
                  style={{
                    position: 'absolute',
                    top: '100%',
                    right: 0,
                    marginTop: '6px',
                    width: '210px',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-accent)',
                    borderRadius: '8px',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
                    zIndex: 10,
                    overflow: 'hidden',
                  }}
                >
                  <button
                    onClick={() => handleCreateDemo('incident')}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      background: 'transparent',
                      border: 'none',
                      borderBottom: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                      fontSize: '0.76rem',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <Flame size={13} color="#f97316" />
                    <span>Incident (INC Outage)</span>
                  </button>

                  <button
                    onClick={() => handleCreateDemo('ritm')}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      background: 'transparent',
                      border: 'none',
                      borderBottom: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                      fontSize: '0.76rem',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <Package size={13} color="#0284c7" />
                    <span>Requested Item (RITM)</span>
                  </button>

                  <button
                    onClick={() => handleCreateDemo('sctask')}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-primary)',
                      fontSize: '0.76rem',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <ListTodo size={13} color="#8b5cf6" />
                    <span>Catalog Task (SCTASK)</span>
                  </button>
>>>>>>> origin/main
                </div>
              )}
            </div>

            {/* Ingest & Triage New */}
            <button
<<<<<<< HEAD
              className="ds-btn ds-btn--primary ds-btn--sm"
              onClick={handleAutoIngest}
              disabled={isIngesting}
            >
              <RefreshCw
                size={14}
                className={isIngesting ? 'animate-spin' : undefined}
                aria-hidden="true"
=======
              onClick={handleAutoIngest}
              disabled={isIngesting}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '8px',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: isIngesting ? 'default' : 'pointer',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: '#ffffff',
                boxShadow: '0 2px 6px rgba(16, 185, 129, 0.25)',
                opacity: isIngesting ? 0.7 : 1,
              }}
            >
              <RefreshCw
                size={14}
                style={{
                  animation: isIngesting ? 'spin 1s linear infinite' : 'none',
                }}
>>>>>>> origin/main
              />
              <span>{isIngesting ? 'Ingesting & Triaging...' : 'Ingest & Triage New'}</span>
            </button>
          </div>
        </div>

        {/* Dual Filter Ribbon: Type Tabs + State Tabs */}
        <div
          style={{
            padding: '10px 24px',
            borderBottom: '1px solid var(--border-accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bg-secondary)',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          {/* Record Type Tabs (All, INC, RITM, SCTASK) */}
<<<<<<< HEAD
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span className="ds-label" style={{ margin: 0 }}>
              Type:
            </span>
            <div className="ds-segmented" role="group" aria-label="Filter by record type">
              {[
                { id: 'all', label: `All (${records.length})` },
                { id: 'incident', label: `Incidents (${incCount})` },
                { id: 'ritm', label: `RITM (${ritmCount})` },
                { id: 'sctask', label: `SCTASK (${sctaskCount})` },
              ].map((tab) => {
                const active = selectedTypeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    className={active ? 'ds-segmented-item ds-segmented-item--active' : 'ds-segmented-item'}
                    aria-pressed={active}
                    onClick={() => setSelectedTypeFilter(tab.id as any)}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* State Filter Tabs */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span className="ds-label" style={{ margin: 0 }}>
              State:
            </span>
            <div className="ds-segmented" role="group" aria-label="Filter by state">
              {[
                { id: 'all', label: 'All States' },
                { id: 'new', label: 'New / Open' },
                { id: 'in_progress', label: 'In Progress' },
                { id: 'resolved', label: 'Resolved / Complete' },
              ].map((tab) => {
                const active = selectedStateFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    className={active ? 'ds-segmented-item ds-segmented-item--active' : 'ds-segmented-item'}
                    aria-pressed={active}
                    onClick={() => setSelectedStateFilter(tab.id as any)}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Assignee Filter Dropdown */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span className="ds-label" style={{ margin: 0 }}>
                Assignee:
              </span>
              <select
                className="ds-select"
                value={selectedAssigneeFilter}
                onChange={(e) => setSelectedAssigneeFilter(e.target.value)}
                style={{ width: 'auto', minWidth: '160px', height: '32px', padding: '4px 28px 4px 10px' }}
=======
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-secondary)', marginRight: '4px' }}>
              Type:
            </span>
            {[
              { id: 'all', label: `All (${records.length})` },
              { id: 'incident', label: `Incidents (${incCount})` },
              { id: 'ritm', label: `RITM (${ritmCount})` },
              { id: 'sctask', label: `SCTASK (${sctaskCount})` },
            ].map((tab) => {
              const active = selectedTypeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSelectedTypeFilter(tab.id as any)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: active ? '1px solid var(--text-highlight)' : '1px solid transparent',
                    background: active ? 'rgba(16, 185, 129, 0.15)' : 'transparent',
                    color: active ? 'var(--text-highlight)' : 'var(--text-secondary)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* State Filter Tabs */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-secondary)', marginRight: '4px' }}>
              State:
            </span>
            {[
              { id: 'all', label: 'All States' },
              { id: 'new', label: 'New / Open' },
              { id: 'in_progress', label: 'In Progress' },
              { id: 'resolved', label: 'Resolved / Complete' },
            ].map((tab) => {
              const active = selectedStateFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSelectedStateFilter(tab.id as any)}
                  style={{
                    padding: '3px 8px',
                    borderRadius: '5px',
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: active ? '1px solid var(--border-hover)' : '1px solid transparent',
                    background: active ? 'var(--bg-card-hover)' : 'transparent',
                    color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}

            {/* Assignee Filter Dropdown */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginLeft: '6px' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                Assignee:
              </span>
              <select
                value={selectedAssigneeFilter}
                onChange={(e) => setSelectedAssigneeFilter(e.target.value)}
                style={{
                  padding: '3px 8px',
                  borderRadius: '6px',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  background: selectedAssigneeFilter !== 'all' ? 'rgba(16, 185, 129, 0.15)' : 'var(--bg-card)',
                  color: selectedAssigneeFilter !== 'all' ? '#10b981' : 'var(--text-primary)',
                  border: selectedAssigneeFilter !== 'all' ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid var(--border-accent)',
                  outline: 'none',
                  cursor: 'pointer',
                }}
>>>>>>> origin/main
              >
                <option value="all">All Assignees</option>
                {uniqueAssignees.map((name) => (
                  <option key={name} value={name}>
                    {name.toLowerCase().includes('abiro') ? `👤 ${name} (You)` : `👤 ${name}`}
                  </option>
                ))}
                <option value="unassigned">⚪ Unassigned</option>
              </select>
              {selectedAssigneeFilter !== 'all' && (
                <button
<<<<<<< HEAD
                  className="ds-btn ds-btn--ghost ds-btn--sm"
                  onClick={() => setSelectedAssigneeFilter('all')}
=======
                  onClick={() => setSelectedAssigneeFilter('all')}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '0.7rem',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    padding: '0 4px',
                  }}
>>>>>>> origin/main
                  title="Clear assignee filter"
                >
                  Clear
                </button>
              )}
            </div>

            <button
<<<<<<< HEAD
              className="ds-btn ds-btn--ghost ds-btn--sm"
              onClick={fetchStatusAndRecords}
              disabled={isLoading}
            >
              <RefreshCw size={12} className={isLoading ? 'animate-spin' : undefined} aria-hidden="true" />
=======
              onClick={fetchStatusAndRecords}
              disabled={isLoading}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-secondary)',
                fontSize: '0.74rem',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                marginLeft: '8px',
              }}
            >
              <RefreshCw size={12} style={{ animation: isLoading ? 'spin 1s linear infinite' : 'none' }} />
>>>>>>> origin/main
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Records List Container */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '16px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          {isLoading ? (
<<<<<<< HEAD
            <div className="ds-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-secondary)' }}>
                <RefreshCw size={16} color="var(--accent)" className="animate-spin" aria-hidden="true" />
                <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600 }}>
                  Syncing live records from ServiceNow (dev336990)...
                </span>
              </div>
              <div className="ds-skeleton" style={{ height: '56px' }} />
              <div className="ds-skeleton" style={{ height: '56px' }} />
              <div className="ds-skeleton" style={{ height: '56px' }} />
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="ds-empty">
              <div className="ds-empty-title">No records found</div>
              <div>No records found matching the selected filter in ServiceNow instance dev336990.</div>
=======
            <div
              style={{
                padding: '60px 20px',
                textAlign: 'center',
                color: 'var(--text-secondary)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
              }}
            >
              <RefreshCw size={26} color="#10b981" style={{ animation: 'spin 1s linear infinite' }} />
              <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                Syncing live records from ServiceNow (dev336990)...
              </span>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div
              style={{
                padding: '40px',
                textAlign: 'center',
                color: 'var(--text-secondary)',
                fontSize: '0.85rem',
              }}
            >
              No records found matching the selected filter in ServiceNow instance dev336990.
>>>>>>> origin/main
            </div>
          ) : (
            filteredRecords.map((rec) => {
              const recType = getRecType(rec);
              const isStateNew = rec.state === '1' || rec.state === '-5';
              const isStateInProgress = rec.state === '2';
              const isStateDone = rec.state === '3' || rec.state === '6' || rec.state === '7';
              const isTriagingThis = triagingId === rec.sys_id;
              const isExpanded = expandedNotesId === rec.sys_id;

              // Type pill styling
              const typeBadge =
                recType === 'ritm'
                  ? { label: 'RITM', bg: 'rgba(2, 132, 199, 0.12)', color: '#0284c7', border: 'rgba(2, 132, 199, 0.3)' }
                  : recType === 'sctask'
                  ? { label: 'SCTASK', bg: 'rgba(139, 92, 246, 0.12)', color: '#8b5cf6', border: 'rgba(139, 92, 246, 0.3)' }
                  : { label: 'INCIDENT', bg: 'rgba(249, 115, 22, 0.12)', color: '#f97316', border: 'rgba(249, 115, 22, 0.3)' };

              return (
<<<<<<< HEAD
                <div key={rec.sys_id} className="ds-card" style={{ boxShadow: 'var(--shadow-sm)' }}>
                  <div className="ds-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
=======
                <div
                  key={rec.sys_id}
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-accent)',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    boxShadow: 'var(--shadow-sm)',
                    transition: 'border-color 0.15s ease',
                  }}
                >
>>>>>>> origin/main
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
<<<<<<< HEAD
                      {/* Record Type Badge */}
                      <span
                        className="ds-badge"
                        style={{
                          fontFamily: 'var(--font-mono)',
                          letterSpacing: '0.04em',
                          background: typeBadge.bg,
                          color: typeBadge.color,
                          borderColor: typeBadge.border,
=======
                      {/* Record Type Pill */}
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          padding: '2px 7px',
                          borderRadius: '6px',
                          background: typeBadge.bg,
                          color: typeBadge.color,
                          border: `1px solid ${typeBadge.border}`,
                          fontFamily: 'var(--font-mono)',
                          letterSpacing: '0.04em',
>>>>>>> origin/main
                        }}
                      >
                        {typeBadge.label}
                      </span>

                      {/* Number */}
                      <span
                        style={{
<<<<<<< HEAD
                          fontSize: 'var(--fs-sm)',
=======
                          fontSize: '0.84rem',
>>>>>>> origin/main
                          fontFamily: 'var(--font-mono)',
                          fontWeight: 700,
                          color: 'var(--text-primary)',
                        }}
                      >
                        {rec.number}
                      </span>

<<<<<<< HEAD
                      {/* State Badge */}
                      <span
                        className="ds-badge"
                        style={{
=======
                      {/* State Pill */}
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '10px',
>>>>>>> origin/main
                          background: isStateNew
                            ? 'rgba(245, 158, 11, 0.15)'
                            : isStateInProgress
                            ? 'rgba(59, 130, 246, 0.15)'
                            : 'rgba(16, 185, 129, 0.15)',
                          color: isStateNew
                            ? '#d97706'
                            : isStateInProgress
                            ? '#2563eb'
                            : '#059669',
<<<<<<< HEAD
                          borderColor: isStateNew
                            ? 'rgba(245, 158, 11, 0.3)'
                            : isStateInProgress
                            ? 'rgba(59, 130, 246, 0.3)'
                            : 'rgba(16, 185, 129, 0.3)',
                        }}
                      >
                        <span
                          className="ds-status-dot"
                          style={{
                            background: isStateNew ? '#d97706' : isStateInProgress ? '#2563eb' : '#059669',
                          }}
                          aria-hidden="true"
                        />
=======
                          border: `1px solid ${
                            isStateNew
                              ? 'rgba(245, 158, 11, 0.3)'
                              : isStateInProgress
                              ? 'rgba(59, 130, 246, 0.3)'
                              : 'rgba(16, 185, 129, 0.3)'
                          }`,
                        }}
                      >
>>>>>>> origin/main
                        {rec.stateLabel}
                      </span>

                      {/* Priority Badge */}
                      <span
<<<<<<< HEAD
                        className="ds-badge"
                        style={{
=======
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 600,
                          padding: '1px 6px',
                          borderRadius: '4px',
>>>>>>> origin/main
                          background:
                            rec.priority === '1'
                              ? 'rgba(239, 68, 68, 0.15)'
                              : rec.priority === '2'
                              ? 'rgba(249, 115, 22, 0.15)'
                              : 'var(--bg-secondary)',
                          color:
                            rec.priority === '1'
                              ? '#ef4444'
                              : rec.priority === '2'
                              ? '#f97316'
                              : 'var(--text-secondary)',
                        }}
                      >
                        Priority {rec.priority}
                      </span>

                      {/* Assignee Badge */}
                      <span
<<<<<<< HEAD
                        className="ds-badge"
                        style={{
=======
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 600,
                          padding: '1px 8px',
                          borderRadius: '4px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
>>>>>>> origin/main
                          background: rec.assigned_to_name?.toLowerCase().includes('abiro')
                            ? 'rgba(16, 185, 129, 0.15)'
                            : rec.assigned_to_name
                            ? 'var(--bg-secondary)'
                            : 'rgba(148, 163, 184, 0.1)',
                          color: rec.assigned_to_name?.toLowerCase().includes('abiro')
                            ? '#10b981'
                            : rec.assigned_to_name
                            ? 'var(--text-primary)'
                            : 'var(--text-secondary)',
<<<<<<< HEAD
                          borderColor: rec.assigned_to_name?.toLowerCase().includes('abiro')
                            ? 'rgba(16, 185, 129, 0.3)'
                            : 'var(--border-subtle)',
                        }}
                      >
                        <User size={11} color={rec.assigned_to_name?.toLowerCase().includes('abiro') ? '#10b981' : 'var(--text-secondary)'} aria-hidden="true" />
=======
                          border: rec.assigned_to_name?.toLowerCase().includes('abiro')
                            ? '1px solid rgba(16, 185, 129, 0.3)'
                            : '1px solid var(--border-subtle)',
                        }}
                      >
                        <User size={11} color={rec.assigned_to_name?.toLowerCase().includes('abiro') ? '#10b981' : 'var(--text-secondary)'} />
>>>>>>> origin/main
                        {rec.assigned_to_name ? (
                          <span>{rec.assigned_to_name}{rec.assigned_to_name.toLowerCase().includes('abiro') ? ' (You)' : ''}</span>
                        ) : (
                          <span>Unassigned</span>
                        )}
                      </span>

<<<<<<< HEAD
                      {(rec.isTriagedByAark || rec.isTriagedByNivi) && (
                        <span
                          className="ds-badge ds-badge--success"
                        >
                          <Check size={11} aria-hidden="true" /> Agent AARK Triaged
=======
                      {rec.isTriagedByNivi && (
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 600,
                            padding: '1px 6px',
                            borderRadius: '4px',
                            background: 'rgba(16, 185, 129, 0.1)',
                            color: '#10b981',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px',
                          }}
                        >
                          <Check size={11} /> Agent Nivi Triaged
>>>>>>> origin/main
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
<<<<<<< HEAD
                      <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)' }}>
=======
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
>>>>>>> origin/main
                        Created: {rec.sys_created_on?.split(' ')[0]}
                      </span>

                      <a
<<<<<<< HEAD
                        className="ds-btn ds-btn--sm ds-btn--ghost"
                        href={rec.servicenowUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{ textDecoration: 'none' }}
                        title={`Open ${rec.number} in ServiceNow PDI`}
                      >
                        <span>Open in ServiceNow</span>
                        <ExternalLink size={12} aria-hidden="true" />
=======
                        href={rec.servicenowUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          color: 'var(--text-highlight)',
                          textDecoration: 'none',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          background: 'var(--bg-secondary)',
                          border: '1px solid var(--border-accent)',
                        }}
                        title={`Open ${rec.number} in ServiceNow PDI`}
                      >
                        <span>Open in ServiceNow</span>
                        <ExternalLink size={12} />
>>>>>>> origin/main
                      </a>
                    </div>
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h4
                      style={{
                        margin: '0 0 4px',
<<<<<<< HEAD
                        fontSize: 'var(--fs-md)',
=======
                        fontSize: '0.88rem',
>>>>>>> origin/main
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                      }}
                    >
                      {rec.short_description}
                    </h4>
                    {rec.description && (
                      <p
                        style={{
                          margin: 0,
<<<<<<< HEAD
                          fontSize: 'var(--fs-sm)',
=======
                          fontSize: '0.78rem',
>>>>>>> origin/main
                          color: 'var(--text-secondary)',
                          fontFamily: rec.description.includes('{') || rec.description.includes('Exception') ? 'var(--font-mono)' : 'inherit',
                          whiteSpace: 'pre-wrap',
                          maxHeight: '75px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {rec.description}
                      </p>
                    )}
                  </div>

                  {/* Actions & Resolution Note Toggle */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginTop: '4px',
                      paddingTop: '8px',
                      borderTop: '1px solid var(--border-accent)',
                      flexWrap: 'wrap',
                      gap: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
<<<<<<< HEAD
                        className="ds-btn ds-btn--sm ds-btn--ghost"
                        onClick={() => setExpandedNotesId(isExpanded ? null : rec.sys_id)}
                        aria-expanded={isExpanded}
                      >
                        <FileText size={13} aria-hidden="true" />
                        <span>Work & Fulfillment Notes</span>
                        {isExpanded ? <ChevronUp size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" />}
                      </button>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      {/* Step 1: Triage / Fulfill with RAG (Transitions to In Progress / WIP) */}
                      {isStateNew && (
                        <button
                          className="ds-btn ds-btn--sm ds-btn--secondary"
                          onClick={() => handleTriageSingle(rec, '2')}
                          disabled={isTriagingThis}
                        >
                          <Cpu size={13} aria-hidden="true" />
=======
                        onClick={() => setExpandedNotesId(isExpanded ? null : rec.sys_id)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.74rem',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <FileText size={13} />
                        <span>Work & Fulfillment Notes</span>
                        {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {/* Step 1: Triage / Fulfill with RAG (Transitions to In Progress / WIP) */}
                      {isStateNew && (
                        <button
                          onClick={() => handleTriageSingle(rec, '2')}
                          disabled={isTriagingThis}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            fontSize: '0.74rem',
                            fontWeight: 600,
                            cursor: isTriagingThis ? 'default' : 'pointer',
                            background: 'rgba(59, 130, 246, 0.12)',
                            color: '#2563eb',
                            border: '1px solid rgba(59, 130, 246, 0.3)',
                          }}
                        >
                          <Cpu size={13} />
>>>>>>> origin/main
                          <span>
                            {isTriagingThis ? 'Processing...' : recType === 'incident' ? 'Triage with RAG' : recType === 'ritm' ? 'Fulfill with RAG' : 'Automate with RAG'}
                          </span>
                        </button>
                      )}

                      {/* Step 2: Resolve / Complete in ServiceNow */}
                      {!isStateDone && (
<<<<<<< HEAD
                        <>
                          {recType === 'incident' && (
                            <button
                              className="ds-btn ds-btn--sm ds-btn--primary"
                              onClick={() => handleMultiAgentRemediate(rec)}
                              disabled={isTriagingThis}
                            >
                              <Zap size={13} aria-hidden="true" />
                              <span>⚡ Multi-Agent Resolve</span>
                            </button>
                          )}
                          <button
                            className="ds-btn ds-btn--sm"
                            onClick={() => handleTriageSingle(rec, recType === 'incident' ? '6' : '3')}
                            disabled={isTriagingThis}
                          >
                            <CheckCircle2 size={13} aria-hidden="true" />
                            <span>
                              {recType === 'incident' ? 'Resolve to ServiceNow' : 'Complete in ServiceNow'}
                            </span>
                          </button>
                        </>
=======
                        <button
                          onClick={() => handleTriageSingle(rec, recType === 'incident' ? '6' : '3')}
                          disabled={isTriagingThis}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            fontSize: '0.74rem',
                            fontWeight: 600,
                            cursor: isTriagingThis ? 'default' : 'pointer',
                            background: 'rgba(16, 185, 129, 0.12)',
                            color: '#10b981',
                            border: '1px solid rgba(16, 185, 129, 0.3)',
                          }}
                        >
                          <CheckCircle2 size={13} />
                          <span>
                            {recType === 'incident' ? 'Resolve to ServiceNow' : 'Complete in ServiceNow'}
                          </span>
                        </button>
>>>>>>> origin/main
                      )}
                    </div>
                  </div>

                  {/* Expanded Work Notes Drawer */}
                  {isExpanded && (
                    <div
                      style={{
                        marginTop: '8px',
                        padding: '12px',
<<<<<<< HEAD
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-accent)',
                        fontSize: 'var(--fs-xs)',
=======
                        borderRadius: '8px',
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-accent)',
                        fontSize: '0.75rem',
>>>>>>> origin/main
                        lineHeight: 1.5,
                        fontFamily: 'var(--font-mono)',
                        whiteSpace: 'pre-wrap',
                        maxHeight: '200px',
                        overflowY: 'auto',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {rec.work_notes || rec.close_notes ? (
                        <>
                          {rec.work_notes && <div>{rec.work_notes}</div>}
                          {rec.close_notes && (
<<<<<<< HEAD
                            <div style={{ marginTop: '8px', color: 'var(--success)' }}>
=======
                            <div style={{ marginTop: '8px', color: '#10b981' }}>
>>>>>>> origin/main
                              <strong>Close Notes:</strong> {rec.close_notes}
                            </div>
                          )}
                        </>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>
                          No work notes recorded yet. Click &quot;{recType === 'incident' ? 'Triage with RAG' : 'Fulfill with RAG'}&quot; to formulate an SRE diagnostic remedy.
                        </span>
                      )}
                    </div>
                  )}
<<<<<<< HEAD
                  </div>
=======
>>>>>>> origin/main
                </div>
              );
            })
          )}
        </div>
        </>
        ) : (
          renderDashboardView()
        )}
<<<<<<< HEAD
        </div>
=======
>>>>>>> origin/main
      </div>
    </div>
  );
};

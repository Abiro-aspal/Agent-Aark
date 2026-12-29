'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Flame,
  UserX,
  RefreshCw,
  Search,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  ArrowLeft,
  Calendar,
  Layers,
  CheckSquare,
  BarChart3,
  PieChart as PieChartIcon,
  ShieldAlert,
  SlidersHorizontal,
  Info,
  Server,
  User,
  Activity,
  FolderOpen,
  Cpu,
} from 'lucide-react';
import { OpenTelemetryView } from '@/components/dashboard/OpenTelemetryView';
import { MLflowView } from '@/components/dashboard/MLflowView';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip as RechartsTooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  DashboardKPIsResponse,
  DashboardSummaryResponse,
  UserSummaryRow,
  UserDrilldownResponse,
  UserRecordItem,
  ClosedRecordsResponse,
  ClosedUserRow,
} from '@/types/dashboard';

// Parses a dashboard API response; a 401 means the user is signed out.
async function readDashboardResponse<T extends { success: boolean; error?: string }>(
  res: Response
): Promise<T & { unauthorized?: boolean }> {
  if (res.status === 401) {
    return { success: false, unauthorized: true } as T & { unauthorized?: boolean };
  }
  return res.json();
}

// Helper for priority badges
function getPriorityBadge(priority: string) {
  const p = (priority || '').toLowerCase();
  if (p.includes('1') || p.includes('critical')) {
    return { className: 'badge-p1', label: 'P1 Critical' };
  }
  if (p.includes('2') || p.includes('high')) {
    return { className: 'badge-p2', label: 'P2 High' };
  }
  if (p.includes('3') || p.includes('moderate')) {
    return { className: 'badge-p3', label: 'P3 Moderate' };
  }
  if (p.includes('4') || p.includes('low')) {
    return { className: 'badge-p4', label: 'P4 Low' };
  }
  return { className: 'badge-p4', label: priority || 'P5 Planning' };
}

// Helper for state badges
function getStateBadge(state: string) {
  const s = (state || '').toLowerCase();
  if (s.includes('new')) {
    return 'ds-badge--info';
  }
  if (s.includes('in progress') || s.includes('work in progress')) {
    return 'ds-badge--warning';
  }
  if (s.includes('on hold') || s.includes('pending')) {
    return '';
  }
  if (s.includes('resolved') || s.includes('complete')) {
    return 'ds-badge--success';
  }
  return '';
}

export default function DashboardPage() {
  // Data states
  const [kpis, setKpis] = useState<DashboardKPIsResponse | null>(null);
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [closedData, setClosedData] = useState<ClosedRecordsResponse | null>(null);

  // Loading & Error states
  const [loadingKpis, setLoadingKpis] = useState(true);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [loadingClosed, setLoadingClosed] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string>('');

  // Auto-refresh state (every 60s)
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Tabs & Filters
  const [activeTab, setActiveTab] = useState<'incidents' | 'tasks'>('incidents');
  const [dashboardView, setDashboardView] = useState<'servicenow' | 'opentelemetry' | 'mlflow'>('servicenow');
  const [searchQuery, setSearchQuery] = useState('');
  const [closedRange, setClosedRange] = useState<'7d' | '30d' | 'all'>('30d');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const v = params.get('view');
      if (v === 'opentelemetry' || v === 'mlflow' || v === 'servicenow') {
        setDashboardView(v);
      }
    }
  }, []);

  // Drilldown states: userSysId -> { loading: boolean, records: UserRecordItem[], error?: string }
  const [expandedUser, setExpandedUser] = useState<string | null>(null);
  const [drilldownCache, setDrilldownCache] = useState<
    Record<string, { loading: boolean; records: UserRecordItem[]; error?: string }>
  >({});

  // Fetch all dashboard data
  const loadDashboardData = useCallback(async (force = false) => {
    setIsRefreshing(true);
    setErrorMessage(null);

    const refreshParam = force ? '?refresh=true' : '';
    let unauthorized = false;

    try {
      // 1. Fetch KPIs
      const kpisPromise = fetch(`/api/dashboard/kpis${refreshParam}`)
        .then(readDashboardResponse<DashboardKPIsResponse>)
        .then((data) => {
          if (data.success) {
            setKpis(data);
          } else if (data.unauthorized) {
            unauthorized = true;
          } else {
            console.error('[Dashboard KPIs Error]:', data.error);
          }
        })
        .catch((err) => console.error('[Dashboard KPIs Network Error]:', err))
        .finally(() => setLoadingKpis(false));

      // 2. Fetch Summary (Open per user)
      const summaryPromise = fetch(`/api/dashboard/summary${refreshParam}`)
        .then(readDashboardResponse<DashboardSummaryResponse>)
        .then((data) => {
          if (data.success) {
            setSummary(data);
          } else if (data.unauthorized) {
            unauthorized = true;
          } else {
            console.error('[Dashboard Summary Error]:', data.error);
          }
        })
        .catch((err) => console.error('[Dashboard Summary Network Error]:', err))
        .finally(() => setLoadingSummary(false));

      // 3. Fetch Closed records
      const closedPromise = fetch(`/api/dashboard/closed?range=${closedRange}${force ? '&refresh=true' : ''}`)
        .then(readDashboardResponse<ClosedRecordsResponse>)
        .then((data) => {
          if (data.success) {
            setClosedData(data);
          } else if (data.unauthorized) {
            unauthorized = true;
          } else {
            console.error('[Dashboard Closed Error]:', data.error);
          }
        })
        .catch((err) => console.error('[Dashboard Closed Network Error]:', err))
        .finally(() => setLoadingClosed(false));

      await Promise.all([kpisPromise, summaryPromise, closedPromise]);
      if (unauthorized) {
        setErrorMessage('Sign in from the Chat page to load ServiceNow dashboard data.');
      }
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err: any) {
      setErrorMessage(err.message || 'An unexpected error occurred while loading dashboard metrics.');
    } finally {
      setIsRefreshing(false);
    }
  }, [closedRange]);

  // Initial load
  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Auto-refresh interval (60 seconds)
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      loadDashboardData(true);
    }, 60000);
    return () => clearInterval(interval);
  }, [autoRefresh, loadDashboardData]);

  // Fetch drilldown for a user when expanded
  const handleToggleExpand = async (userSysId: string) => {
    if (expandedUser === userSysId) {
      setExpandedUser(null);
      return;
    }

    setExpandedUser(userSysId);

    // If already in cache and not expired, skip fetch
    if (drilldownCache[userSysId]?.records?.length) {
      return;
    }

    setDrilldownCache((prev) => ({
      ...prev,
      [userSysId]: { loading: true, records: [] },
    }));

    try {
      const type = activeTab === 'incidents' ? 'incident' : 'task';
      const res = await fetch(`/api/dashboard/user/${encodeURIComponent(userSysId)}?type=${type}`);
      const json: UserDrilldownResponse = await res.json();

      if (json.success) {
        setDrilldownCache((prev) => ({
          ...prev,
          [userSysId]: { loading: false, records: json.records },
        }));
      } else {
        setDrilldownCache((prev) => ({
          ...prev,
          [userSysId]: { loading: false, records: [], error: json.error || 'Failed to load tickets' },
        }));
      }
    } catch (err: any) {
      setDrilldownCache((prev) => ({
        ...prev,
        [userSysId]: { loading: false, records: [], error: err.message || 'Network error' },
      }));
    }
  };

  // Re-fetch drilldown if tab changed and user is expanded
  useEffect(() => {
    if (expandedUser) {
      setDrilldownCache((prev) => ({
        ...prev,
        [expandedUser]: { loading: true, records: [] },
      }));
      const type = activeTab === 'incidents' ? 'incident' : 'task';
      fetch(`/api/dashboard/user/${encodeURIComponent(expandedUser)}?type=${type}`)
        .then((res) => res.json())
        .then((json: UserDrilldownResponse) => {
          if (json.success) {
            setDrilldownCache((prev) => ({
              ...prev,
              [expandedUser]: { loading: false, records: json.records },
            }));
          }
        })
        .catch(() => null);
    }
  }, [activeTab, expandedUser]);

  // Filter users by search query and filter out 0-count rows for the active tab
  const filteredUsers = useMemo(() => {
    if (!summary?.users) return [];
    return summary.users.filter((u) => {
      const matchesSearch =
        u.user_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.user_sys_id.toLowerCase().includes(searchQuery.toLowerCase());
      const count = activeTab === 'incidents' ? u.open_incidents : u.open_tasks;
      return matchesSearch && count > 0;
    });
  }, [summary, searchQuery, activeTab]);

  // Top 10 resolvers for the Closed Tickets chart
  const closedChartData = useMemo(() => {
    if (!closedData?.users) return [];
    return closedData.users.slice(0, 8).map((u) => ({
      name: u.user_name.length > 14 ? `${u.user_name.substring(0, 12)}...` : u.user_name,
      fullName: u.user_name,
      'Incidents Closed': u.incidents_closed,
      'Tasks Closed': u.tasks_closed,
      Total: u.total_closed,
    }));
  }, [closedData]);

  return (
    <div
      className="ds-page"
      style={{
        minHeight: '100vh',
        maxWidth: '1440px',
        margin: '0 auto',
        padding: '20px 28px 80px',
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
        fontFamily: 'var(--font-sans)',
      }}
    >
      {/* --------------------------------------------------------------------- */}
      {/* Page Header: title, instance, refresh controls */}
      {/* --------------------------------------------------------------------- */}
      <header className="ds-page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', minWidth: 0, flexWrap: 'wrap' }}>
          <Link href="/" className="ds-btn ds-btn--ghost ds-btn--sm">
            <ArrowLeft size={16} />
            <span>Chat</span>
          </Link>

          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--accent)',
              color: 'var(--text-on-accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {dashboardView === 'opentelemetry' ? (
              <Activity size={20} strokeWidth={2.4} />
            ) : dashboardView === 'mlflow' ? (
              <Cpu size={20} strokeWidth={2.4} />
            ) : (
              <BarChart3 size={20} strokeWidth={2.4} />
            )}
          </div>

          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h1 className="ds-title">
                {dashboardView === 'opentelemetry'
                  ? 'OpenTelemetry Observability Dashboard'
                  : dashboardView === 'mlflow'
                  ? 'MLflow LLM & RAG Tracking Dashboard'
                  : 'ServiceNow Operations Dashboard'}
              </h1>
              <span className="ds-badge ds-badge--info">
                {dashboardView === 'opentelemetry'
                  ? 'Distributed Tracing'
                  : dashboardView === 'mlflow'
                  ? 'Nemotron-3 & RAGAS'
                  : 'Live ITSM Hub'}
              </span>
            </div>
            <p className="ds-subtitle">
              Instance:{' '}
              <a
                href={kpis?.instance_url || 'https://dev336990.service-now.com'}
                target="_blank"
                rel="noreferrer"
                style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}
              >
                {kpis?.instance_url || 'https://dev336990.service-now.com'}
              </a>{' '}
              {dashboardView === 'opentelemetry'
                ? '• Microsecond Span Waterfall, Service Topology & OTLP Telemetry'
                : dashboardView === 'mlflow'
                ? '• Experiment Runs, Prompt Artifacts, Hyperparameters & Token Metrics'
                : '• Real-time Incidents, Tasks & Closed Records'}
            </p>
          </div>
        </div>

        <div className="ds-toolbar">
          {lastUpdated && (
            <div className="ds-hint" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: 'var(--fs-sm)' }}>
              <Clock size={14} />
              <span>Updated: {lastUpdated}</span>
            </div>
          )}

          <label
            className="ds-hint"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', userSelect: 'none', padding: '0 4px' }}
          >
            <input
              type="checkbox"
              className="ds-checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            <span>Auto-refresh (60s)</span>
          </label>

          <button
            className="ds-btn ds-btn--ghost ds-btn--sm"
            onClick={() => loadDashboardData(true)}
            disabled={isRefreshing}
          >
            <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : undefined} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </header>

      <main className="ds-page">
        {/* Top Primary View Switcher: ServiceNow Operations vs OpenTelemetry Observability vs MLflow LLM Tracking */}
        <div className="ds-tabs">
          <button
            onClick={() => setDashboardView('servicenow')}
            id="tab-view-servicenow"
            className={`ds-tab${dashboardView === 'servicenow' ? ' ds-tab--active' : ''}`}
          >
            <BarChart3 size={16} />
            <span>ServiceNow Operations</span>
            <span className="ds-badge">{kpis?.total_open_incidents ?? 0} Open</span>
          </button>

          <button
            onClick={() => setDashboardView('opentelemetry')}
            id="tab-view-opentelemetry"
            className={`ds-tab${dashboardView === 'opentelemetry' ? ' ds-tab--active' : ''}`}
          >
            <Activity size={16} />
            <span>OpenTelemetry Traces</span>
            <span className="ds-badge ds-badge--info">Live Waterfall</span>
          </button>

          <button
            onClick={() => setDashboardView('mlflow')}
            id="tab-view-mlflow"
            className={`ds-tab${dashboardView === 'mlflow' ? ' ds-tab--active' : ''}`}
          >
            <Cpu size={16} />
            <span>MLflow Observability</span>
            <span className="ds-badge ds-badge--info">Nemotron & RAGAS</span>
          </button>
        </div>

        {/* View 1: OpenTelemetry Traces */}
        {dashboardView === 'opentelemetry' && <OpenTelemetryView />}

        {/* View 2: MLflow LLM Observability */}
        {dashboardView === 'mlflow' && <MLflowView />}

        {/* View 3: ServiceNow ITSM Operations */}
        {dashboardView === 'servicenow' && (
          <>
            {/* Error Alert Banner */}
            {errorMessage && (
              <div className="ds-banner ds-banner--danger" style={{ alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <AlertCircle size={16} style={{ color: 'var(--danger)', flexShrink: 0 }} />
                  <span>{errorMessage}</span>
                </div>
                <button className="ds-btn ds-btn--sm ds-btn--outline-danger" onClick={() => loadDashboardData(true)}>
                  Retry
                </button>
              </div>
            )}

            {/* --------------------------------------------------------------------- */}
            {/* 1. Top KPI Cards Row */}
            {/* --------------------------------------------------------------------- */}
            <section
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(200px, 100%), 1fr))',
                gap: '16px',
              }}
            >
              {/* KPI 1: Open Incidents */}
              <div className="ds-kpi">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                  <span className="ds-kpi-label">Open Incidents</span>
                  <span style={{ display: 'inline-flex', padding: '6px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                    <Flame size={16} />
                  </span>
                </div>
                {loadingKpis ? (
                  <div className="ds-skeleton" style={{ width: '56px', height: '28px' }} />
                ) : (
                  <div className="ds-kpi-value">{kpis?.total_open_incidents ?? 0}</div>
                )}
                <span className="ds-hint">Active triage queue</span>
              </div>

              {/* KPI 2: Open Tasks */}
              <div className="ds-kpi">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                  <span className="ds-kpi-label">Open Tasks</span>
                  <span style={{ display: 'inline-flex', padding: '6px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                    <CheckSquare size={16} />
                  </span>
                </div>
                {loadingKpis ? (
                  <div className="ds-skeleton" style={{ width: '56px', height: '28px' }} />
                ) : (
                  <div className="ds-kpi-value">{kpis?.total_open_tasks ?? 0}</div>
                )}
                <span className="ds-hint">Catalog tasks & requests</span>
              </div>

              {/* KPI 3: P1 / P2 Critical */}
              <div className="ds-kpi">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                  <span className="ds-kpi-label">Critical (P1 / P2)</span>
                  <span style={{ display: 'inline-flex', padding: '6px', borderRadius: 'var(--radius-sm)', background: 'var(--danger-bg)', color: 'var(--danger)' }}>
                    <ShieldAlert size={16} />
                  </span>
                </div>
                {loadingKpis ? (
                  <div className="ds-skeleton" style={{ width: '56px', height: '28px' }} />
                ) : (
                  <div className="ds-kpi-value" style={{ color: 'var(--danger)' }}>{kpis?.p1_p2_open_count ?? 0}</div>
                )}
                <span className="ds-hint">Highest priority SLAs</span>
              </div>

              {/* KPI 4: Unassigned */}
              <div className="ds-kpi">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                  <span className="ds-kpi-label">Unassigned</span>
                  <span style={{ display: 'inline-flex', padding: '6px', borderRadius: 'var(--radius-sm)', background: 'var(--warning-bg)', color: 'var(--warning)' }}>
                    <UserX size={16} />
                  </span>
                </div>
                {loadingKpis ? (
                  <div className="ds-skeleton" style={{ width: '56px', height: '28px' }} />
                ) : (
                  <div className="ds-kpi-value" style={{ color: 'var(--warning)' }}>{kpis?.unassigned_count ?? 0}</div>
                )}
                <span className="ds-hint">Pending assignee dispatch</span>
              </div>

              {/* KPI 5: Created Today */}
              <div className="ds-kpi">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                  <span className="ds-kpi-label">Created Today</span>
                  <span style={{ display: 'inline-flex', padding: '6px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                    <Clock size={16} />
                  </span>
                </div>
                {loadingKpis ? (
                  <div className="ds-skeleton" style={{ width: '56px', height: '28px' }} />
                ) : (
                  <div className="ds-kpi-value">{kpis?.tickets_created_today ?? 0}</div>
                )}
                <span className="ds-hint">Logged past 24h</span>
              </div>

              {/* KPI 6: Closed Today */}
              <div className="ds-kpi">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                  <span className="ds-kpi-label">Closed Today</span>
                  <span style={{ display: 'inline-flex', padding: '6px', borderRadius: 'var(--radius-sm)', background: 'var(--success-bg)', color: 'var(--success)' }}>
                    <CheckCircle2 size={16} />
                  </span>
                </div>
                {loadingKpis ? (
                  <div className="ds-skeleton" style={{ width: '56px', height: '28px' }} />
                ) : (
                  <div className="ds-kpi-value" style={{ color: 'var(--success)' }}>{kpis?.tickets_closed_today ?? 0}</div>
                )}
                <span className="ds-hint">Resolved in ServiceNow</span>
              </div>
            </section>

        {/* --------------------------------------------------------------------- */}
        {/* 2. Visual Charts Row (Incidents by State Donut + Incidents by Priority Bar) */}
        {/* --------------------------------------------------------------------- */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(420px, 100%), 1fr))',
            gap: '16px',
          }}
        >
          {/* Chart 1: Donut Chart - Incidents by State */}
          <div className="ds-card">
            <div className="ds-card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ display: 'inline-flex', color: 'var(--accent)' }}>
                  <PieChartIcon size={16} />
                </span>
                <h2 className="ds-card-title">Incidents by State</h2>
              </div>
              <span className="ds-hint">Distribution</span>
            </div>

            <div className="ds-card-body">
              {loadingKpis ? (
                <div className="ds-skeleton" role="status" aria-label="Loading chart" style={{ height: '220px' }} />
              ) : kpis?.state_distribution && kpis.state_distribution.length > 0 ? (
                <div style={{ width: '100%', height: '220px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={kpis.state_distribution}
                        dataKey="count"
                        nameKey="state"
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={85}
                        paddingAngle={3}
                      >
                        {kpis.state_distribution.map((entry: { state?: string; count: number; color?: string }, idx: number) => (
                          <Cell key={`cell-${idx}`} fill={entry.color || '#3b82f6'} />
                        ))}
                      </Pie>
                      <RechartsTooltip
                        contentStyle={{
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border-accent)',
                          borderRadius: '8px',
                          color: 'var(--text-primary)',
                          fontSize: '0.8rem',
                        }}
                      />
                      <Legend
                        verticalAlign="bottom"
                        height={36}
                        formatter={(val) => <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>{val}</span>}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="ds-empty" style={{ height: '220px', justifyContent: 'center' }}>
                  No active incidents found
                </div>
              )}
            </div>
          </div>

          {/* Chart 2: Bar Chart - Incidents by Priority */}
          <div className="ds-card">
            <div className="ds-card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ display: 'inline-flex', color: 'var(--accent)' }}>
                  <BarChart3 size={16} />
                </span>
                <h2 className="ds-card-title">Incidents by Priority</h2>
              </div>
              <span className="ds-hint">Severity breakdown</span>
            </div>

            <div className="ds-card-body">
              {loadingKpis ? (
                <div className="ds-skeleton" role="status" aria-label="Loading chart" style={{ height: '220px' }} />
              ) : kpis?.priority_distribution && kpis.priority_distribution.length > 0 ? (
                <div style={{ width: '100%', height: '220px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={kpis.priority_distribution} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                      <XAxis dataKey="priority" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                      <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} allowDecimals={false} />
                      <RechartsTooltip
                        cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
                        contentStyle={{
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border-accent)',
                          borderRadius: '8px',
                          color: 'var(--text-primary)',
                          fontSize: '0.8rem',
                        }}
                      />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                        {kpis.priority_distribution.map((entry: { priority?: string; count: number; color?: string }, idx: number) => (
                          <Cell key={`bar-${idx}`} fill={entry.color || '#3b82f6'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="ds-empty" style={{ height: '220px', justifyContent: 'center' }}>
                  No active incidents found
                </div>
              )}
            </div>
          </div>
        </section>

        {/* --------------------------------------------------------------------- */}
        {/* 3. Main Workload Section: Tabs for "Incidents" and "Tasks" */}
        {/* --------------------------------------------------------------------- */}
        <section className="ds-card">
          {/* Section Header with Tabs & Search */}
          <div
            className="ds-card-header"
            style={{ flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', padding: '0 18px' }}
          >
            {/* Tabs: Incidents vs Tasks */}
            <div className="ds-tabs" style={{ borderBottom: 'none' }}>
              <button
                onClick={() => setActiveTab('incidents')}
                className={`ds-tab${activeTab === 'incidents' ? ' ds-tab--active' : ''}`}
              >
                <Flame size={16} />
                <span>Open Incidents</span>
                <span className="ds-badge">{summary?.total_open_incidents ?? 0}</span>
              </button>

              <button
                onClick={() => setActiveTab('tasks')}
                className={`ds-tab${activeTab === 'tasks' ? ' ds-tab--active' : ''}`}
              >
                <CheckSquare size={16} />
                <span>Open Tasks</span>
                <span className="ds-badge">{summary?.total_open_tasks ?? 0}</span>
              </button>
            </div>

            {/* User Search Input */}
            <div style={{ position: 'relative', flex: '0 1 300px', minWidth: 'min(260px, 100%)', padding: '12px 0' }}>
              <Search
                size={14}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                  pointerEvents: 'none',
                }}
              />
              <input
                type="text"
                className="ds-input"
                placeholder="Filter engineers or assignees..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingLeft: '34px' }}
              />
            </div>
          </div>

          {/* Workload Table with Drill-down */}
          <div style={{ padding: '0 18px 18px' }}>
            {loadingSummary ? (
              <div style={{ padding: '24px 0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div className="ds-skeleton" style={{ height: '40px' }} />
                <div className="ds-skeleton" style={{ height: '40px' }} />
                <div className="ds-skeleton" style={{ height: '40px' }} />
                <div className="ds-hint" style={{ textAlign: 'center', marginTop: '6px' }}>
                  <RefreshCw size={14} className="animate-spin" style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                  Fetching open tickets from ServiceNow...
                </div>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="ds-empty">
                <UserX size={24} style={{ opacity: 0.6 }} />
                <div className="ds-empty-title">No users found matching current filter</div>
                <div className="ds-hint">Try adjusting your search query</div>
              </div>
            ) : (
              <div className="ds-table-wrap">
                <table className="ds-table">
                  <thead>
                    <tr>
                      <th>Assignee / User</th>
                      <th>{activeTab === 'incidents' ? 'Open Incidents' : 'Open Tasks'}</th>
                      <th>Total Workload</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((user) => {
                      const isExpanded = expandedUser === user.user_sys_id;
                      const isUnassigned = user.user_sys_id === 'unassigned';
                      const activeCount = activeTab === 'incidents' ? user.open_incidents : user.open_tasks;

                      return (
                        <React.Fragment key={user.user_sys_id}>
                          <tr
                            onClick={() => handleToggleExpand(user.user_sys_id)}
                            style={{
                              cursor: 'pointer',
                              background: isExpanded ? 'var(--bg-secondary)' : undefined,
                            }}
                          >
                            {/* User Avatar + Name */}
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div
                                  style={{
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '50%',
                                    background: isUnassigned ? 'var(--warning-bg)' : 'var(--accent-soft)',
                                    color: isUnassigned ? 'var(--warning)' : 'var(--accent)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: 650,
                                    fontSize: 'var(--fs-sm)',
                                    flexShrink: 0,
                                  }}
                                >
                                  {isUnassigned ? <UserX size={14} /> : user.user_name.substring(0, 2).toUpperCase()}
                                </div>
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ fontWeight: 600 }}>{user.user_name}</div>
                                  <div className="ds-hint" style={{ fontSize: 'var(--fs-xs)', fontFamily: 'var(--font-mono)' }}>
                                    {isUnassigned ? 'Awaiting assignment' : `ID: ${user.user_sys_id.substring(0, 10)}...`}
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Active Tab Count */}
                            <td>
                              <span className={`ds-badge ${isUnassigned ? 'ds-badge--warning' : activeTab === 'incidents' ? 'ds-badge--danger' : 'ds-badge--info'}`} style={{ height: '22px', fontSize: 'var(--fs-sm)' }}>
                                {activeCount} {activeTab === 'incidents' ? 'Incidents' : 'Tasks'}
                              </span>
                            </td>

                            {/* Total Open */}
                            <td>
                              <span style={{ fontWeight: 600 }}>{user.total_open} total</span>
                              <span className="ds-hint" style={{ marginLeft: '6px' }}>
                                ({user.open_incidents} inc / {user.open_tasks} task)
                              </span>
                            </td>

                            {/* Status Badge */}
                            <td>
                              {isUnassigned ? (
                                <span className="ds-badge ds-badge--warning">Action Required</span>
                              ) : user.total_open > 5 ? (
                                <span className="ds-badge ds-badge--danger">Heavy Load</span>
                              ) : (
                                <span className="ds-badge ds-badge--success">Active</span>
                              )}
                            </td>

                          {/* Action Button: Expand / Collapse */}
                          <td style={{ textAlign: 'right' }}>
                            <button
                              className="ds-btn ds-btn--sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleExpand(user.user_sys_id);
                              }}
                            >
                              <span>{isExpanded ? 'Hide' : 'Drill Down'}</span>
                              {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            </button>
                          </td>
                        </tr>

                        {/* ------------------------------------------------------------- */}
                        {/* Inline Drill-Down Panel */}
                        {/* ------------------------------------------------------------- */}
                        {isExpanded && (
                          <tr>
                            <td colSpan={5} style={{ padding: '12px 18px', background: 'var(--bg-secondary)' }}>
                              <div className="ds-card">
                                <div className="ds-card-header">
                                  <div className="ds-card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <FolderOpen size={16} style={{ color: 'var(--success)' }} />
                                    <span>
                                      {user.user_name}&apos;s Open {activeTab === 'incidents' ? 'Incidents' : 'Tasks'}
                                    </span>
                                  </div>
                                  <span className="ds-hint">Click ticket number to view in ServiceNow</span>
                                </div>

                                <div className="ds-card-body" style={{ padding: 0 }}>
                                  {drilldownCache[user.user_sys_id]?.loading ? (
                                    <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                      <div className="ds-skeleton" style={{ height: '28px' }} />
                                      <div className="ds-skeleton" style={{ height: '28px' }} />
                                      <div className="ds-hint" style={{ textAlign: 'center' }}>
                                        <RefreshCw size={14} className="animate-spin" style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                                        Loading ticket details...
                                      </div>
                                    </div>
                                  ) : drilldownCache[user.user_sys_id]?.error ? (
                                    <div className="ds-banner ds-banner--danger" style={{ margin: '14px 18px' }}>
                                      {drilldownCache[user.user_sys_id]?.error}
                                    </div>
                                  ) : !drilldownCache[user.user_sys_id]?.records?.length ? (
                                    <div className="ds-empty">
                                      <div className="ds-hint">No records found for this assignee.</div>
                                    </div>
                                  ) : (
                                    <div className="ds-table-wrap" style={{ border: 'none', borderRadius: 0 }}>
                                      <table className="ds-table">
                                        <thead>
                                          <tr>
                                            <th>Number</th>
                                            <th>Short Description</th>
                                            <th>Priority</th>
                                            <th>State</th>
                                            <th>Opened Date</th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {drilldownCache[user.user_sys_id].records.map((rec) => {
                                            const pBadge = getPriorityBadge(rec.priority);
                                            const sBadgeClass = getStateBadge(rec.state);

                                            return (
                                              <tr key={rec.sys_id}>
                                                {/* Ticket Number (Link) */}
                                                <td style={{ whiteSpace: 'nowrap' }}>
                                                  <a
                                                    href={rec.servicenow_url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    style={{
                                                      display: 'inline-flex',
                                                      alignItems: 'center',
                                                      gap: '4px',
                                                      color: 'var(--success)',
                                                      fontWeight: 700,
                                                      textDecoration: 'none',
                                                      fontFamily: 'var(--font-mono)',
                                                    }}
                                                  >
                                                    <span>{rec.number}</span>
                                                    <ExternalLink size={12} />
                                                  </a>
                                                </td>

                                                {/* Short Description */}
                                                <td
                                                  style={{
                                                    maxWidth: '420px',
                                                    overflow: 'hidden',
                                                    textOverflow: 'ellipsis',
                                                    whiteSpace: 'nowrap',
                                                    color: 'var(--text-primary)',
                                                  }}
                                                  title={rec.short_description}
                                                >
                                                  {rec.short_description}
                                                </td>

                                                {/* Priority Badge */}
                                                <td style={{ whiteSpace: 'nowrap' }}>
                                                  <span className={`ds-badge ${pBadge.className}`}>
                                                    {rec.priority || pBadge.label}
                                                  </span>
                                                </td>

                                                {/* State Badge */}
                                                <td style={{ whiteSpace: 'nowrap' }}>
                                                  <span className={`ds-badge ${sBadgeClass}`}>{rec.state}</span>
                                                </td>

                                                {/* Opened At */}
                                                <td style={{ whiteSpace: 'nowrap', color: 'var(--text-muted)', fontSize: 'var(--fs-xs)' }}>
                                                  {rec.opened_at || '—'}
                                                </td>
                                              </tr>
                                            );
                                          })}
                                        </tbody>
                                      </table>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* --------------------------------------------------------------------- */}
        {/* 4. Closed Tickets Section (With Range Filter & Recharts Bar Chart) */}
        {/* --------------------------------------------------------------------- */}
        <section className="ds-card" style={{ marginBottom: '36px' }}>
          {/* Header & Date Range Filter */}
          <div
            className="ds-card-header"
            style={{ flexWrap: 'wrap', gap: '12px', padding: '0 18px' }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle2 size={20} style={{ color: 'var(--success)' }} />
                <h2 className="ds-card-title" style={{ fontSize: '1.15rem', margin: 0 }}>Closed Tickets & Resolutions</h2>
              </div>
              <p className="ds-subtitle" style={{ margin: '4px 0 0 0' }}>
                Incidents resolved/closed and catalog tasks completed per engineer
              </p>
            </div>

            {/* Range Filter: 7d, 30d, all */}
            <div className="ds-segmented">
              {(['7d', '30d', 'all'] as const).map((r) => {
                const isActive = closedRange === r;
                const label = r === '7d' ? 'Last 7 Days' : r === '30d' ? 'Last 30 Days' : 'All Time';
                return (
                  <button
                    key={r}
                    onClick={() => setClosedRange(r)}
                    aria-pressed={isActive}
                    className={`ds-segmented-item${isActive ? ' ds-segmented-item--active' : ''}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Closed Metrics Content: Bar Chart + Summary Table */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: closedChartData.length > 0 ? 'repeat(auto-fit, minmax(360px, 1fr))' : '1fr',
              gap: '24px',
              padding: '20px 18px 18px',
            }}
          >
            {/* Chart: Closed Incidents vs Tasks per Engineer */}
            {closedChartData.length > 0 && (
              <div className="ds-card" style={{ background: 'var(--bg-secondary)', boxShadow: 'none' }}>
                <div className="ds-card-header">
                  <div className="ds-card-title" style={{ fontSize: '0.88rem' }}>
                    Resolutions by Engineer ({closedRange})
                  </div>
                </div>
                <div className="ds-card-body">
                  <div style={{ width: '100%', height: '240px' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={closedChartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                        <XAxis
                          dataKey="name"
                          angle={-20}
                          textAnchor="end"
                          tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                        />
                        <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} allowDecimals={false} />
                        <RechartsTooltip
                          cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
                          contentStyle={{
                            background: 'var(--bg-card)',
                            border: '1px solid var(--border-accent)',
                            borderRadius: '8px',
                            color: 'var(--text-primary)',
                            fontSize: '0.8rem',
                          }}
                        />
                        <Legend verticalAlign="top" height={30} wrapperStyle={{ fontSize: '0.75rem' }} />
                        <Bar dataKey="Incidents Closed" fill="#10b981" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Tasks Closed" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

            {/* Table: Closed Count per User */}
            <div style={{ minWidth: 0 }}>
              {loadingClosed ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div className="ds-skeleton" style={{ height: '36px' }} />
                  <div className="ds-skeleton" style={{ height: '36px' }} />
                  <div className="ds-skeleton" style={{ height: '36px' }} />
                  <div className="ds-hint" style={{ textAlign: 'center' }}>
                    <RefreshCw size={14} className="animate-spin" style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                    Loading closed tickets...
                  </div>
                </div>
              ) : !closedData?.users?.length ? (
                <div className="ds-empty">
                  <Info size={24} style={{ opacity: 0.6 }} />
                  <div className="ds-empty-title">No closed tickets found in this timeframe</div>
                  <div className="ds-hint">Try switching the date range to &apos;All Time&apos;</div>
                </div>
              ) : (
                <div className="ds-table-wrap">
                  <table className="ds-table">
                    <thead>
                      <tr>
                        <th>Resolver / Engineer</th>
                        <th>Incidents Closed</th>
                        <th>Tasks Closed</th>
                        <th style={{ textAlign: 'right' }}>Total Resolved</th>
                      </tr>
                    </thead>
                    <tbody>
                      {closedData.users.map((row, idx) => (
                        <tr key={idx}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div
                                style={{
                                  width: '28px',
                                  height: '28px',
                                  borderRadius: '50%',
                                  background: 'var(--success-bg)',
                                  color: 'var(--success)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: 'var(--fs-xs)',
                                  fontWeight: 700,
                                  flexShrink: 0,
                                }}
                              >
                                {row.user_name.substring(0, 2).toUpperCase()}
                              </div>
                              <span style={{ fontWeight: 600 }}>{row.user_name}</span>
                            </div>
                          </td>
                          <td>
                            <span className="ds-badge ds-badge--success">{row.incidents_closed}</span>
                          </td>
                          <td>
                            <span className="ds-badge ds-badge--info">{row.tasks_closed}</span>
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: 800, color: 'var(--text-primary)' }}>
                            {row.total_closed}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </section>
        </>
        )}
      </main>
    </div>
  );
}

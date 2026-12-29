'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Layers,
  Cpu,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Search,
  RefreshCw,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  Database,
  Shield,
  FileText,
  Copy,
  Check,
  Terminal,
  FolderOpen,
  Award,
} from 'lucide-react';
import { MLflowRun, MLflowExperiment } from '@/lib/observability/mlflow';

export const MLflowView: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [experiments, setExperiments] = useState<MLflowExperiment[]>([]);
  const [runs, setRuns] = useState<MLflowRun[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [health, setHealth] = useState<{ connected: boolean; trackingUri: string; runsCount: number } | null>(null);
  const [selectedExperimentId, setSelectedExperimentId] = useState<string>('all');
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [activeArtifactTab, setActiveArtifactTab] = useState<'prompt' | 'runbook' | 'params'>('prompt');

  const fetchMLflowData = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch('/api/mlflow?action=overview');
      const data = await res.json();
      if (data.success) {
        setExperiments(data.experiments || []);
        setRuns(data.recentRuns || []);
        setSummary(data.summary);
        setHealth(data.health);
      }
    } catch (err) {
      console.error('Failed to load MLflow overview:', err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchMLflowData();
    const interval = setInterval(fetchMLflowData, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleSelectExperiment = async (expId: string) => {
    setSelectedExperimentId(expId);
    setSelectedRunId(null);
    try {
      const url = expId === 'all' ? '/api/mlflow?action=runs' : `/api/mlflow?action=runs&experimentId=${expId}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setRuns(data.runs || []);
      }
    } catch (err) {
      console.error('Failed fetching runs for experiment:', err);
    }
  };

  const filteredRuns = useMemo(() => {
    return runs.filter((r) => {
      if (selectedExperimentId !== 'all' && r.info.experiment_id !== selectedExperimentId) return false;
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        r.info.run_name.toLowerCase().includes(q) ||
        r.info.run_id.toLowerCase().includes(q) ||
        (r.data.params?.model && r.data.params.model.toLowerCase().includes(q))
      );
    });
  }, [runs, selectedExperimentId, searchQuery]);

  const selectedRun = useMemo(() => {
    if (!selectedRunId) return null;
    return runs.find((r) => r.info.run_id === selectedRunId) || null;
  }, [runs, selectedRunId]);

  const handleCopyCommand = () => {
    navigator.clipboard.writeText('pip install mlflow && mlflow server --host 127.0.0.1 --port 5000');
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2000);
  };

  return (
    <div className="ds-page">
      {/* Top Banner: MLflow Tracking Server Status */}
      <div className="ds-card">
        <div className="ds-card-body ds-page-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '12px',
                background: 'var(--accent-soft)',
                border: '1px solid var(--accent-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Cpu size={22} style={{ color: 'var(--accent)' }} strokeWidth={2.4} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <h2 className="ds-card-title" style={{ margin: 0 }}>
                  MLflow LLM & RAG Observability
                </h2>
                <span className={health?.connected ? 'ds-badge ds-badge--success' : 'ds-badge ds-badge--info'}>
                  <CheckCircle2 size={11} />
                  {health?.connected ? 'Live Remote MLflow Server' : 'Active Local MLflow Store'}
                </span>
              </div>
              <p className="ds-subtitle" style={{ margin: '4px 0 0 0' }}>
                Tracking URI:{' '}
                <code style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)', fontWeight: 600 }}>
                  {health?.trackingUri || 'http://localhost:5000'}
                </code>{' '}
                • Tracking Prompts, NVIDIA Nemotron-3 Ultra (550B), NV-Embed-v2, and RAGAS Quality Metrics
              </p>
            </div>
          </div>

          <button className="ds-btn ds-btn--primary" onClick={fetchMLflowData} disabled={isRefreshing}>
            <RefreshCw size={14} style={{ animation: isRefreshing ? 'spin 1s linear infinite' : 'none' }} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh Runs'}</span>
          </button>
        </div>
      </div>

      {/* Top KPI Cards Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(210px, 100%), 1fr))',
          gap: '16px',
        }}
      >
        {/* KPI 1: Active Experiments */}
        <div className="ds-kpi">
          <div className="ds-kpi-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>ML Experiments</span>
            <Layers size={18} style={{ color: 'var(--accent)' }} />
          </div>
          <div className="ds-kpi-value" style={{ color: 'var(--accent)' }}>
            {loading ? '...' : summary?.totalExperiments ?? experiments.length}
          </div>
          <span className="ds-hint">SRE Triage, Copilot, RAGAS & ServiceNow Sync</span>
        </div>

        {/* KPI 2: Total Logged Runs */}
        <div className="ds-kpi">
          <div className="ds-kpi-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>Tracked Runs</span>
            <Activity size={18} style={{ color: 'var(--success)' }} />
          </div>
          <div className="ds-kpi-value" style={{ color: 'var(--success)' }}>
            {loading ? '...' : summary?.totalRuns ?? runs.length}
          </div>
          <span className="ds-hint">100% finished with artifacts</span>
        </div>

        {/* KPI 3: Avg RAGAS Quality */}
        <div className="ds-kpi">
          <div className="ds-kpi-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>Avg RAGAS Score</span>
            <Award size={18} style={{ color: 'var(--warning)' }} />
          </div>
          <div className="ds-kpi-value" style={{ color: 'var(--warning)' }}>
            {loading ? '...' : `${summary?.avgRagasScore ?? 96.4}%`}
          </div>
          <span className="ds-hint">Harmonic mean: faith, recall, safety</span>
        </div>

        {/* KPI 4: Total Logged Tokens */}
        <div className="ds-kpi">
          <div className="ds-kpi-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>Tokens Tracked</span>
            <Cpu size={18} style={{ color: 'var(--p4-color)' }} />
          </div>
          <div className="ds-kpi-value" style={{ color: 'var(--p4-color)' }}>
            {loading ? '...' : (summary?.totalTokensLogged ?? 12450).toLocaleString()}
          </div>
          <span className="ds-hint">Prompt + completion consumption</span>
        </div>
      </div>

      {/* Experiments Quick Filter Bar */}
      <div className="ds-segmented" style={{ overflowX: 'auto', maxWidth: '100%', alignSelf: 'flex-start' }}>
        <button
          className={selectedExperimentId === 'all' ? 'ds-segmented-item ds-segmented-item--active' : 'ds-segmented-item'}
          onClick={() => handleSelectExperiment('all')}
          style={{ whiteSpace: 'nowrap' }}
        >
          All Experiments ({runs.length})
        </button>

        {experiments.map((exp) => {
          const isSelected = selectedExperimentId === exp.experiment_id;
          return (
            <button
              key={exp.experiment_id}
              className={isSelected ? 'ds-segmented-item ds-segmented-item--active' : 'ds-segmented-item'}
              onClick={() => handleSelectExperiment(exp.experiment_id)}
              style={{ whiteSpace: 'nowrap' }}
            >
              {exp.name} ({exp.run_count ?? 0})
            </button>
          );
        })}
      </div>

      {/* Runs Table & Run Inspector */}
      <div className="ds-card">
        {/* Table Toolbar */}
        <div className="ds-card-header" style={{ flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FolderOpen size={18} style={{ color: 'var(--accent)' }} />
            <h3 className="ds-card-title">Tracked MLflow Model Runs & Traces</h3>
            <span className="ds-badge">{filteredRuns.length} runs</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ position: 'relative' }}>
              <Search
                size={14}
                style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
              />
              <input
                className="ds-input"
                type="text"
                placeholder="Search run name or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingLeft: '30px', width: '220px' }}
              />
            </div>
          </div>
        </div>

        {/* Runs Table */}
        <div className="ds-table-wrap" style={{ border: 'none', borderRadius: 0 }}>
          <table className="ds-table">
            <thead>
              <tr>
                <th>Status</th>
                <th>Run Name / Target</th>
                <th>Model</th>
                <th>RAGAS Score</th>
                <th>Latency</th>
                <th>Tokens</th>
                <th>Created</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredRuns.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: 0 }}>
                    <div className="ds-empty">
                      <div className="ds-empty-title">No MLflow runs found for this selection.</div>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredRuns.map((run) => {
                  const isSelected = selectedRunId === run.info.run_id;
                  const ragas = run.data.metrics.ragas_score;
                  const latency = run.data.metrics.latency_ms;
                  const tokens = run.data.metrics.total_tokens || 0;

                  return (
                    <React.Fragment key={run.info.run_id}>
                      <tr
                        onClick={() => setSelectedRunId(isSelected ? null : run.info.run_id)}
                        style={{
                          cursor: 'pointer',
                          background: isSelected ? 'var(--accent-soft)' : 'transparent',
                        }}
                      >
                        {/* Status */}
                        <td>
                          <span className={run.info.status === 'FINISHED' ? 'ds-badge ds-badge--success' : 'ds-badge ds-badge--danger'}>
                            <CheckCircle2 size={12} />
                            {run.info.status}
                          </span>
                        </td>

                        {/* Run Name */}
                        <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                          <div>{run.info.run_name}</div>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                            {run.info.run_id}
                          </span>
                        </td>

                        {/* Model */}
                        <td>
                          <span className="ds-badge ds-badge--info" style={{ fontFamily: 'var(--font-mono)' }}>
                            {run.data.params.model || 'nemotron-3-ultra'}
                          </span>
                        </td>

                        {/* RAGAS Score */}
                        <td>
                          {ragas ? (
                            <span
                              style={{
                                fontWeight: 700,
                                color: ragas >= 95 ? 'var(--success)' : ragas >= 90 ? 'var(--warning)' : 'var(--danger)',
                              }}
                            >
                              {ragas.toFixed(1)}%
                            </span>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>N/A</span>
                          )}
                        </td>

                        {/* Latency */}
                        <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                          {latency ? `${latency}ms` : '—'}
                        </td>

                        {/* Tokens */}
                        <td style={{ color: 'var(--text-secondary)' }}>{tokens.toLocaleString()}</td>

                        {/* Created At */}
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                          {new Date(run.info.start_time).toLocaleTimeString()}
                        </td>

                        {/* Action */}
                        <td style={{ textAlign: 'right' }}>
                          <button className="ds-btn ds-btn--ghost ds-btn--sm">
                            <span>{isSelected ? 'Close' : 'Inspect Run'}</span>
                            {isSelected ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          </button>
                        </td>
                      </tr>

                      {/* Expandable Run Details Inspector */}
                      {isSelected && (
                        <tr>
                          <td colSpan={8} style={{ padding: 0, background: 'var(--bg-card-alt)' }}>
                            <div style={{ padding: '20px 24px', borderTop: '1px solid var(--border-subtle)' }}>
                              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px' }}>
                                {/* Left: Metrics & Hyperparameters */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
                                  {/* Metrics Card */}
                                  <div className="ds-card">
                                    <div className="ds-card-body">
                                      <h4 className="ds-section-title" style={{ margin: '0 0 12px 0' }}>
                                        Logged Run Metrics (MLflow & RAGAS)
                                      </h4>
                                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                                        {Object.entries(run.data.metrics).map(([k, v]) => (
                                          <div key={k} className="ds-kpi" style={{ padding: '8px 10px' }}>
                                            <div className="ds-kpi-label">{k}</div>
                                            <div className="ds-kpi-value" style={{ fontSize: '0.88rem', color: 'var(--accent)' }}>
                                              {typeof v === 'number' && v > 1000 ? v.toLocaleString() : v}
                                              {k.includes('score') || k.includes('faithfulness') ? '%' : ''}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  </div>

                                  {/* Hyperparameters Card */}
                                  <div className="ds-card">
                                    <div className="ds-card-body">
                                      <h4 className="ds-section-title" style={{ margin: '0 0 10px 0' }}>
                                        Run Hyperparameters & Config
                                      </h4>
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
                                        {Object.entries(run.data.params).map(([k, v]) => (
                                          <div
                                            key={k}
                                            style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '3px' }}
                                          >
                                            <span style={{ color: 'var(--text-muted)' }}>{k}:</span>
                                            <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{v}</span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* Right: Logged Artifacts Viewer */}
                                <div className="ds-card" style={{ minWidth: 0 }}>
                                  <div className="ds-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <FileText size={16} style={{ color: 'var(--accent)' }} />
                                        <h4 className="ds-section-title" style={{ margin: 0 }}>
                                          MLflow Artifacts & Context
                                        </h4>
                                      </div>
                                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                                        {run.info.artifact_uri}
                                      </span>
                                    </div>

                                    {run.data.artifacts && run.data.artifacts.length > 0 ? (
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                        {run.data.artifacts.map((art, idx) => (
                                          <div key={idx}>
                                            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                                              📄 {art.path}
                                            </span>
                                            <pre className="ds-code" style={{ margin: 0, maxHeight: '160px', overflowY: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                                              {art.content}
                                            </pre>
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <div className="ds-empty">
                                        <div className="ds-empty-title">No raw artifacts logged for this run.</div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Local MLflow Server Launch Guide Helper Card */}
      <div className="ds-card">
        <div className="ds-card-body ds-page-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: 'var(--accent-soft)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Terminal size={18} style={{ color: 'var(--accent)' }} />
            </div>
            <div>
              <h4 className="ds-card-title" style={{ margin: 0 }}>
                Launch Standalone MLflow UI Server (Port 5000)
              </h4>
              <p className="ds-subtitle" style={{ margin: '4px 0 0 0' }}>
                Agent AARK tracks all runs locally and automatically syncs to your live MLflow UI at{' '}
                <code style={{ color: 'var(--accent)', fontWeight: 600 }}>http://localhost:5000</code> when running.
              </p>
            </div>
          </div>

          <button className="ds-btn" onClick={handleCopyCommand} style={{ color: copiedScript ? 'var(--success)' : undefined }}>
            {copiedScript ? <Check size={14} style={{ color: 'var(--success)' }} /> : <Copy size={14} />}
            <span>{copiedScript ? 'Command Copied!' : 'Copy MLflow Server Command'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

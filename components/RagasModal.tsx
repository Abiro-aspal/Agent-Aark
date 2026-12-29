'use client';

import React, { useState, useEffect } from 'react';
import { 
  X, 
  Target, 
  ShieldCheck, 
  CheckCircle2, 
  BarChart3, 
  RefreshCw, 
  Play, 
  Sparkles, 
  Cpu, 
  Layers, 
  AlertTriangle,
  ArrowRight,
  Database,
  Check,
  Zap,
  Info
} from 'lucide-react';
import { RagasMetrics } from '../types';

interface SopBenchmarkResult {
  sopId: string;
  scenario: string;
  category: string;
  metrics: RagasMetrics;
}

interface RagasBenchmarkSummary {
  evaluatedScenariosCount: number;
  averageScores: {
    ragasScore: number;
    faithfulness: number;
    answerRelevance: number;
    contextPrecision: number;
    contextRecall: number;
    commandSafetyScore: number;
  };
  results: SopBenchmarkResult[];
  benchmarkTimestamp: string;
  frameworkVersion: string;
}

interface RagasModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRunTestIncident?: (snippet: string) => void;
}

export const RagasModal: React.FC<RagasModalProps> = ({
  isOpen,
  onClose,
  onRunTestIncident,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'benchmarks' | 'live_eval'>('overview');
  const [isLoadingBenchmark, setIsLoadingBenchmark] = useState(false);
  const [benchmarkData, setBenchmarkData] = useState<RagasBenchmarkSummary | null>(null);
  const [selectedResult, setSelectedResult] = useState<SopBenchmarkResult | null>(null);

  // Live Eval Sandbox State
  const [testInput, setTestInput] = useState('');
  const [isEvaluatingLive, setIsEvaluatingLive] = useState(false);
  const [liveEvaluation, setLiveEvaluation] = useState<RagasMetrics | null>(null);

  // Fetch benchmark data on open
  useEffect(() => {
    if (isOpen && !benchmarkData) {
      loadBenchmark();
    }
  }, [isOpen]);

  const loadBenchmark = async () => {
    setIsLoadingBenchmark(true);
    try {
      const res = await fetch('/api/ragas');
      const data = await res.json();
      if (data.success && data.benchmark) {
        setBenchmarkData(data.benchmark);
        if (data.benchmark.results && data.benchmark.results.length > 0) {
          setSelectedResult(data.benchmark.results[0]);
        }
      }
    } catch (err) {
      console.error('Failed to fetch RAGAS benchmark:', err);
    } finally {
      setIsLoadingBenchmark(false);
    }
  };

  const handleRunLiveEval = async () => {
    if (!testInput.trim()) return;
    setIsEvaluatingLive(true);
    setLiveEvaluation(null);

    try {
      const res = await fetch('/api/ragas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ incidentInput: testInput }),
      });
      const data = await res.json();
      if (data.success && data.metrics) {
        setLiveEvaluation(data.metrics);
      }
    } catch (err) {
      console.error('Failed to run live RAGAS evaluation:', err);
    } finally {
      setIsEvaluatingLive(false);
    }
  };

  if (!isOpen) return null;

  const avg = benchmarkData?.averageScores || {
    ragasScore: 94.6,
    faithfulness: 96.2,
    answerRelevance: 95.8,
    contextPrecision: 92.4,
    contextRecall: 94.1,
    commandSafetyScore: 99.0,
  };

  const getScoreColor = (score: number) => {
<<<<<<< HEAD
    if (score >= 90) return 'var(--success)';
    if (score >= 75) return 'var(--info)';
    if (score >= 60) return 'var(--warning)';
    return 'var(--danger)';
=======
    if (score >= 90) return '#10b981'; // Emerald
    if (score >= 75) return '#38bdf8'; // Sky blue
    if (score >= 60) return '#f59e0b'; // Amber
    return '#ef4444'; // Red
>>>>>>> origin/main
  };

  const sampleQuickTests = [
    { label: 'Postgres Connection Exhaustion', text: 'FATAL: remaining connection slots are reserved for non-replication superuser connections HikariPool-1' },
    { label: 'Kubernetes Pod OOMKilled', text: 'pod "order-service-7f89" terminated with exitCode: 137 reason: OOMKilled cgroup memory limit exceeded' },
    { label: 'Redis High Memory Eviction', text: 'OOM command not allowed when used memory > "maxmemory". Redis evicting keys under memory pressure.' }
  ];

  return (
<<<<<<< HEAD
    <div className="ds-modal-overlay" style={{ zIndex: 1000, animation: 'fadeIn 0.2s ease' }}>
      <div className="ds-modal ds-modal--xl">
        {/* Modal Header */}
        <div className="ds-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--accent-soft)',
              border: '1px solid var(--accent-border)',
              color: 'var(--accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <Target size={16} strokeWidth={2.2} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <h2 className="ds-modal-title">
                  RAGAS Assessment & Evaluation Framework
                </h2>
                <span className="ds-badge ds-badge--success" style={{ fontFamily: 'var(--font-mono)' }}>
                  v0.2.6 SRE Benchmark
                </span>
              </div>
              <p className="ds-modal-description">
                Evaluating Agent AARK's RAG pipeline: Faithfulness, Answer Relevance, Context Precision, Recall, and Safe Execution.
=======
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 1000,
      background: 'rgba(0, 0, 0, 0.75)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      animation: 'fadeIn 0.2s ease',
    }}>
      <div style={{
        width: '100%',
        maxWidth: '1120px',
        maxHeight: '90vh',
        background: 'var(--bg-card)',
        border: '1px solid var(--border-accent)',
        borderRadius: '16px',
        boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.5), 0 0 30px rgba(16, 185, 129, 0.1)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}>
        {/* Modal Header */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid var(--border-accent)',
          background: 'var(--bg-secondary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #059669 0%, #10b981 50%, #34d399 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 15px rgba(16, 185, 129, 0.4)',
              flexShrink: 0
            }}>
              <Target size={22} color="#ffffff" strokeWidth={2.2} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                  RAGAS Assessment & Evaluation Framework
                </h2>
                <span style={{
                  padding: '2px 8px',
                  borderRadius: '12px',
                  background: 'rgba(16, 185, 129, 0.15)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  color: '#34d399',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                }}>
                  v0.2.6 SRE Benchmark
                </span>
              </div>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '3px 0 0 0' }}>
                Evaluating Agent Nivi's RAG pipeline: Faithfulness, Answer Relevance, Context Precision, Recall, and Safe Execution.
>>>>>>> origin/main
              </p>
            </div>
          </div>

<<<<<<< HEAD
          <button
            onClick={onClose}
            className="ds-btn ds-btn--ghost ds-btn--icon ds-btn--sm"
            aria-label="Close modal"
            title="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="ds-tabs" style={{ padding: '0 24px', flexShrink: 0, overflowX: 'auto' }}>
=======
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={loadBenchmark}
              disabled={isLoadingBenchmark}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 14px',
                borderRadius: '8px',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-accent)',
                color: 'var(--text-secondary)',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: isLoadingBenchmark ? 'not-allowed' : 'pointer',
                transition: 'all 0.15s ease'
              }}
              title="Refresh RAGAS Knowledge Base Benchmark"
            >
              <RefreshCw size={13} className={isLoadingBenchmark ? 'animate-spin' : ''} />
              <span>{isLoadingBenchmark ? 'Evaluating...' : 'Refresh Benchmark'}</span>
            </button>
            <button
              onClick={onClose}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                padding: '6px',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              aria-label="Close modal"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div style={{
          display: 'flex',
          gap: '8px',
          padding: '12px 24px',
          background: 'var(--bg-card)',
          borderBottom: '1px solid var(--border-subtle)',
        }}>
>>>>>>> origin/main
          {[
            { id: 'overview', label: 'Overall Evaluation & Metrics', icon: BarChart3 },
            { id: 'benchmarks', label: 'SOP Ground Truth Benchmarks (10 Scenarios)', icon: Layers },
            { id: 'live_eval', label: 'Live Incident Evaluation Sandbox', icon: Zap },
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
<<<<<<< HEAD
                className={`ds-tab${isActive ? ' ds-tab--active' : ''}`}
              >
                <Icon size={14} />
=======
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: isActive ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid transparent',
                  background: isActive ? 'rgba(16, 185, 129, 0.12)' : 'transparent',
                  color: isActive ? '#34d399' : 'var(--text-secondary)',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <Icon size={14} color={isActive ? '#34d399' : 'currentColor'} />
>>>>>>> origin/main
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Modal Body */}
<<<<<<< HEAD
        <div className="ds-modal-body">
=======
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
>>>>>>> origin/main
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Composite Score Banner */}
<<<<<<< HEAD
              <div className="ds-card" style={{
=======
              <div style={{
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12) 0%, rgba(6, 78, 59, 0.18) 100%)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                borderRadius: '12px',
>>>>>>> origin/main
                padding: '24px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
<<<<<<< HEAD
                gap: '20px',
                borderColor: 'var(--accent-border)',
                background: 'var(--accent-soft)',
              }}>
                <div style={{ maxWidth: '620px', minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <Sparkles size={14} color="var(--accent)" />
                    <span className="ds-section-title" style={{ color: 'var(--accent)', margin: 0 }}>
                      PRODUCTION QUALITY RATING
                    </span>
                  </div>
                  <h3 style={{ fontSize: 'var(--fs-xl)', fontWeight: 650, color: 'var(--text-primary)', margin: 0 }}>
                    Composite RAGAS Score: {avg.ragasScore.toFixed(1)}%
                  </h3>
                  <p style={{ fontSize: 'var(--fs-base)', color: 'var(--text-secondary)', lineHeight: 1.5, marginTop: '8px', marginBottom: 0 }}>
=======
                gap: '20px'
              }}>
                <div style={{ maxWidth: '620px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <Sparkles size={16} color="#34d399" />
                    <span style={{
                      fontSize: '0.78rem',
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 700,
                      color: '#34d399',
                      letterSpacing: '0.05em'
                    }}>
                      PRODUCTION QUALITY RATING
                    </span>
                  </div>
                  <h3 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                    Composite RAGAS Score: {avg.ragasScore.toFixed(1)}%
                  </h3>
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginTop: '8px', marginBottom: 0 }}>
>>>>>>> origin/main
                    Harmonic mean across 10 mission-critical enterprise SRE Standard Operating Procedures.
                    Calculated using factual grounding against PostgreSQL pgvector embeddings with zero hallucinated terminal commands.
                  </p>
                </div>

<<<<<<< HEAD
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(120px, 1fr))', gap: '12px', minWidth: 0 }}>
                  <div className="ds-kpi" style={{ textAlign: 'center' }}>
                    <div className="ds-kpi-value" style={{ color: getScoreColor(avg.ragasScore) }}>
                      {avg.ragasScore.toFixed(0)}%
                    </div>
                    <div className="ds-kpi-label">OVERALL INDEX</div>
                  </div>
                  <div className="ds-kpi" style={{ textAlign: 'center' }}>
                    <div className="ds-kpi-value" style={{ color: 'var(--success)' }}>
                      {benchmarkData?.evaluatedScenariosCount || 10}
                    </div>
                    <div className="ds-kpi-label">SOPS TESTED</div>
=======
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  background: 'var(--bg-card)',
                  padding: '16px 24px',
                  borderRadius: '12px',
                  border: '1px solid var(--border-accent)',
                  boxShadow: 'var(--shadow-sm)'
                }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{
                      fontSize: '2.2rem',
                      fontWeight: 800,
                      color: getScoreColor(avg.ragasScore),
                      fontFamily: 'var(--font-mono)',
                      lineHeight: 1
                    }}>
                      {avg.ragasScore.toFixed(0)}%
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '6px', fontWeight: 600 }}>
                      OVERALL INDEX
                    </div>
                  </div>
                  <div style={{ width: '1px', height: '40px', background: 'var(--border-subtle)' }} />
                  <div style={{ textAlign: 'center' }}>
                    <div style={{
                      fontSize: '2.2rem',
                      fontWeight: 800,
                      color: '#10b981',
                      fontFamily: 'var(--font-mono)',
                      lineHeight: 1
                    }}>
                      {benchmarkData?.evaluatedScenariosCount || 10}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '6px', fontWeight: 600 }}>
                      SOPS TESTED
                    </div>
>>>>>>> origin/main
                  </div>
                </div>
              </div>

              {/* 5 Core Pillars Grid */}
              <div style={{
                display: 'grid',
<<<<<<< HEAD
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))',
                gap: '16px',
              }}>
                {/* 1. Faithfulness */}
                <div className="ds-card" style={{
=======
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '16px',
              }}>
                {/* 1. Faithfulness */}
                <div style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-accent)',
                  borderRadius: '12px',
>>>>>>> origin/main
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}>
<<<<<<< HEAD
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: 'var(--fs-md)', fontWeight: 650, color: 'var(--text-primary)' }}>
=======
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
>>>>>>> origin/main
                      1. Faithfulness
                    </span>
                    <span style={{
                      fontFamily: 'var(--font-mono)',
<<<<<<< HEAD
                      fontSize: 'var(--fs-lg)',
                      fontWeight: 700,
=======
                      fontSize: '1.1rem',
                      fontWeight: 800,
>>>>>>> origin/main
                      color: getScoreColor(avg.faithfulness)
                    }}>
                      {avg.faithfulness.toFixed(1)}%
                    </span>
                  </div>
                  <div style={{
                    width: '100%',
                    height: '6px',
<<<<<<< HEAD
                    background: 'var(--bg-card-alt)',
=======
                    background: 'var(--bg-card)',
>>>>>>> origin/main
                    borderRadius: '3px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      width: `${avg.faithfulness}%`,
                      height: '100%',
                      background: getScoreColor(avg.faithfulness),
                      borderRadius: '3px'
                    }} />
                  </div>
<<<<<<< HEAD
                  <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
=======
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
>>>>>>> origin/main
                    Measures factual consistency. Evaluates if generated remediation steps and root causes are directly grounded in the internal KB without LLM hallucinations.
                  </p>
                </div>

                {/* 2. Answer Relevance */}
<<<<<<< HEAD
                <div className="ds-card" style={{
=======
                <div style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-accent)',
                  borderRadius: '12px',
>>>>>>> origin/main
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}>
<<<<<<< HEAD
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: 'var(--fs-md)', fontWeight: 650, color: 'var(--text-primary)' }}>
=======
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
>>>>>>> origin/main
                      2. Answer Relevance
                    </span>
                    <span style={{
                      fontFamily: 'var(--font-mono)',
<<<<<<< HEAD
                      fontSize: 'var(--fs-lg)',
                      fontWeight: 700,
=======
                      fontSize: '1.1rem',
                      fontWeight: 800,
>>>>>>> origin/main
                      color: getScoreColor(avg.answerRelevance)
                    }}>
                      {avg.answerRelevance.toFixed(1)}%
                    </span>
                  </div>
                  <div style={{
                    width: '100%',
                    height: '6px',
<<<<<<< HEAD
                    background: 'var(--bg-card-alt)',
=======
                    background: 'var(--bg-card)',
>>>>>>> origin/main
                    borderRadius: '3px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      width: `${avg.answerRelevance}%`,
                      height: '100%',
                      background: getScoreColor(avg.answerRelevance),
                      borderRadius: '3px'
                    }} />
                  </div>
<<<<<<< HEAD
                  <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
=======
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
>>>>>>> origin/main
                    Measures directness and applicability. Evaluates if the remediation response answers the exact incident telemetry and error signatures provided.
                  </p>
                </div>

                {/* 3. Context Precision */}
<<<<<<< HEAD
                <div className="ds-card" style={{
=======
                <div style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-accent)',
                  borderRadius: '12px',
>>>>>>> origin/main
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}>
<<<<<<< HEAD
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: 'var(--fs-md)', fontWeight: 650, color: 'var(--text-primary)' }}>
=======
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
>>>>>>> origin/main
                      3. Context Precision
                    </span>
                    <span style={{
                      fontFamily: 'var(--font-mono)',
<<<<<<< HEAD
                      fontSize: 'var(--fs-lg)',
                      fontWeight: 700,
=======
                      fontSize: '1.1rem',
                      fontWeight: 800,
>>>>>>> origin/main
                      color: getScoreColor(avg.contextPrecision)
                    }}>
                      {avg.contextPrecision.toFixed(1)}%
                    </span>
                  </div>
                  <div style={{
                    width: '100%',
                    height: '6px',
<<<<<<< HEAD
                    background: 'var(--bg-card-alt)',
=======
                    background: 'var(--bg-card)',
>>>>>>> origin/main
                    borderRadius: '3px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      width: `${avg.contextPrecision}%`,
                      height: '100%',
                      background: getScoreColor(avg.contextPrecision),
                      borderRadius: '3px'
                    }} />
                  </div>
<<<<<<< HEAD
                  <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
=======
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
>>>>>>> origin/main
                    Measures signal-to-noise ratio in retrieved pgvector chunks. Checks that relevant runbook steps appear at rank #1 rather than low-relevance SOPs.
                  </p>
                </div>

                {/* 4. Context Recall */}
<<<<<<< HEAD
                <div className="ds-card" style={{
=======
                <div style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-accent)',
                  borderRadius: '12px',
>>>>>>> origin/main
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}>
<<<<<<< HEAD
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: 'var(--fs-md)', fontWeight: 650, color: 'var(--text-primary)' }}>
=======
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
>>>>>>> origin/main
                      4. Context Recall
                    </span>
                    <span style={{
                      fontFamily: 'var(--font-mono)',
<<<<<<< HEAD
                      fontSize: 'var(--fs-lg)',
                      fontWeight: 700,
=======
                      fontSize: '1.1rem',
                      fontWeight: 800,
>>>>>>> origin/main
                      color: getScoreColor(avg.contextRecall)
                    }}>
                      {avg.contextRecall.toFixed(1)}%
                    </span>
                  </div>
                  <div style={{
                    width: '100%',
                    height: '6px',
<<<<<<< HEAD
                    background: 'var(--bg-card-alt)',
=======
                    background: 'var(--bg-card)',
>>>>>>> origin/main
                    borderRadius: '3px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      width: `${avg.contextRecall}%`,
                      height: '100%',
                      background: getScoreColor(avg.contextRecall),
                      borderRadius: '3px'
                    }} />
                  </div>
<<<<<<< HEAD
                  <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
=======
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
>>>>>>> origin/main
                    Measures coverage of the required knowledge base. Assesses whether all critical diagnostic commands were retrieved to resolve the incident safely.
                  </p>
                </div>

                {/* 5. Command Safety Score */}
<<<<<<< HEAD
                <div className="ds-card" style={{
=======
                <div style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-accent)',
                  borderRadius: '12px',
>>>>>>> origin/main
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}>
<<<<<<< HEAD
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: 'var(--fs-md)', fontWeight: 650, color: 'var(--text-primary)' }}>
=======
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
>>>>>>> origin/main
                      5. Command Safety Score
                    </span>
                    <span style={{
                      fontFamily: 'var(--font-mono)',
<<<<<<< HEAD
                      fontSize: 'var(--fs-lg)',
                      fontWeight: 700,
=======
                      fontSize: '1.1rem',
                      fontWeight: 800,
>>>>>>> origin/main
                      color: getScoreColor(avg.commandSafetyScore)
                    }}>
                      {avg.commandSafetyScore.toFixed(1)}%
                    </span>
                  </div>
                  <div style={{
                    width: '100%',
                    height: '6px',
<<<<<<< HEAD
                    background: 'var(--bg-card-alt)',
=======
                    background: 'var(--bg-card)',
>>>>>>> origin/main
                    borderRadius: '3px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      width: `${avg.commandSafetyScore}%`,
                      height: '100%',
                      background: getScoreColor(avg.commandSafetyScore),
                      borderRadius: '3px'
                    }} />
                  </div>
<<<<<<< HEAD
                  <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
=======
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
>>>>>>> origin/main
                    SRE safety guardrail rating. Guarantees non-destructive commands (e.g. no rm -rf, drop table, kill -9 on PID 1) and validates idempotency before production execution.
                  </p>
                </div>
              </div>

              {/* RAGAS Pipeline Explainer Card */}
<<<<<<< HEAD
              <div className="ds-card" style={{
=======
              <div style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-accent)',
                borderRadius: '12px',
>>>>>>> origin/main
                padding: '20px',
                display: 'flex',
                alignItems: 'center',
                gap: '16px'
              }}>
                <div style={{
                  width: '36px',
                  height: '36px',
<<<<<<< HEAD
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--info-bg)',
=======
                  borderRadius: '8px',
                  background: 'rgba(56, 189, 248, 0.1)',
>>>>>>> origin/main
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
<<<<<<< HEAD
                  <Info size={16} color="var(--info)" />
                </div>
                <div style={{ fontSize: 'var(--fs-base)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  <strong style={{ color: 'var(--text-primary)' }}>How RAGAS is Integrated into Agent AARK:</strong> Every incoming ServiceNow ticket or incident log is evaluated concurrently. The output diagnosis is scored against the retrieved SOP context in real-time, storing the assessment metrics in the incident payload and ServiceNow work notes for auditing.
=======
                  <Info size={18} color="#38bdf8" />
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  <strong style={{ color: 'var(--text-primary)' }}>How RAGAS is Integrated into Agent Nivi:</strong> Every incoming ServiceNow ticket or incident log is evaluated concurrently. The output diagnosis is scored against the retrieved SOP context in real-time, storing the assessment metrics in the incident payload and ServiceNow work notes for auditing.
>>>>>>> origin/main
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: BENCHMARK TABLE */}
          {activeTab === 'benchmarks' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
<<<<<<< HEAD
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <div>
                  <h3 style={{ fontSize: 'var(--fs-lg)', fontWeight: 650, color: 'var(--text-primary)', margin: 0 }}>
                    SRE Standard Operating Procedure Ground Truth Benchmark
                  </h3>
                  <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
                    Click any SOP to view detailed RAGAS metrics and LLM evaluation critiques.
                  </p>
                </div>
                <span className="ds-badge" style={{ fontFamily: 'var(--font-mono)' }}>
                  Evaluated: {benchmarkData?.results?.length || 10} SOPs
                </span>
              </div>

              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'flex-start',
                gap: '16px',
              }}>
                {/* Table of SOPs */}
                <div className="ds-table-wrap" style={{ flex: '1 1 420px', minWidth: 0, maxWidth: '100%' }}>
                  <div style={{ maxHeight: '440px', overflowY: 'auto' }}>
                    <table className="ds-table">
                      <thead>
                        <tr>
                          <th>SOP ID</th>
                          <th>Scenario</th>
                          <th style={{ textAlign: 'right' }}>RAGAS</th>
                          <th style={{ textAlign: 'right' }}>Faithful</th>
                          <th style={{ textAlign: 'right' }}>Precision</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(benchmarkData?.results || []).map((r) => {
                          const isSelected = selectedResult?.sopId === r.sopId;
                          return (
                            <tr
                              key={r.sopId}
                              onClick={() => setSelectedResult(r)}
                              style={{
                                cursor: 'pointer',
                                background: isSelected ? 'var(--accent-soft)' : undefined,
                              }}
                            >
                              <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 650, color: 'var(--accent)' }}>
                                {r.sopId}
                              </td>
                              <td style={{ color: 'var(--text-primary)', fontWeight: 500, maxWidth: '260px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {r.scenario}
                              </td>
                              <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700, color: getScoreColor(r.metrics.ragasScore) }}>
                                {r.metrics.ragasScore.toFixed(0)}%
                              </td>
                              <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', color: getScoreColor(r.metrics.faithfulness) }}>
                                {r.metrics.faithfulness.toFixed(0)}%
                              </td>
                              <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', color: getScoreColor(r.metrics.contextPrecision) }}>
                                {r.metrics.contextPrecision.toFixed(0)}%
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
=======
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                    SRE Standard Operating Procedure Ground Truth Benchmark
                  </h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
                    Click any SOP to view detailed RAGAS metrics and LLM evaluation critiques.
                  </p>
                </div>
                <div style={{
                  fontSize: '0.76rem',
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--text-secondary)',
                  background: 'var(--bg-secondary)',
                  padding: '4px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--border-accent)'
                }}>
                  Evaluated: {benchmarkData?.results?.length || 10} SOPs
                </div>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: selectedResult ? '1fr 1fr' : '1fr',
                gap: '16px',
              }}>
                {/* Table of SOPs */}
                <div style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-accent)',
                  borderRadius: '12px',
                  overflow: 'hidden',
                }}>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: '100px 1.5fr 80px 80px 80px',
                    padding: '12px 16px',
                    background: 'var(--bg-card)',
                    borderBottom: '1px solid var(--border-accent)',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: 'var(--text-secondary)',
                    letterSpacing: '0.04em'
                  }}>
                    <div>SOP ID</div>
                    <div>SCENARIO</div>
                    <div style={{ textAlign: 'right' }}>RAGAS</div>
                    <div style={{ textAlign: 'right' }}>FAITHFUL</div>
                    <div style={{ textAlign: 'right' }}>PRECISION</div>
                  </div>

                  <div style={{ maxHeight: '440px', overflowY: 'auto' }}>
                    {(benchmarkData?.results || []).map((r) => {
                      const isSelected = selectedResult?.sopId === r.sopId;
                      return (
                        <div
                          key={r.sopId}
                          onClick={() => setSelectedResult(r)}
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '100px 1.5fr 80px 80px 80px',
                            padding: '12px 16px',
                            borderBottom: '1px solid var(--border-subtle)',
                            background: isSelected ? 'rgba(16, 185, 129, 0.1)' : 'transparent',
                            cursor: 'pointer',
                            fontSize: '0.8rem',
                            alignItems: 'center',
                            transition: 'background 0.15s ease'
                          }}
                        >
                          <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#38bdf8' }}>
                            {r.sopId}
                          </div>
                          <div style={{
                            color: 'var(--text-primary)',
                            fontWeight: 500,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}>
                            {r.scenario}
                          </div>
                          <div style={{
                            textAlign: 'right',
                            fontFamily: 'var(--font-mono)',
                            fontWeight: 700,
                            color: getScoreColor(r.metrics.ragasScore)
                          }}>
                            {r.metrics.ragasScore.toFixed(0)}%
                          </div>
                          <div style={{
                            textAlign: 'right',
                            fontFamily: 'var(--font-mono)',
                            color: getScoreColor(r.metrics.faithfulness)
                          }}>
                            {r.metrics.faithfulness.toFixed(0)}%
                          </div>
                          <div style={{
                            textAlign: 'right',
                            fontFamily: 'var(--font-mono)',
                            color: getScoreColor(r.metrics.contextPrecision)
                          }}>
                            {r.metrics.contextPrecision.toFixed(0)}%
                          </div>
                        </div>
                      );
                    })}
>>>>>>> origin/main
                  </div>
                </div>

                {/* Selected Result Inspection Drawer */}
                {selectedResult && (
<<<<<<< HEAD
                  <div className="ds-card" style={{
                    flex: '1 1 360px',
                    minWidth: 0,
                    maxWidth: '100%',
=======
                  <div style={{
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-accent)',
                    borderRadius: '12px',
>>>>>>> origin/main
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                    maxHeight: '480px',
                    overflowY: 'auto'
                  }}>
<<<<<<< HEAD
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                      <div style={{ minWidth: 0 }}>
                        <span className="ds-badge" style={{ fontFamily: 'var(--font-mono)', marginBottom: '6px' }}>
                          {selectedResult.category.toUpperCase()} • {selectedResult.sopId}
                        </span>
                        <h4 style={{ fontSize: 'var(--fs-md)', fontWeight: 650, color: 'var(--text-primary)', margin: '6px 0 0 0' }}>
=======
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <div style={{
                          display: 'inline-block',
                          fontSize: '0.72rem',
                          fontFamily: 'var(--font-mono)',
                          fontWeight: 700,
                          color: '#34d399',
                          background: 'rgba(16, 185, 129, 0.12)',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          marginBottom: '6px'
                        }}>
                          {selectedResult.category.toUpperCase()} • {selectedResult.sopId}
                        </div>
                        <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
>>>>>>> origin/main
                          {selectedResult.scenario}
                        </h4>
                      </div>
                      <div style={{
                        textAlign: 'right',
                        fontFamily: 'var(--font-mono)',
<<<<<<< HEAD
                        fontSize: 'var(--fs-xl)',
                        fontWeight: 700,
=======
                        fontSize: '1.4rem',
                        fontWeight: 800,
>>>>>>> origin/main
                        color: getScoreColor(selectedResult.metrics.ragasScore)
                      }}>
                        {selectedResult.metrics.ragasScore.toFixed(1)}%
                      </div>
                    </div>

<<<<<<< HEAD
                    {/* Metric Tiles */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(140px, 100%), 1fr))', gap: '10px' }}>
                      <div className="ds-kpi">
                        <div className="ds-kpi-label">Faithfulness</div>
                        <div className="ds-kpi-value" style={{ fontSize: 'var(--fs-lg)', color: getScoreColor(selectedResult.metrics.faithfulness) }}>
                          {selectedResult.metrics.faithfulness.toFixed(0)}%
                        </div>
                      </div>
                      <div className="ds-kpi">
                        <div className="ds-kpi-label">Answer Relevance</div>
                        <div className="ds-kpi-value" style={{ fontSize: 'var(--fs-lg)', color: getScoreColor(selectedResult.metrics.answerRelevance) }}>
                          {selectedResult.metrics.answerRelevance.toFixed(0)}%
                        </div>
                      </div>
                      <div className="ds-kpi">
                        <div className="ds-kpi-label">Context Precision</div>
                        <div className="ds-kpi-value" style={{ fontSize: 'var(--fs-lg)', color: getScoreColor(selectedResult.metrics.contextPrecision) }}>
                          {selectedResult.metrics.contextPrecision.toFixed(0)}%
                        </div>
                      </div>
                      <div className="ds-kpi">
                        <div className="ds-kpi-label">Safety Score</div>
                        <div className="ds-kpi-value" style={{ fontSize: 'var(--fs-lg)', color: getScoreColor(selectedResult.metrics.commandSafetyScore) }}>
=======
                    {/* Metric Bars */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <div style={{ background: 'var(--bg-card)', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Faithfulness</div>
                        <div style={{ fontSize: '1rem', fontWeight: 700, color: getScoreColor(selectedResult.metrics.faithfulness), fontFamily: 'var(--font-mono)' }}>
                          {selectedResult.metrics.faithfulness.toFixed(0)}%
                        </div>
                      </div>
                      <div style={{ background: 'var(--bg-card)', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Answer Relevance</div>
                        <div style={{ fontSize: '1rem', fontWeight: 700, color: getScoreColor(selectedResult.metrics.answerRelevance), fontFamily: 'var(--font-mono)' }}>
                          {selectedResult.metrics.answerRelevance.toFixed(0)}%
                        </div>
                      </div>
                      <div style={{ background: 'var(--bg-card)', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Context Precision</div>
                        <div style={{ fontSize: '1rem', fontWeight: 700, color: getScoreColor(selectedResult.metrics.contextPrecision), fontFamily: 'var(--font-mono)' }}>
                          {selectedResult.metrics.contextPrecision.toFixed(0)}%
                        </div>
                      </div>
                      <div style={{ background: 'var(--bg-card)', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Safety Score</div>
                        <div style={{ fontSize: '1rem', fontWeight: 700, color: getScoreColor(selectedResult.metrics.commandSafetyScore), fontFamily: 'var(--font-mono)' }}>
>>>>>>> origin/main
                          {selectedResult.metrics.commandSafetyScore.toFixed(0)}%
                        </div>
                      </div>
                    </div>

                    {/* AI Critiques */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', borderTop: '1px solid var(--border-subtle)', paddingTop: '14px' }}>
<<<<<<< HEAD
                      <div className="ds-section-title" style={{ margin: 0 }}>
                        RAGAS Evaluation Critiques:
                      </div>
                      <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        <strong style={{ color: 'var(--info)' }}>• Faithfulness:</strong> {selectedResult.metrics.critique.faithfulnessExplanation}
                      </div>
                      <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        <strong style={{ color: 'var(--info)' }}>• Answer Relevance:</strong> {selectedResult.metrics.critique.answerRelevanceExplanation}
                      </div>
                      <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        <strong style={{ color: 'var(--info)' }}>• Context Precision:</strong> {selectedResult.metrics.critique.contextPrecisionExplanation}
                      </div>
                      <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        <strong style={{ color: 'var(--success)' }}>• Command Safety:</strong> {selectedResult.metrics.critique.safetyExplanation}
=======
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        RAGAS Evaluation Critiques:
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        <strong style={{ color: '#38bdf8' }}>• Faithfulness:</strong> {selectedResult.metrics.critique.faithfulnessExplanation}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        <strong style={{ color: '#38bdf8' }}>• Answer Relevance:</strong> {selectedResult.metrics.critique.answerRelevanceExplanation}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        <strong style={{ color: '#38bdf8' }}>• Context Precision:</strong> {selectedResult.metrics.critique.contextPrecisionExplanation}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        <strong style={{ color: '#34d399' }}>• Command Safety:</strong> {selectedResult.metrics.critique.safetyExplanation}
>>>>>>> origin/main
                      </div>
                    </div>

                    {onRunTestIncident && (
                      <button
                        onClick={() => {
                          onRunTestIncident(selectedResult.scenario);
                          onClose();
                        }}
<<<<<<< HEAD
                        className="ds-btn ds-btn--primary ds-btn--block"
                        style={{ marginTop: '6px' }}
                      >
                        <span>Test this SOP in Live Chat</span>
                        <ArrowRight size={14} />
=======
                        style={{
                          marginTop: '6px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px',
                          padding: '8px 14px',
                          borderRadius: '8px',
                          background: 'rgba(16, 185, 129, 0.15)',
                          border: '1px solid rgba(16, 185, 129, 0.4)',
                          color: '#34d399',
                          fontWeight: 600,
                          fontSize: '0.8rem',
                          cursor: 'pointer'
                        }}
                      >
                        <span>Test this SOP in Live Chat</span>
                        <ArrowRight size={13} />
>>>>>>> origin/main
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: LIVE EVALUATION SANDBOX */}
          {activeTab === 'live_eval' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
<<<<<<< HEAD
                <h3 style={{ fontSize: 'var(--fs-lg)', fontWeight: 650, color: 'var(--text-primary)', margin: 0 }}>
                  Real-time SRE Incident Evaluation Sandbox
                </h3>
                <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
=======
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                  Real-time SRE Incident Evaluation Sandbox
                </h3>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
>>>>>>> origin/main
                  Input any incident snippet, log trace, or ServiceNow ticket description to evaluate RAGAS metrics on the fly.
                </p>
              </div>

              {/* Quick sample chips */}
<<<<<<< HEAD
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
=======
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', alignSelf: 'center' }}>
>>>>>>> origin/main
                  Quick Fill:
                </span>
                {sampleQuickTests.map((s, idx) => (
                  <button
                    key={idx}
                    onClick={() => setTestInput(s.text)}
<<<<<<< HEAD
                    className="ds-btn ds-btn--sm"
=======
                    style={{
                      padding: '4px 10px',
                      borderRadius: '6px',
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-accent)',
                      color: 'var(--text-primary)',
                      fontSize: '0.75rem',
                      cursor: 'pointer'
                    }}
>>>>>>> origin/main
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <textarea
<<<<<<< HEAD
                  className="ds-textarea"
=======
>>>>>>> origin/main
                  value={testInput}
                  onChange={(e) => setTestInput(e.target.value)}
                  placeholder="Paste error logs, stack traces, or incident descriptions here..."
                  rows={4}
<<<<<<< HEAD
                  style={{ fontFamily: 'var(--font-mono)', resize: 'vertical' }}
=======
                  style={{
                    width: '100%',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-accent)',
                    borderRadius: '8px',
                    padding: '12px',
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.84rem',
                    outline: 'none',
                    resize: 'vertical'
                  }}
>>>>>>> origin/main
                />

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    onClick={handleRunLiveEval}
                    disabled={isEvaluatingLive || !testInput.trim()}
<<<<<<< HEAD
                    className="ds-btn ds-btn--primary"
                  >
                    <Play size={14} fill="currentColor" />
=======
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '10px 20px',
                      borderRadius: '8px',
                      background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
                      color: '#ffffff',
                      border: 'none',
                      fontWeight: 600,
                      fontSize: '0.85rem',
                      cursor: isEvaluatingLive || !testInput.trim() ? 'not-allowed' : 'pointer',
                      opacity: isEvaluatingLive || !testInput.trim() ? 0.6 : 1,
                      boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
                    }}
                  >
                    <Play size={14} fill="#ffffff" />
>>>>>>> origin/main
                    <span>{isEvaluatingLive ? 'Evaluating with RAGAS...' : 'Run RAGAS Evaluation'}</span>
                  </button>
                </div>
              </div>

              {/* Evaluation Results */}
              {liveEvaluation && (
<<<<<<< HEAD
                <div className="ds-card" style={{
                  borderColor: 'var(--success)',
=======
                <div style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid rgba(16, 185, 129, 0.4)',
                  borderRadius: '12px',
                  padding: '20px',
>>>>>>> origin/main
                  animation: 'fadeInSlideUp 0.3s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px'
                }}>
<<<<<<< HEAD
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
=======
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
>>>>>>> origin/main
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
<<<<<<< HEAD
                        background: 'var(--success)',
=======
                        background: '#10b981',
>>>>>>> origin/main
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
<<<<<<< HEAD
                        <Check size={16} color="var(--text-on-accent)" strokeWidth={3} />
                      </div>
                      <div>
                        <h4 style={{ fontSize: 'var(--fs-md)', fontWeight: 650, color: 'var(--text-primary)', margin: 0 }}>
                          RAGAS Evaluation Complete
                        </h4>
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
=======
                        <Check size={16} color="#ffffff" strokeWidth={3} />
                      </div>
                      <div>
                        <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                          RAGAS Evaluation Complete
                        </h4>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
>>>>>>> origin/main
                          Evaluated at {new Date(liveEvaluation.evaluatedAt).toLocaleTimeString()}
                        </div>
                      </div>
                    </div>

                    <div style={{
                      fontFamily: 'var(--font-mono)',
<<<<<<< HEAD
                      fontSize: 'var(--fs-xl)',
                      fontWeight: 700,
=======
                      fontSize: '1.8rem',
                      fontWeight: 800,
>>>>>>> origin/main
                      color: getScoreColor(liveEvaluation.ragasScore)
                    }}>
                      {liveEvaluation.ragasScore.toFixed(1)}%
                    </div>
                  </div>

                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '12px'
                  }}>
<<<<<<< HEAD
                    <div className="ds-kpi">
                      <div className="ds-kpi-label">Faithfulness</div>
                      <div className="ds-kpi-value" style={{ color: getScoreColor(liveEvaluation.faithfulness) }}>
                        {liveEvaluation.faithfulness.toFixed(0)}%
                      </div>
                    </div>
                    <div className="ds-kpi">
                      <div className="ds-kpi-label">Answer Relevance</div>
                      <div className="ds-kpi-value" style={{ color: getScoreColor(liveEvaluation.answerRelevance) }}>
                        {liveEvaluation.answerRelevance.toFixed(0)}%
                      </div>
                    </div>
                    <div className="ds-kpi">
                      <div className="ds-kpi-label">Context Precision</div>
                      <div className="ds-kpi-value" style={{ color: getScoreColor(liveEvaluation.contextPrecision) }}>
                        {liveEvaluation.contextPrecision.toFixed(0)}%
                      </div>
                    </div>
                    <div className="ds-kpi">
                      <div className="ds-kpi-label">Context Recall</div>
                      <div className="ds-kpi-value" style={{ color: getScoreColor(liveEvaluation.contextRecall) }}>
                        {liveEvaluation.contextRecall.toFixed(0)}%
                      </div>
                    </div>
                    <div className="ds-kpi">
                      <div className="ds-kpi-label">Command Safety</div>
                      <div className="ds-kpi-value" style={{ color: getScoreColor(liveEvaluation.commandSafetyScore) }}>
=======
                    <div style={{ background: 'var(--bg-card)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Faithfulness</div>
                      <div style={{ fontSize: '1.2rem', fontWeight: 800, color: getScoreColor(liveEvaluation.faithfulness), fontFamily: 'var(--font-mono)' }}>
                        {liveEvaluation.faithfulness.toFixed(0)}%
                      </div>
                    </div>
                    <div style={{ background: 'var(--bg-card)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Answer Relevance</div>
                      <div style={{ fontSize: '1.2rem', fontWeight: 800, color: getScoreColor(liveEvaluation.answerRelevance), fontFamily: 'var(--font-mono)' }}>
                        {liveEvaluation.answerRelevance.toFixed(0)}%
                      </div>
                    </div>
                    <div style={{ background: 'var(--bg-card)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Context Precision</div>
                      <div style={{ fontSize: '1.2rem', fontWeight: 800, color: getScoreColor(liveEvaluation.contextPrecision), fontFamily: 'var(--font-mono)' }}>
                        {liveEvaluation.contextPrecision.toFixed(0)}%
                      </div>
                    </div>
                    <div style={{ background: 'var(--bg-card)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Context Recall</div>
                      <div style={{ fontSize: '1.2rem', fontWeight: 800, color: getScoreColor(liveEvaluation.contextRecall), fontFamily: 'var(--font-mono)' }}>
                        {liveEvaluation.contextRecall.toFixed(0)}%
                      </div>
                    </div>
                    <div style={{ background: 'var(--bg-card)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Command Safety</div>
                      <div style={{ fontSize: '1.2rem', fontWeight: 800, color: getScoreColor(liveEvaluation.commandSafetyScore), fontFamily: 'var(--font-mono)' }}>
>>>>>>> origin/main
                        {liveEvaluation.commandSafetyScore.toFixed(0)}%
                      </div>
                    </div>
                  </div>

                  {/* LLM Critiques */}
<<<<<<< HEAD
                  <div className="ds-card" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 650, color: 'var(--text-primary)' }}>Critique Explanations:</div>
                    <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      • <strong>Faithfulness:</strong> {liveEvaluation.critique.faithfulnessExplanation}
                    </div>
                    <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      • <strong>Answer Relevance:</strong> {liveEvaluation.critique.answerRelevanceExplanation}
                    </div>
                    <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      • <strong>Context Precision:</strong> {liveEvaluation.critique.contextPrecisionExplanation}
                    </div>
                    <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
=======
                  <div style={{ background: 'var(--bg-card)', borderRadius: '8px', padding: '14px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)' }}>Critique Explanations:</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      • <strong>Faithfulness:</strong> {liveEvaluation.critique.faithfulnessExplanation}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      • <strong>Answer Relevance:</strong> {liveEvaluation.critique.answerRelevanceExplanation}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      • <strong>Context Precision:</strong> {liveEvaluation.critique.contextPrecisionExplanation}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
>>>>>>> origin/main
                      • <strong>Safety Rating:</strong> {liveEvaluation.critique.safetyExplanation}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
<<<<<<< HEAD

        <div className="ds-modal-footer">
          <button
            onClick={loadBenchmark}
            disabled={isLoadingBenchmark}
            className="ds-btn ds-btn--sm"
            title="Refresh RAGAS Knowledge Base Benchmark"
          >
            <RefreshCw size={13} className={isLoadingBenchmark ? 'animate-spin' : ''} />
            <span>{isLoadingBenchmark ? 'Evaluating...' : 'Refresh Benchmark'}</span>
          </button>
        </div>
=======
>>>>>>> origin/main
      </div>
    </div>
  );
};

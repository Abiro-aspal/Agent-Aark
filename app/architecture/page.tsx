'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Server,
  Cloud,
  Layers,
  ShieldCheck,
  Zap,
  CheckCircle2,
  Bell,
  Cpu,
  Database,
  Terminal,
  ExternalLink,
  Sliders,
  Maximize2,
  Copy,
  Check,
} from 'lucide-react';

type DotTone = 'success' | 'warning' | 'danger' | 'info';

function ComponentPanel({ tone, title, desc }: { tone: DotTone; title: string; desc: string }) {
  return (
    <div className="ds-card" style={{ padding: '12px 14px', boxShadow: 'none', background: 'var(--bg-card-alt)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span className={`ds-status-dot ds-status-dot--${tone}`} aria-hidden="true" />
        <div style={{ fontWeight: 600, fontSize: 'var(--fs-base)', color: 'var(--text-primary)' }}>{title}</div>
      </div>
      <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)', marginTop: '4px', lineHeight: 1.5 }}>
        {desc}
      </div>
    </div>
  );
}

const connectorStyle: React.CSSProperties = {
  flex: '0 0 24px',
  height: '2px',
  alignSelf: 'center',
  background: 'var(--border-hover)',
  borderRadius: 'var(--radius-pill)',
};

export default function ArchitecturePage() {
  const [copied, setCopied] = useState(false);
  const [activeStep, setActiveStep] = useState<number | null>(null);

  const steps = [
    {
      num: 1,
      title: 'Alarm Triggered',
      desc: 'AWS CloudWatch detects elevated CPU on EC2 instance agent-lnx-01 and triggers a ServiceNow Incident.',
      color: '#ef4444',
    },
    {
      num: 2,
      title: 'Auto-Ingest & Triage',
      desc: 'Agent AARK background worker ingests the record, queries pgvector RAG runbooks, and formulates remediation plan.',
      color: '#3b82f6',
    },
    {
      num: 3,
      title: 'Non-Invasive Diagnostic',
      desc: 'AWS SSM Diagnostics Agent executes read-only uptime and process tree checks via Systems Manager without SSH.',
      color: '#8b5cf6',
    },
    {
      num: 4,
      title: 'SRE Safety Approval Gate',
      desc: 'Step 7 Human-in-the-Loop gate pauses destructive action. Strictly protects systemd (PID 1) and system daemons.',
      color: '#f59e0b',
    },
    {
      num: 5,
      title: 'SSM Remediation & Verify',
      desc: 'AWS SSM terminates runaway process (kill -9 <PID>) and verifies host CPU normalization back to nominal load.',
      color: '#10b981',
    },
    {
      num: 6,
      title: 'Resolution & SNS Broadcast',
      desc: 'ServiceNow Lifecycle Agent marks incident Resolved (State 6) and dispatches resolution email via AWS SNS.',
      color: '#06b6d4',
    },
  ];

  const stepTone = (num: number): DotTone => {
    if (num === 1) return 'danger';
    if (num === 4) return 'warning';
    if (num === 6) return 'success';
    return 'info';
  };

  return (
    <div className="ds-page" style={{ padding: '24px', maxWidth: '1380px', margin: '0 auto' }}>
      <div className="ds-page-header">
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', flexWrap: 'wrap', minWidth: 0 }}>
          <div className="ds-toolbar">
            <Link href="/" className="ds-btn ds-btn--ghost ds-btn--sm">
              <ArrowLeft size={14} />
              <span>Chat</span>
            </Link>
            <Link href="/dashboard" className="ds-btn ds-btn--ghost ds-btn--sm">
              <span>ITSM Dashboard</span>
            </Link>
          </div>
          <div style={{ minWidth: 0 }}>
            <h1 className="ds-title">Agent AARK: Enterprise SRE Architecture Slide</h1>
            <p className="ds-subtitle">
              Presentation-ready interactive architecture diagram for executive &amp; technical reviews
            </p>
          </div>
        </div>

        <span className="ds-badge ds-badge--success">Presentation Mode Ready (16:9)</span>
      </div>

      <div className="ds-card ds-card-body" style={{ padding: '24px' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
          <span className="ds-badge ds-badge--info" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            System Topology &amp; Automation Workflow
          </span>
          <h2 style={{ fontSize: 'var(--fs-2xl)', fontWeight: 650, margin: 0, letterSpacing: '-0.01em', color: 'var(--text-primary)', lineHeight: 1.3 }}>
            Agent AARK: Autonomous Multi-Agent SRE Platform
          </h2>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--fs-md)' }}>
            Real-time ServiceNow ITSM integration &bull; AWS Systems Manager automation &bull; NVIDIA Nemotron RAG reasoning
          </p>
        </div>

        <div
          role="region"
          aria-label="Architecture diagram"
          tabIndex={0}
          style={{ overflowX: 'auto', paddingBottom: '8px' }}
        >
          <div style={{ minWidth: '960px', display: 'flex', flexDirection: 'column' }}>
            {/* Layer row: three pillars joined by connectors */}
            <div style={{ display: 'flex', alignItems: 'stretch', gap: '0' }}>
              <div className="ds-card ds-card-body" style={{ flex: '1.1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-soft)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Layers size={18} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'var(--text-primary)' }}>SRE Control Plane</h3>
                    <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>Next.js 15 Presentation Layer</span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <ComponentPanel
                    tone="info"
                    title="SRE Copilot Chat UI"
                    desc="Interactive incident investigation, streaming logs, RAG grounding"
                  />
                  <ComponentPanel
                    tone="warning"
                    title="Emergency Alert Modal"
                    desc="Targeted P1/P2 popups & Step 7 Human-in-the-Loop authorization gate"
                  />
                  <ComponentPanel
                    tone="success"
                    title="ServiceNow Operations Hub"
                    desc="KPI cards, workload per engineer, ticket drill-downs, Recharts analytics"
                  />
                </div>
              </div>

              <div aria-hidden="true" style={connectorStyle} />

              <div className="ds-card ds-card-body" style={{ flex: '1.3 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-soft)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Cpu size={18} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'var(--text-primary)' }}>Multi-Agent AI Core</h3>
                    <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>Orchestrator &amp; Swarm</span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <ComponentPanel
                    tone="info"
                    title="NVIDIA Nemotron-3 Ultra 550B"
                    desc="Root-cause analysis, reasoning, and automated playbook generation"
                  />
                  <ComponentPanel
                    tone="info"
                    title="pgvector Hybrid RAG Store"
                    desc="Reciprocal Rank Fusion (RRF) matching SOP runbooks (RB-011 High CPU)"
                  />
                  <ComponentPanel
                    tone="info"
                    title="6-Agent SRE Swarm"
                    desc="Telemetry, Diagnostics, Safety Gate, Remediation, Lifecycle & SNS"
                  />
                </div>
              </div>

              <div aria-hidden="true" style={connectorStyle} />

              <div className="ds-card ds-card-body" style={{ flex: '1.1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-soft)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Cloud size={18} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'var(--text-primary)' }}>Cloud &amp; ITSM Tier</h3>
                    <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>AWS &amp; ServiceNow Infrastructure</span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <ComponentPanel
                    tone="success"
                    title="ServiceNow Platform (dev336990)"
                    desc="REST Table API, active triage queue, verified State 6 (Resolved) transition"
                  />
                  <ComponentPanel
                    tone="warning"
                    title="AWS EC2 Linux Server (agent-lnx-01)"
                    desc="Target instance i-08fd130ed7f937022, agentless SSM commands"
                  />
                  <ComponentPanel
                    tone="info"
                    title="AWS CloudWatch & SNS"
                    desc="Real-time CPU metric alarms & SRE on-call email notification topic"
                  />
                </div>
              </div>
            </div>

            <div aria-hidden="true" style={{ width: '2px', height: '24px', background: 'var(--border-hover)', alignSelf: 'center', borderRadius: 'var(--radius-pill)' }} />

            {/* Numbered flow sequence */}
            <div className="ds-card ds-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="ds-card-title">End-to-End Automated SRE Incident Lifecycle (Numbered Sequence)</div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: '12px' }}>
                {steps.map((st) => {
                  const active = activeStep === st.num;
                  return (
                    <button
                      key={st.num}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setActiveStep(activeStep === st.num ? null : st.num)}
                      className="ds-card"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                        padding: '12px',
                        textAlign: 'left',
                        font: 'inherit',
                        color: 'inherit',
                        cursor: 'pointer',
                        background: active ? 'var(--accent-soft)' : 'var(--bg-card-alt)',
                        borderColor: active ? 'var(--border-focus)' : 'var(--border-accent)',
                        boxShadow: 'none',
                        transition: 'background 0.15s ease, border-color 0.15s ease',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '22px',
                            height: '22px',
                            borderRadius: '50%',
                            background: st.color,
                            color: 'var(--text-on-accent)',
                            fontWeight: 700,
                            fontSize: 'var(--fs-xs)',
                            flexShrink: 0,
                          }}
                        >
                          {st.num}
                        </span>
                        <span className={`ds-status-dot ds-status-dot--${stepTone(st.num)}`} aria-hidden="true" />
                      </div>
                      <div style={{ fontWeight: 600, fontSize: 'var(--fs-base)', color: 'var(--text-primary)' }}>{st.title}</div>
                      <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)', lineHeight: 1.5 }}>{st.desc}</div>
                    </button>
                  );
                })}
              </div>

              <div className="ds-toolbar" style={{ gap: '16px', paddingTop: '12px', borderTop: '1px solid var(--border-subtle)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)' }}>
                  <span className="ds-status-dot ds-status-dot--danger" aria-hidden="true" />
                  Incident trigger
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)' }}>
                  <span className="ds-status-dot ds-status-dot--warning" aria-hidden="true" />
                  Human approval gate
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)' }}>
                  <span className="ds-status-dot ds-status-dot--info" aria-hidden="true" />
                  Automated agent step
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)' }}>
                  <span className="ds-status-dot ds-status-dot--success" aria-hidden="true" />
                  Resolution
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

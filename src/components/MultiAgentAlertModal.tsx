'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Zap,
  CheckCircle2,
  X,
  Server,
  Activity,
  ShieldAlert,
  Send,
  ExternalLink,
  Loader2,
  Terminal,
} from 'lucide-react';
import { MultiAgentStep } from '@/lib/agent/multiAgentOrchestrator';

export interface AlertIncidentData {
  number: string;
  sys_id?: string;
  title: string;
  description?: string;
  instanceId?: string;
  priority?: string;
  state?: string;
  servicenowUrl?: string;
}

interface MultiAgentAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  incident: AlertIncidentData | null;
  onResolved?: (incidentNumber: string) => void;
  onViewInApprovals?: () => void;
}

export function MultiAgentAlertModal({
  isOpen,
  onClose,
  incident,
  onResolved,
  onViewInApprovals,
}: MultiAgentAlertModalProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [steps, setSteps] = useState<MultiAgentStep[]>([]);
  const [approvalData, setApprovalData] = useState<{
    pid: string;
    cmd: string;
    cpu: number;
    instanceId: string;
  } | null>(null);
  const [approvalId, setApprovalId] = useState<string | null>(null);
  const [isResolved, setIsResolved] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState(false);

  if (!isOpen || !incident) return null;

  const instanceId =
    incident.instanceId ||
    incident.title.match(/i-[0-9a-fA-F]+/)?.[0] ||
    incident.description?.match(/i-[0-9a-fA-F]+/)?.[0] ||
    'i-08fd130ed7f937022';

  const handleStartRemediation = async () => {
    setIsRunning(true);
    setSteps([
      {
        agentName: 'Multi-Agent Supervisor',
        stepNumber: 1,
        toolUsed: 'orchestrator.init',
        status: 'running',
        details: `Initializing multi-agent pipeline for ${incident.number} on EC2 ${instanceId}...`,
        timestamp: new Date().toLocaleTimeString(),
      },
    ]);

    try {
      const res = await fetch('/api/servicenow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'multi_agent_remediate',
          recordNumber: incident.number,
        }),
      });

      const data = await res.json();
      if (data.steps) setSteps(data.steps);

      if (data.requiresApproval && data.approvalData) {
        setApprovalData(data.approvalData);
        setApprovalId(data.approvalId || null);
        setSummary(data.summary);
      } else if (data.success) {
        setIsResolved(true);
        setSummary(data.summary);
        setEmailSent(data.emailDispatched ?? false);
        if (onResolved) onResolved(incident.number);
      } else {
        setSummary(data.summary || 'Remediation halted');
      }
    } catch (err: any) {
      setSummary(`Error executing multi-agent: ${err.message || String(err)}`);
    } finally {
      setIsRunning(false);
    }
  };

  const handleAuthorizeKill = async () => {
    if (!approvalData || !approvalId) return;
    setIsRunning(true);
    setApprovalId(null);

    try {
      const res = await fetch('/api/servicenow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'multi_agent_remediate',
          recordNumber: incident.number,
          approvalId,
        }),
      });

      const data = await res.json();
      if (data.steps) setSteps(data.steps);

      if (data.success && data.state === '6') {
        setIsResolved(true);
        setApprovalData(null);
        setApprovalId(null);
        setSummary(data.summary);
        setEmailSent(data.emailDispatched ?? false);
        if (onResolved) onResolved(incident.number);
      } else if (data.requiresApproval && data.approvalData) {
        setApprovalData(data.approvalData);
        setApprovalId(data.approvalId || null);
        setSummary(data.summary);
      } else {
        setSummary(data.summary || 'Failed to complete resolution');
      }
    } catch (err: any) {
      setSummary(`Error executing authorized kill: ${err.message || String(err)}`);
    } finally {
      setIsRunning(false);
    }
  };

  const isP2 = String(incident.priority || '').includes('2');
  const severityColor = isP2 ? 'var(--p2-color)' : 'var(--p1-color)';
  const severityBg = isP2 ? 'var(--p2-bg)' : 'var(--p1-bg)';

  return (
    <div className="ds-modal-overlay" style={{ zIndex: 9999 }}>
      <div
        className="ds-modal ds-modal--wide"
        style={{ borderColor: isResolved ? 'var(--success)' : severityColor }}
      >
        {/* Header Banner */}
        <div
          className={`ds-modal-header${isResolved ? '' : isP2 ? ' glow-p2' : ' glow-p1'}`}
          style={{
            background: isResolved
              ? 'color-mix(in srgb, var(--success) 10%, var(--bg-card))'
              : severityBg,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                flexShrink: 0,
                borderRadius: 'var(--radius-sm)',
                background: isResolved ? 'var(--bg-card-alt)' : 'var(--bg-card)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {isResolved ? (
                <CheckCircle2 size={20} color="var(--success)" />
              ) : (
                <AlertTriangle size={20} color={severityColor} />
              )}
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: 'var(--fs-md)',
                  fontWeight: 700,
                  letterSpacing: '0.02em',
                  color: isResolved ? 'var(--success)' : severityColor,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  flexWrap: 'wrap',
                }}
              >
                {isResolved
                  ? '✅ INCIDENT RESOLVED & VERIFIED'
                  : isP2
                  ? '⚠️ HIGH PRIORITY CLOUDWATCH ALARM (P2 - HIGH)'
                  : '🚨 CRITICAL CLOUDWATCH ALARM TRIGGERED (P1 - CRITICAL)'}
                <span className={isResolved ? 'ds-badge ds-badge--success' : isP2 ? 'badge-p2' : 'badge-p1'}>
                  {incident.number}
                </span>
              </div>
              <div className="ds-modal-description">
                Target Instance: <span style={{ color: 'var(--text-highlight)', fontFamily: 'var(--font-mono)' }}>{instanceId}</span> • Host: agent-lnx-01 (13.62.104.125)
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="ds-btn ds-btn--ghost ds-btn--icon ds-btn--sm"
            title="Close"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content Body */}
        <div className="ds-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Alarm Details Card */}
          <div className="ds-card">
            <div className="ds-card-body">
              <div className="ds-section-title" style={{ marginBottom: '6px' }}>{incident.title}</div>
              {incident.description && (
                <div
                  className="ds-hint"
                  style={{ whiteSpace: 'pre-wrap', maxHeight: '80px', overflowY: 'auto' }}
                >
                  {incident.description}
                </div>
              )}
              <div
                style={{
                  marginTop: '12px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                  gap: '10px',
                }}
              >
                <div className="ds-kpi">
                  <div className="ds-kpi-label">Priority</div>
                  <div className="ds-kpi-value" style={{ color: severityColor, fontSize: 'var(--fs-sm)' }}>
                    {incident.priority || '1 - Critical'}
                  </div>
                </div>
                <div className="ds-kpi">
                  <div className="ds-kpi-label">State</div>
                  <div
                    className="ds-kpi-value"
                    style={{ color: isResolved ? 'var(--success)' : 'var(--warning)', fontSize: 'var(--fs-sm)' }}
                  >
                    {isResolved ? 'Resolved (State 6)' : 'In Progress (State 2)'}
                  </div>
                </div>
                <div className="ds-kpi">
                  <div className="ds-kpi-label">Runbook</div>
                  <div className="ds-kpi-value" style={{ color: 'var(--accent)', fontSize: 'var(--fs-sm)' }}>
                    RB-011 (EC2 Linux High CPU)
                  </div>
                </div>
              </div>
            </div>
          </div>

          {steps.length > 0 && (
            <div className="ds-card">
              <div className="ds-card-body">
                <div className="ds-section-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Activity size={14} color="var(--accent)" />
                  Multi-Agent Execution Pipeline ({steps.length} Steps)
                </div>
                <div className="ds-table-wrap">
                  <table className="ds-table">
                    <thead>
                      <tr>
                        <th style={{ width: '40px' }}>Status</th>
                        <th>Agent</th>
                        <th>Details</th>
                        <th style={{ width: '90px' }}>Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {steps.map((s, idx) => (
                        <tr
                          key={idx}
                          style={{
                            background:
                              s.status === 'running'
                                ? 'color-mix(in srgb, var(--accent) 8%, transparent)'
                                : s.status === 'waiting_approval'
                                ? 'color-mix(in srgb, var(--warning) 12%, transparent)'
                                : undefined,
                          }}
                        >
                          <td>
                            {s.status === 'running' ? (
                              <Loader2 size={14} color="var(--accent)" className="animate-spin" />
                            ) : s.status === 'waiting_approval' ? (
                              <ShieldAlert size={14} color="var(--warning)" />
                            ) : s.status === 'failed' ? (
                              <X size={14} color="var(--danger)" />
                            ) : (
                              <CheckCircle2 size={14} color="var(--success)" />
                            )}
                          </td>
                          <td style={{ fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                            [{s.agentName}]
                          </td>
                          <td style={{ whiteSpace: 'normal', lineHeight: 1.4 }}>{s.details}</td>
                          <td className="ds-hint" style={{ whiteSpace: 'nowrap' }}>{s.timestamp}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SRE Approval Required Gate Card */}
          {approvalData && !isResolved && (
            <div className="ds-card" style={{ borderColor: 'var(--warning)' }}>
              <div className="ds-card-body">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    color: 'var(--warning)',
                    fontWeight: 700,
                    fontSize: 'var(--fs-sm)',
                  }}
                >
                  <ShieldAlert size={18} />
                  STEP 7 SRE HUMAN-IN-THE-LOOP APPROVAL REQUIRED
                </div>
                <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-primary)', margin: '8px 0 12px 0', lineHeight: 1.4 }}>
                  AWS SSM diagnostic identified runaway compute process{' '}
                  <strong style={{ color: 'var(--danger)', fontFamily: 'var(--font-mono)' }}>PID {approvalData.pid} ({approvalData.cmd})</strong>{' '}
                  consuming <strong style={{ color: 'var(--danger)' }}>{approvalData.cpu}% CPU</strong> on instance{' '}
                  <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>{approvalData.instanceId}</span>.
                </p>
                <div className="ds-code" style={{ marginBottom: '14px' }}>$ sudo kill -9 {approvalData.pid}</div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    onClick={handleAuthorizeKill}
                    disabled={isRunning || !approvalId}
                    className="ds-btn ds-btn--danger"
                  >
                    {isRunning ? <Loader2 size={15} className="animate-spin" /> : <Zap size={15} />}
                    <span>Authorize & Execute kill -9 {approvalData.pid}</span>
                  </button>
                  <button onClick={onClose} className="ds-btn ds-btn--ghost">
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Resolution Confirmation Card */}
          {isResolved && (
            <div className="ds-card" style={{ borderColor: 'var(--success)' }}>
              <div className="ds-card-body">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    color: 'var(--success)',
                    fontWeight: 700,
                    fontSize: 'var(--fs-md)',
                  }}
                >
                  <CheckCircle2 size={18} />
                  INCIDENT FULLY RESOLVED & CLOSED
                </div>
                <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-primary)', margin: '8px 0', lineHeight: 1.4 }}>
                  {summary || `Incident ${incident.number} has been resolved in ServiceNow (State 6). Host CPU utilization normalized.`}
                </p>
                {emailSent && (
                  <div
                    className="ds-hint"
                    style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px', color: 'var(--success)' }}
                  >
                    <Send size={14} />
                    <span>Resolution email dispatched to SRE on-call via AWS SNS topic.</span>
                  </div>
                )}
                {incident.servicenowUrl && (
                  <a
                    href={incident.servicenowUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="ds-btn ds-btn--ghost ds-btn--sm"
                    style={{ marginTop: '12px', color: 'var(--accent)', textDecoration: 'none' }}
                  >
                    <span>Open {incident.number} in ServiceNow</span>
                    <ExternalLink size={14} />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="ds-modal-footer ds-modal-footer--split">
          <div className="ds-hint">
            Agent AARK Multi-Agent SRE System • AWS SSM + ServiceNow + SNS
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {!isResolved && !approvalData && (
              <button onClick={handleStartRemediation} disabled={isRunning} className="ds-btn ds-btn--primary">
                {isRunning ? <Loader2 size={15} className="animate-spin" /> : <Zap size={15} />}
                <span>{isRunning ? 'Running Multi-Agent Diagnostics...' : '⚡ Multi-Agent Triage & Resolve'}</span>
              </button>
            )}
            {!isResolved && onViewInApprovals && (
              <button
                id="btn-alert-view-in-approvals"
                onClick={() => {
                  onClose();
                  onViewInApprovals();
                }}
                className="ds-btn ds-btn--ghost"
                title="View this alert in the Approvals tab"
              >
                <span>View in Approvals</span>
                <ExternalLink size={13} />
              </button>
            )}
            <button onClick={onClose} className="ds-btn ds-btn--ghost">
              {isResolved ? 'Close' : 'Dismiss'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

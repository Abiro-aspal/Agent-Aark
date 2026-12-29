'use client';

import React, { useState } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Clock,
  Server,
  Activity,
  ExternalLink,
  X,
  AlertTriangle,
  Loader2,
  Check,
  RefreshCw,
} from 'lucide-react';
import { CloudWatchApprovalItem } from '@/lib/alerts';

interface ApprovalModalProps {
  isOpen: boolean;
  onClose: () => void;
  approvals: CloudWatchApprovalItem[];
  onApprove: (item: CloudWatchApprovalItem) => Promise<void>;
  onReject: (item: CloudWatchApprovalItem, reason: string) => Promise<void>;
  isLoading?: boolean;
  onRefresh?: () => void;
}

export function ApprovalModal({
  isOpen,
  onClose,
  approvals,
  onApprove,
  onReject,
  isLoading = false,
  onRefresh,
}: ApprovalModalProps) {
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectingItem, setRejectingItem] = useState<CloudWatchApprovalItem | null>(null);
  const [rejectReason, setRejectReason] = useState('Rejected by SRE Operator: False positive or manual override requested.');

  if (!isOpen) return null;

  // Sorting: P1 first, then newest timestamp first
  const sortedApprovals = [...approvals].sort((a, b) => {
    const isAP1 = a.priority.includes('1') || a.priority.toUpperCase() === 'P1';
    const isBP1 = b.priority.includes('1') || b.priority.toUpperCase() === 'P1';
    if (isAP1 && !isBP1) return -1;
    if (!isAP1 && isBP1) return 1;
    return (b.timestampMs || 0) - (a.timestampMs || 0);
  });

  const pendingCount = approvals.filter((a) => a.status === 'pending').length;

  const handleApproveClick = async (item: CloudWatchApprovalItem) => {
    setProcessingId(item.id || item.incidentNumber);
    try {
      await onApprove(item);
    } finally {
      setProcessingId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectingItem) return;
    setProcessingId(rejectingItem.id || rejectingItem.incidentNumber);
    try {
      await onReject(rejectingItem, rejectReason);
      setRejectingItem(null);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="ds-modal-overlay" style={{ zIndex: 9998 }}>
      <div className="ds-modal ds-modal--xl">
        {/* Header */}
        <div className="ds-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                flexShrink: 0,
                borderRadius: 'var(--radius-sm)',
                background: 'var(--p1-bg)',
                border: '1px solid var(--p1-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ShieldAlert size={20} color="var(--danger)" />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <h2 className="ds-modal-title">CloudWatch High-Priority Alert Approvals</h2>
                <span className={pendingCount > 0 ? 'ds-badge ds-badge--danger' : 'ds-badge'}>
                  {pendingCount} Pending
                </span>
              </div>
              <p className="ds-modal-description">
                Review and authorize autonomous remediation actions for P1 & P2 CloudWatch CPU alerts.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            {onRefresh && (
              <button
                onClick={onRefresh}
                className="ds-btn ds-btn--ghost ds-btn--sm"
                title="Refresh Approvals"
              >
                <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
                <span>Refresh</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="ds-btn ds-btn--ghost ds-btn--icon ds-btn--sm"
              title="Close modal"
              aria-label="Close modal"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="ds-modal-body">
          {pendingCount > 0 && (
            <div className="ds-banner ds-banner--warning" style={{ marginBottom: '16px' }}>
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '1px' }} />
              <span>
                Approving starts autonomous remediation on live resources and cannot be undone automatically. Review each change before approving.
              </span>
            </div>
          )}

          {isLoading && approvals.length === 0 ? (
            <div className="ds-empty">
              <Loader2 size={32} color="var(--accent)" className="animate-spin" style={{ margin: '0 auto 12px' }} />
              <p style={{ margin: 0 }}>Loading CloudWatch approvals from ServiceNow...</p>
            </div>
          ) : sortedApprovals.length === 0 ? (
            <div className="ds-empty">
              <CheckCircle2 size={40} color="var(--success)" style={{ margin: '0 auto 12px', opacity: 0.8 }} />
              <h3 className="ds-empty-title">No pending approvals</h3>
              <p style={{ maxWidth: '440px', margin: '0 auto' }}>
                All high-priority CloudWatch CPU alerts (P1 & P2) have been reviewed or remediated. Incoming alerts will surface here in real time.
              </p>
            </div>
          ) : (
            <div>
              {/* Change Preview */}
              {(() => {
                const next = sortedApprovals.find((a) => a.status === 'pending');
                if (!next) return null;
                return (
                  <div style={{ marginBottom: '16px' }}>
                    <span className="ds-section-title" style={{ display: 'block', marginBottom: '8px' }}>
                      Next change to review
                    </span>
                    <pre className="ds-code" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
{`incident:   ${next.incidentNumber}
priority:   ${next.priority}
alarm:      ${next.alarmName}
resource:   ${next.resource}
instance:   ${next.instanceId}
cpu:        ${next.cpuPercent}
received:   ${next.timeReceived}
approve  -> run autonomous remediation on ${next.resource}
reject   -> decline and record the reason in ServiceNow`}
                    </pre>
                  </div>
                );
              })()}

              <div className="ds-table-wrap">
                <table className="ds-table">
                  <thead>
                    <tr>
                      <th>Incident</th>
                      <th>Priority</th>
                      <th>Alarm Name</th>
                      <th>Resource / Host</th>
                      <th>CPU %</th>
                      <th>Time Received</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                  {sortedApprovals.map((item) => {
                    const isP1 = item.priority.includes('1') || item.priority.toUpperCase() === 'P1';
                    const isProcessing = processingId === item.id;
                    const isPending = item.status === 'pending';

                    return (
                      <tr
                        key={item.id}
                        className={isPending ? (isP1 ? 'glow-p1' : 'glow-p2') : undefined}
                      >
                        {/* Incident Number */}
                        <td style={{ fontWeight: 600 }}>
                          {item.servicenowUrl ? (
                            <a
                              href={item.servicenowUrl}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                color: 'var(--text-highlight)',
                                textDecoration: 'none',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                              title="Open in ServiceNow"
                            >
                              <span>{item.incidentNumber}</span>
                              <ExternalLink size={14} />
                            </a>
                          ) : (
                            <span style={{ color: 'var(--text-primary)' }}>{item.incidentNumber}</span>
                          )}
                        </td>

                        {/* Priority Badge */}
                        <td>
                          <span className={isP1 ? 'badge-p1' : 'badge-p2'} style={{ whiteSpace: 'nowrap' }}>
                            {isP1 ? 'P1 - CRITICAL' : 'P2 - HIGH'}
                          </span>
                        </td>

                        {/* Alarm Name */}
                        <td style={{ color: 'var(--text-primary)', maxWidth: '200px' }}>
                          <span
                            style={{
                              display: 'block',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                            title={item.alarmName}
                          >
                            {item.alarmName}
                          </span>
                        </td>

                        {/* Resource */}
                        <td style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: 'var(--fs-sm)' }}>
                          {item.resource}
                        </td>

                        {/* CPU % */}
                        <td style={{ fontWeight: 700, color: 'var(--danger)' }}>
                          {item.cpuPercent}
                        </td>

                        {/* Time Received */}
                        <td style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                          {item.timeReceived}
                        </td>

                        {/* Status */}
                        <td>
                          {item.status === 'pending' ? (
                            <span className="ds-badge ds-badge--warning">⏳ Pending</span>
                          ) : item.status === 'approved' || item.status === 'resolved' ? (
                            <span className="ds-badge ds-badge--success">
                              ✅ {item.status === 'resolved' ? 'Resolved' : 'Approved'}
                            </span>
                          ) : (
                            <span className="ds-badge ds-badge--danger">❌ Rejected</span>
                          )}
                        </td>

                        {/* Actions */}
                        <td style={{ textAlign: 'right' }}>
                          {isPending ? (
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                              <button
                                onClick={() => handleApproveClick(item)}
                                disabled={isProcessing}
                                className="ds-btn ds-btn--primary ds-btn--sm"
                                title="Approve remediation"
                              >
                                {isProcessing ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                                <span>Approve</span>
                              </button>

                              <button
                                onClick={() => setRejectingItem(item)}
                                disabled={isProcessing}
                                className="ds-btn ds-btn--outline-danger ds-btn--sm"
                                title="Reject / decline alert"
                              >
                                <XCircle size={16} />
                                <span>Reject</span>
                              </button>
                            </div>
                          ) : (
                            <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)' }}>
                              Completed
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Rejection Reason Modal Overlay */}
        {rejectingItem && (
          <div className="ds-modal-overlay" style={{ zIndex: 9999 }}>
            <div className="ds-modal ds-modal--sm" style={{ borderColor: 'var(--p1-color)' }}>
              <div className="ds-modal-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                  <AlertTriangle size={18} color="var(--danger)" style={{ flexShrink: 0 }} />
                  <h3 className="ds-modal-title">Reject Alert {rejectingItem.incidentNumber}?</h3>
                </div>
              </div>

              <div className="ds-modal-body">
                <p className="ds-modal-description" style={{ marginTop: 0, marginBottom: '14px' }}>
                  Rejecting will decline autonomous remediation, update ServiceNow with the reason, and mark the alert as closed/declined.
                </p>
                <div className="ds-field">
                  <label className="ds-label" htmlFor="reject-reason">Rejection Reason:</label>
                  <textarea
                    id="reject-reason"
                    className="ds-textarea"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    rows={3}
                  />
                </div>
              </div>

              <div className="ds-modal-footer">
                <button onClick={() => setRejectingItem(null)} className="ds-btn ds-btn--ghost">
                  Cancel
                </button>
                <button
                  onClick={handleConfirmReject}
                  disabled={processingId === rejectingItem.id}
                  className="ds-btn ds-btn--danger"
                >
                  {processingId === rejectingItem.id ? 'Rejecting...' : 'Confirm Rejection'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

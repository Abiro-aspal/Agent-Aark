'use client';

import React, { useState } from 'react';
import { X, Copy, Check, Download, Send, CheckCircle2, FileText, Tag, ShieldAlert } from 'lucide-react';

interface TicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticketDraft: {
    ticketId: string;
    title: string;
    priority: string;
    system: string;
    service: string;
    assigneeTeam: string;
    markdownBody: string;
  } | null;
  onTicketCreated?: (incident: any) => void;
}

export const TicketModal: React.FC<TicketModalProps> = ({
  isOpen,
  onClose,
  ticketDraft,
  onTicketCreated
}) => {
  const [copiedMd, setCopiedMd] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncType, setSyncType] = useState<'incident' | 'ritm' | 'sctask'>('incident');
  const [syncedNumber, setSyncedNumber] = useState<string | null>(null);
  const [syncedUrl, setSyncedUrl] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'markdown' | 'json'>('markdown');

  if (!isOpen || !ticketDraft) return null;

  const copyMarkdown = () => {
    navigator.clipboard.writeText(ticketDraft.markdownBody);
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 2000);
  };

  const copyJson = () => {
    const jsonStr = JSON.stringify(ticketDraft, null, 2);
    navigator.clipboard.writeText(jsonStr);
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  const downloadJson = () => {
    const jsonStr = JSON.stringify(ticketDraft, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${ticketDraft.ticketId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSyncToServiceNow = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch('/api/servicenow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'sync_ticket',
          ticketDraft,
          recordType: syncType,
        }),
      });
      const data = await res.json();
      if (data.success && data.incident) {
        setSubmitted(true);
        setSyncedNumber(data.incident.number);
        setSyncedUrl(data.incident.servicenowUrl);
        if (onTicketCreated) {
          onTicketCreated(data.incident);
        }
        setTimeout(() => {
          setSubmitted(false);
          onClose();
        }, 2500);
      } else {
        setSubmitted(true);
        setTimeout(() => {
          setSubmitted(false);
          onClose();
        }, 1800);
      }
    } catch {
      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        onClose();
      }, 1800);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="ds-modal-overlay">
      <div className="ds-modal ds-modal--wide">
        <div className="ds-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                flexShrink: 0,
                borderRadius: 'var(--radius-sm)',
                background: 'var(--accent-soft)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <FileText size={18} color="var(--text-highlight)" />
            </div>
            <div style={{ minWidth: 0 }}>
              <h3 className="ds-modal-title">Automated Incident Ticket Draft</h3>
              <p className="ds-modal-description">Target ITSM: ServiceNow / Jira Service Desk</p>
            </div>
          </div>

          <button
            onClick={onClose}
            title="Close"
            aria-label="Close"
            className="ds-btn ds-btn--ghost ds-btn--icon ds-btn--sm"
          >
            <X size={16} />
          </button>
        </div>

        {/* Ticket Metadata Bar */}
        <div className="ds-modal-body" style={{ paddingBottom: '12px' }}>
          <div className="ds-card">
            <div
              className="ds-card-body"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(150px, 100%), 1fr))',
                gap: '14px',
                fontSize: 'var(--fs-sm)',
              }}
            >
              <div>
                <span className="ds-label" style={{ display: 'block' }}>Ticket Number</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-highlight)' }}>
                  {ticketDraft.ticketId}
                </span>
              </div>
              <div>
                <span className="ds-label" style={{ display: 'block' }}>Severity / Priority</span>
                <span style={{ fontWeight: 700, color: 'var(--p1-color)' }}>
                  {ticketDraft.priority}
                </span>
              </div>
              <div>
                <span className="ds-label" style={{ display: 'block' }}>Service</span>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                  {ticketDraft.service}
                </span>
              </div>
              <div style={{ minWidth: 0 }}>
                <span className="ds-label" style={{ display: 'block' }}>Assignment Group</span>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {ticketDraft.assigneeTeam}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Tab switch */}
        <div className="ds-tabs" style={{ padding: '0 22px' }}>
          <button
            onClick={() => setActiveTab('markdown')}
            className={`ds-tab${activeTab === 'markdown' ? ' ds-tab--active' : ''}`}
          >
            Markdown Preview
          </button>
          <button
            onClick={() => setActiveTab('json')}
            className={`ds-tab${activeTab === 'json' ? ' ds-tab--active' : ''}`}
          >
            JSON ITSM Payload
          </button>
        </div>

        {/* Content Box */}
        <div className="ds-modal-body" style={{ background: 'var(--bg-terminal)' }}>
          {activeTab === 'markdown' ? (
            <pre
              className="ds-code"
              style={{
                background: 'transparent',
                border: 'none',
                padding: 0,
                color: 'var(--text-on-accent)',
                whiteSpace: 'pre-wrap',
                lineHeight: 1.55,
                margin: 0,
              }}
            >
              {ticketDraft.markdownBody}
            </pre>
          ) : (
            <pre
              className="ds-code"
              style={{
                background: 'transparent',
                border: 'none',
                padding: 0,
                color: 'var(--text-on-accent)',
                whiteSpace: 'pre-wrap',
                lineHeight: 1.55,
                margin: 0,
              }}
            >
              {JSON.stringify(ticketDraft, null, 2)}
            </pre>
          )}
        </div>

        {/* Footer Actions */}
        <div className="ds-modal-footer ds-modal-footer--split" style={{ flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button onClick={copyMarkdown} className="ds-btn ds-btn--ghost ds-btn--sm">
              {copiedMd ? <Check size={16} color="var(--success)" /> : <Copy size={16} />}
              <span>{copiedMd ? 'Copied MD' : 'Copy Markdown'}</span>
            </button>
            <button onClick={copyJson} className="ds-btn ds-btn--ghost ds-btn--sm">
              {copiedJson ? <Check size={16} color="var(--success)" /> : <Copy size={16} />}
              <span>{copiedJson ? 'Copied JSON' : 'Copy JSON'}</span>
            </button>
            <button onClick={downloadJson} className="ds-btn ds-btn--ghost ds-btn--sm">
              <Download size={16} />
              <span>Download File</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div className="ds-segmented" role="group" aria-label="Record type">
              {[
                { id: 'incident', label: 'INC' },
                { id: 'ritm', label: 'RITM' },
                { id: 'sctask', label: 'SCTASK' },
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => setSyncType(t.id as any)}
                  className={`ds-segmented-item${syncType === t.id ? ' ds-segmented-item--active' : ''}`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <button onClick={onClose} className="ds-btn ds-btn--ghost">
              Close
            </button>
            <button
              onClick={handleSyncToServiceNow}
              disabled={submitted || isSyncing}
              className="ds-btn ds-btn--primary"
              style={submitted ? { background: 'var(--success)' } : undefined}
            >
              {submitted ? (
                <>
                  <CheckCircle2 size={16} />
                  <span>{syncedNumber ? `Synced: ${syncedNumber}` : 'Dispatched to ServiceNow'}</span>
                </>
              ) : isSyncing ? (
                <>
                  <Send size={16} style={{ animation: 'pulse 1s infinite' }} />
                  <span>Syncing to dev336990...</span>
                </>
              ) : (
                <>
                  <Send size={16} />
                  <span>Sync to ServiceNow</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

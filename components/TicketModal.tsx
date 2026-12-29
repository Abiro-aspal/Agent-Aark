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
<<<<<<< HEAD
        if (onTicketCreated) {
          onTicketCreated(data.incident);
        }
=======
>>>>>>> origin/main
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
<<<<<<< HEAD
    <div className="ds-modal-overlay">
      <div className="ds-modal ds-modal--wide">
        <div className="ds-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
=======
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'var(--bg-modal-overlay)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
        padding: '24px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '740px',
          maxHeight: '90vh',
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
            padding: '16px 22px',
            borderBottom: '1px solid var(--border-accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bg-card)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
>>>>>>> origin/main
            <div
              style={{
                width: '36px',
                height: '36px',
<<<<<<< HEAD
                flexShrink: 0,
                borderRadius: 'var(--radius-sm)',
                background: 'var(--accent-soft)',
=======
                borderRadius: '10px',
                background: 'var(--p4-bg)',
>>>>>>> origin/main
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <FileText size={18} color="var(--text-highlight)" />
            </div>
<<<<<<< HEAD
            <div style={{ minWidth: 0 }}>
              <h3 className="ds-modal-title">Automated Incident Ticket Draft</h3>
              <p className="ds-modal-description">Target ITSM: ServiceNow / Jira Service Desk</p>
=======
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                Automated Incident Ticket Draft
              </h3>
              <p style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                Target ITSM: ServiceNow / Jira Service Desk
              </p>
>>>>>>> origin/main
            </div>
          </div>

          <button
            onClick={onClose}
<<<<<<< HEAD
            title="Close"
            aria-label="Close"
            className="ds-btn ds-btn--ghost ds-btn--icon ds-btn--sm"
=======
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-secondary)',
              padding: '6px',
              borderRadius: '50%',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
>>>>>>> origin/main
          >
            <X size={16} />
          </button>
        </div>

        {/* Ticket Metadata Bar */}
<<<<<<< HEAD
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
=======
        <div
          style={{
            padding: '14px 22px',
            background: 'var(--bg-secondary)',
            borderBottom: '1px solid var(--border-accent)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '12px',
            fontSize: '0.8rem',
          }}
        >
          <div>
            <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '0.7rem', fontWeight: 500 }}>Ticket Number</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-highlight)' }}>
              {ticketDraft.ticketId}
            </span>
          </div>
          <div>
            <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '0.7rem', fontWeight: 500 }}>Severity / Priority</span>
            <span style={{ fontWeight: 700, color: '#d93025' }}>
              {ticketDraft.priority}
            </span>
          </div>
          <div>
            <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '0.7rem', fontWeight: 500 }}>Service</span>
            <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
              {ticketDraft.service}
            </span>
          </div>
          <div>
            <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '0.7rem', fontWeight: 500 }}>Assignment Group</span>
            <span style={{ fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {ticketDraft.assigneeTeam}
            </span>
>>>>>>> origin/main
          </div>
        </div>

        {/* Tab switch */}
<<<<<<< HEAD
        <div className="ds-tabs" style={{ padding: '0 22px' }}>
          <button
            onClick={() => setActiveTab('markdown')}
            className={`ds-tab${activeTab === 'markdown' ? ' ds-tab--active' : ''}`}
=======
        <div
          style={{
            display: 'flex',
            borderBottom: '1px solid var(--border-accent)',
            background: 'var(--bg-card)',
            padding: '0 20px',
            gap: '8px',
          }}
        >
          <button
            onClick={() => setActiveTab('markdown')}
            style={{
              padding: '11px 16px',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'markdown' ? '3px solid var(--text-highlight)' : '3px solid transparent',
              color: activeTab === 'markdown' ? 'var(--text-highlight)' : 'var(--text-secondary)',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
>>>>>>> origin/main
          >
            Markdown Preview
          </button>
          <button
            onClick={() => setActiveTab('json')}
<<<<<<< HEAD
            className={`ds-tab${activeTab === 'json' ? ' ds-tab--active' : ''}`}
=======
            style={{
              padding: '11px 16px',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'json' ? '3px solid var(--text-highlight)' : '3px solid transparent',
              color: activeTab === 'json' ? 'var(--text-highlight)' : 'var(--text-secondary)',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
>>>>>>> origin/main
          >
            JSON ITSM Payload
          </button>
        </div>

        {/* Content Box */}
<<<<<<< HEAD
        <div className="ds-modal-body" style={{ background: 'var(--bg-terminal)' }}>
=======
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px', background: 'var(--bg-terminal)' }}>
>>>>>>> origin/main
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
<<<<<<< HEAD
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
=======
        <div
          style={{
            padding: '14px 22px',
            borderTop: '1px solid var(--border-accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bg-card)',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={copyMarkdown}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 14px',
                borderRadius: '20px',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-accent)',
                color: 'var(--text-primary)',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {copiedMd ? <Check size={14} color="#1e8e3e" /> : <Copy size={14} color="var(--text-secondary)" />}
              <span>{copiedMd ? 'Copied MD' : 'Copy Markdown'}</span>
            </button>
            <button
              onClick={copyJson}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 14px',
                borderRadius: '20px',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-accent)',
                color: 'var(--text-primary)',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {copiedJson ? <Check size={14} color="#1e8e3e" /> : <Copy size={14} color="var(--text-secondary)" />}
              <span>{copiedJson ? 'Copied JSON' : 'Copy JSON'}</span>
            </button>
            <button
              onClick={downloadJson}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 14px',
                borderRadius: '20px',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-accent)',
                color: 'var(--text-primary)',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Download size={14} color="var(--text-secondary)" />
>>>>>>> origin/main
              <span>Download File</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
<<<<<<< HEAD
            <div className="ds-segmented" role="group" aria-label="Record type">
=======
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'var(--bg-secondary)', padding: '2px 4px', borderRadius: '16px', border: '1px solid var(--border-accent)' }}>
>>>>>>> origin/main
              {[
                { id: 'incident', label: 'INC' },
                { id: 'ritm', label: 'RITM' },
                { id: 'sctask', label: 'SCTASK' },
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => setSyncType(t.id as any)}
<<<<<<< HEAD
                  className={`ds-segmented-item${syncType === t.id ? ' ds-segmented-item--active' : ''}`}
=======
                  style={{
                    padding: '3px 8px',
                    borderRadius: '12px',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    border: 'none',
                    cursor: 'pointer',
                    background: syncType === t.id ? '#1a73e8' : 'transparent',
                    color: syncType === t.id ? '#ffffff' : 'var(--text-secondary)',
                    transition: 'all 0.15s ease'
                  }}
>>>>>>> origin/main
                >
                  {t.label}
                </button>
              ))}
            </div>

<<<<<<< HEAD
            <button onClick={onClose} className="ds-btn ds-btn--ghost">
=======
            <button
              onClick={onClose}
              style={{
                padding: '7px 16px',
                borderRadius: '20px',
                background: 'transparent',
                border: '1px solid var(--border-accent)',
                color: 'var(--text-secondary)',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
>>>>>>> origin/main
              Close
            </button>
            <button
              onClick={handleSyncToServiceNow}
              disabled={submitted || isSyncing}
<<<<<<< HEAD
              className="ds-btn ds-btn--primary"
              style={submitted ? { background: 'var(--success)' } : undefined}
            >
              {submitted ? (
                <>
                  <CheckCircle2 size={16} />
=======
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 18px',
                borderRadius: '20px',
                background: submitted ? '#10b981' : '#1a73e8',
                border: 'none',
                color: '#ffffff',
                fontSize: '0.82rem',
                fontWeight: 600,
                cursor: (submitted || isSyncing) ? 'default' : 'pointer',
                boxShadow: '0 1px 3px rgba(26, 115, 232, 0.3)',
              }}
            >
              {submitted ? (
                <>
                  <CheckCircle2 size={15} />
>>>>>>> origin/main
                  <span>{syncedNumber ? `Synced: ${syncedNumber}` : 'Dispatched to ServiceNow'}</span>
                </>
              ) : isSyncing ? (
                <>
<<<<<<< HEAD
                  <Send size={16} style={{ animation: 'pulse 1s infinite' }} />
=======
                  <Send size={15} style={{ animation: 'pulse 1s infinite' }} />
>>>>>>> origin/main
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

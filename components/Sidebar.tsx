import React, { useState } from 'react';
import { Clock, Trash2 } from 'lucide-react';
import { SessionIncident } from '../types';
import { KNOWLEDGE_BASE } from '../data/knowledgeBase';

interface SidebarProps {
  incidents: SessionIncident[];
  selectedIncidentId?: string;
  onSelectIncident: (id: string) => void;
<<<<<<< HEAD
  onDeleteIncident?: (id: string, e: React.MouseEvent) => void;
  onOpenServiceNow?: () => void;
  autoIngestActive?: boolean;
  isOpen?: boolean;
  onRequestClose?: () => void;
=======
  onOpenServiceNow?: () => void;
  autoIngestActive?: boolean;
>>>>>>> origin/main
}

export const Sidebar: React.FC<SidebarProps> = ({
  incidents,
  selectedIncidentId,
  onSelectIncident,
<<<<<<< HEAD
  onDeleteIncident,
  isOpen = true,
  onRequestClose,
=======
  onOpenServiceNow,
  autoIngestActive = false,
>>>>>>> origin/main
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  return (
<<<<<<< HEAD
    <>
      {/* Backdrop: only rendered/visible on narrow viewports via CSS, closes drawer on tap-outside */}
      <div
        className={`app-sidebar-backdrop${isOpen ? ' app-sidebar-backdrop--visible' : ''}`}
        onClick={onRequestClose}
        aria-hidden="true"
      />
      <aside
        className={`app-sidebar${isOpen ? ' app-sidebar--open' : ''}`}
        aria-label="Incident history"
        style={{
          width: '280px',
          minWidth: '260px',
          borderRight: '1px solid var(--border-accent)',
          background: 'var(--bg-secondary)',
          display: 'flex',
          flexDirection: 'column',
          height: 'calc(100vh - var(--header-height))',
          overflow: 'hidden',
          padding: '16px 14px',
        }}>
=======
    <aside style={{
      width: '280px',
      minWidth: '260px',
      borderRight: '1px solid var(--border-accent)',
      background: 'var(--bg-secondary)',
      display: 'flex',
      flexDirection: 'column',
      height: 'calc(100vh - 65px)',
      overflowY: 'auto',
      padding: '16px 14px',
      gap: '18px',
    }}>
>>>>>>> origin/main

      {/* Session Triage History */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '12px',
          padding: '0 2px',
        }}>
<<<<<<< HEAD
          <span className="ds-section-title" style={{ display: 'flex', alignItems: 'center', gap: '6px', margin: 0 }}>
=======
          <span style={{
            fontSize: '0.75rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}>
>>>>>>> origin/main
            <Clock size={14} color="var(--text-highlight)" />
            Session Incidents ({incidents.length})
          </span>
        </div>

        {incidents.length === 0 ? (
<<<<<<< HEAD
          <div className="ds-empty" style={{ padding: '20px 16px' }}>
            <div className="ds-empty-title">No incidents triaged yet.</div>
            <div style={{ fontSize: 'var(--fs-sm)', lineHeight: 1.5 }}>Paste an error log or code to begin.</div>
=======
          <div style={{
            padding: '16px',
            borderRadius: '8px',
            background: 'var(--bg-card)',
            border: '1px dashed var(--border-accent)',
            textAlign: 'center',
            color: 'var(--text-muted)',
            fontSize: '0.78rem',
            lineHeight: 1.4
          }}>
            No incidents triaged yet. Paste an error log or code to begin.
>>>>>>> origin/main
          </div>
        ) : (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            overflowY: 'auto',
            flex: 1,
            minHeight: 0,
            padding: '2px 4px 2px 2px',
          }}>
            {incidents.map((incident) => {
              const isSelected = selectedIncidentId === incident.id;
              const isHovered = hoveredId === incident.id;
              const isP1 = incident.severity.startsWith('P1');
              const isP2 = incident.severity.startsWith('P2');
              const isP3 = incident.severity.startsWith('P3');
              const badgeClass = isP1 ? 'badge-p1' : isP2 ? 'badge-p2' : isP3 ? 'badge-p3' : 'badge-p4';
              const isResolved = incident.status === 'Resolved';

              return (
                <div
                  key={incident.id}
                  className="ds-card"
                  onClick={() => onSelectIncident(incident.id)}
                  onMouseEnter={() => setHoveredId(incident.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  style={{
<<<<<<< HEAD
                    padding: '12px 14px',
                    cursor: 'pointer',
                    background: isSelected
                      ? 'var(--accent-soft)'
                      : isHovered
                        ? 'var(--bg-card-hover)'
                        : 'var(--bg-card)',
                    borderColor: isSelected
                      ? 'var(--accent)'
                      : isHovered
                        ? 'var(--border-hover)'
                        : 'var(--border-accent)',
                    boxShadow: isSelected ? 'var(--shadow-sm)' : 'var(--shadow-xs)',
                    transition: 'background-color 0.15s ease, border-color 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
                    <span style={{
                      fontSize: 'var(--fs-xs)',
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--text-secondary)',
                      fontWeight: 600,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      minWidth: 0,
                    }}>
=======
                    padding: '10px 12px',
                    borderRadius: '8px',
                    background: isSelected ? 'var(--p4-bg)' : 'var(--bg-card)',
                    border: isSelected ? '1px solid var(--text-highlight)' : '1px solid var(--border-accent)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    boxShadow: 'var(--shadow-sm)'
                  }}
                  onMouseEnter={e => {
                    if (!isSelected) {
                      e.currentTarget.style.borderColor = 'var(--border-hover)';
                      e.currentTarget.style.background = 'var(--bg-card-hover)';
                    }
                  }}
                  onMouseLeave={e => {
                    if (!isSelected) {
                      e.currentTarget.style.borderColor = 'var(--border-accent)';
                      e.currentTarget.style.background = 'var(--bg-card)';
                    }
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)', fontWeight: 600 }}>
>>>>>>> origin/main
                      {incident.id}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                      <span style={{
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 600,
                        padding: '1px 6px',
                        borderRadius: 'var(--radius-xs)',
                        lineHeight: 1.4,
                      }} className={badgeClass}>
                        {incident.severity.split(' - ')[0]}
                      </span>
                      {isHovered && onDeleteIncident && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteIncident(incident.id, e);
                          }}
                          className="ds-btn ds-btn--outline-danger ds-btn--icon"
                          style={{ width: '24px', height: '24px', padding: 0, borderRadius: 'var(--radius-xs)' }}
                          title={`Delete session ${incident.id}`}
                          aria-label={`Delete session ${incident.id}`}
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                  <div style={{
                    fontSize: 'var(--fs-base)',
                    fontWeight: 600,
<<<<<<< HEAD
                    lineHeight: 1.4,
=======
>>>>>>> origin/main
                    color: 'var(--text-primary)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    {incident.title}
                  </div>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
<<<<<<< HEAD
                    gap: '8px',
                    marginTop: '8px',
                    fontSize: 'var(--fs-xs)',
=======
                    marginTop: '6px',
                    fontSize: '0.7rem',
>>>>>>> origin/main
                    color: 'var(--text-muted)'
                  }}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>{incident.timestamp}</span>
                    <span style={{
                      color: isResolved ? 'var(--success)' : 'var(--warning)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontWeight: 500,
                      flexShrink: 0,
                    }}>
                      <span className={`ds-status-dot ${isResolved ? 'ds-status-dot--success' : 'ds-status-dot--warning'}`} />
                      {incident.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
<<<<<<< HEAD
=======

      {/* ServiceNow ITSM Integration Card */}
      <div style={{
        padding: '12px 14px',
        borderRadius: '10px',
        background: 'var(--bg-card)',
        border: '1px solid rgba(16, 185, 129, 0.3)',
        fontSize: '0.74rem',
        boxShadow: '0 1px 4px rgba(16, 185, 129, 0.1)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <span style={{ fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{
              width: '7px',
              height: '7px',
              borderRadius: '50%',
              background: '#10b981',
              boxShadow: '0 0 6px #10b981',
            }} />
            ServiceNow ITSM
          </span>
          <span style={{
            fontSize: '0.65rem',
            fontWeight: 700,
            padding: '1px 6px',
            borderRadius: '4px',
            background: 'rgba(16, 185, 129, 0.15)',
            color: '#10b981',
          }}>
            dev336990
          </span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', marginBottom: '4px' }}>
          <span>Auto-Ingest:</span>
          <span style={{ color: autoIngestActive ? '#10b981' : 'var(--text-secondary)', fontWeight: 600 }}>
            {autoIngestActive ? 'Active (30s)' : 'Manual Sync'}
          </span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', marginBottom: '10px' }}>
          <span>Coverage:</span>
          <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>INC • RITM • SCTASK</span>
        </div>
        {onOpenServiceNow && (
          <button
            id="btn-sidebar-servicenow"
            onClick={onOpenServiceNow}
            style={{
              width: '100%',
              padding: '6px 0',
              borderRadius: '6px',
              background: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: '#10b981',
              fontWeight: 600,
              fontSize: '0.74rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = '#10b981';
              e.currentTarget.style.color = '#ffffff';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'rgba(16, 185, 129, 0.12)';
              e.currentTarget.style.color = '#10b981';
            }}
          >
            Manage ServiceNow Hub
          </button>
        )}
      </div>

      {/* System Telemetry Miniature */}
      <div style={{
        padding: '12px 14px',
        borderRadius: '10px',
        background: 'var(--bg-card)',
        border: '1px solid var(--border-accent)',
        fontSize: '0.74rem',
        boxShadow: 'var(--shadow-sm)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <span style={{ fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Server size={13} color="var(--text-highlight)" />
            Triage Telemetry
          </span>
          <span style={{ color: '#1e8e3e', fontWeight: 600, fontSize: '0.7rem' }}>OPERATIONAL</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', marginBottom: '4px' }}>
          <span>RAG Docs:</span>
          <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{KNOWLEDGE_BASE.length} Indexed</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', marginBottom: '4px' }}>
          <span>Triage Latency:</span>
          <span style={{ color: '#1e8e3e', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>18ms avg</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
          <span>Classifier:</span>
          <span style={{ color: 'var(--text-highlight)', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>Exact + Heuristic</span>
        </div>
      </div>
>>>>>>> origin/main
    </aside>
    </>
  );
};

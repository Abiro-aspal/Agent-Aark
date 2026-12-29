import React, { useState } from 'react';
import { Clock, Trash2 } from 'lucide-react';
import { SessionIncident } from '../types';
import { KNOWLEDGE_BASE } from '../data/knowledgeBase';

interface SidebarProps {
  incidents: SessionIncident[];
  selectedIncidentId?: string;
  onSelectIncident: (id: string) => void;
  onDeleteIncident?: (id: string, e: React.MouseEvent) => void;
  onOpenServiceNow?: () => void;
  autoIngestActive?: boolean;
  isOpen?: boolean;
  onRequestClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  incidents,
  selectedIncidentId,
  onSelectIncident,
  onDeleteIncident,
  isOpen = true,
  onRequestClose,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  return (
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

      {/* Session Triage History */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '12px',
          padding: '0 2px',
        }}>
          <span className="ds-section-title" style={{ display: 'flex', alignItems: 'center', gap: '6px', margin: 0 }}>
            <Clock size={14} color="var(--text-highlight)" />
            Session Incidents ({incidents.length})
          </span>
        </div>

        {incidents.length === 0 ? (
          <div className="ds-empty" style={{ padding: '20px 16px' }}>
            <div className="ds-empty-title">No incidents triaged yet.</div>
            <div style={{ fontSize: 'var(--fs-sm)', lineHeight: 1.5 }}>Paste an error log or code to begin.</div>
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
                    lineHeight: 1.4,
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
                    gap: '8px',
                    marginTop: '8px',
                    fontSize: 'var(--fs-xs)',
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
    </aside>
    </>
  );
};

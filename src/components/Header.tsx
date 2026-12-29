'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Plus, Sun, Moon, User, LogOut, Target, BookOpen, RefreshCw, LayoutDashboard, Activity, ShieldCheck, Sparkles, Radio } from 'lucide-react';
import Link from 'next/link';
import { SeverityLevel, UserProfile } from '../types';
import { DEMO_USERS } from './LoginModal';

interface HeaderProps {
  onOpenKB?: () => void;
  onResetSession: () => void;
  incidentCounts?: { p1: number; p2: number; p3: number; p4: number };
  activeSeverity?: SeverityLevel;
  isAiMode?: boolean;
  onToggleAiMode?: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  currentUser?: UserProfile | null;
  onOpenLogin?: () => void;
  onLogout?: () => void;
  isStreamingEnabled?: boolean;
  onToggleStreaming?: () => void;
  onOpenServiceNow?: () => void;
  onOpenApprovals?: () => void;
  pendingApprovalCount?: number;
  onOpenRagas?: () => void;
  onSwitchUser?: (user: UserProfile) => void;
}

const groupDividerStyle: React.CSSProperties = {
  width: '1px',
  height: '20px',
  background: 'var(--border-accent)',
  flexShrink: 0,
};

export const Header: React.FC<HeaderProps> = ({
  onOpenKB,
  onResetSession,
  isAiMode = true,
  onToggleAiMode,
  theme = 'light',
  onToggleTheme,
  currentUser = null,
  onOpenLogin,
  onLogout,
  isStreamingEnabled = true,
  onToggleStreaming,
  onOpenServiceNow,
  onOpenApprovals,
  pendingApprovalCount = 0,
  onOpenRagas,
  onSwitchUser,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // RBAC: Alex Morgan acts as Admin (can see SOP Runbooks tab & upload); Priya is standard User (cannot see SOP Runbooks tab)
  const isAdmin = Boolean(
    currentUser?.isAdmin ||
    (currentUser?.name && currentUser.name.toLowerCase().includes('alex'))
  );
  const isPriya = Boolean(
    currentUser?.name && currentUser.name.toLowerCase().includes('priya')
  );
  const canSeeSOPTab = isAdmin && !isPriya;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isDropdownOpen]);
  return (
    <header style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '16px',
      height: 'var(--header-height)',
      boxSizing: 'border-box',
      padding: '0 20px',
      borderBottom: '1px solid var(--border-accent)',
      background: 'var(--bg-header)',
      backdropFilter: 'blur(8px)',
      position: 'sticky',
      top: 0,
      zIndex: 40,
      boxShadow: 'var(--shadow-xs)',
      minWidth: 0,
    }}>
      {/* Brand mark + name */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
        <div style={{
          width: '28px',
          height: '28px',
          borderRadius: 'var(--radius-sm)',
          background: 'var(--text-primary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: 'var(--shadow-xs)',
          flexShrink: 0
        }}>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--bg-card)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="5 6 12 12 5 18" />
            <line x1="14" y1="18" x2="20" y2="18" />
          </svg>
        </div>

        <span style={{
          fontSize: 'var(--fs-lg)',
          fontWeight: 650,
          letterSpacing: '-0.01em',
          color: 'var(--text-primary)',
          whiteSpace: 'nowrap',
        }}>
          Agent AARK
        </span>
      </div>

      {/* Right side: scrollable toolbar groups + account controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
        <div
          className="app-header-actions"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            minWidth: 0,
            overflowX: 'auto',
            scrollbarWidth: 'none',
            padding: '2px',
          }}
        >

          {/* Integrations group: ServiceNow, approvals, RAGAS, SOP runbooks */}
          {onOpenServiceNow && (
            <button
              id="btn-servicenow-hub"
              type="button"
              onClick={onOpenServiceNow}
              className="ds-btn ds-btn--sm"
              style={{ flexShrink: 0 }}
              title="ServiceNow Live ITSM Hub (Auto-Ingest & Triage)"
            >
              <span style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: 'var(--success)',
                display: 'inline-block',
                flexShrink: 0,
              }} />
              <span>ServiceNow</span>
              <span className="ds-badge" style={{ height: '16px', padding: '0 5px', fontSize: 'var(--fs-xs)' }}>
                Live
              </span>
            </button>
          )}

          {onOpenApprovals && (
            <button
              id="btn-nav-approvals"
              type="button"
              onClick={onOpenApprovals}
              className="ds-btn ds-btn--sm"
              style={{ flexShrink: 0 }}
              title="CloudWatch High-Priority Incident Approvals (P1 & P2)"
            >
              <ShieldCheck size={16} color="var(--danger)" />
              <span>Approval</span>
              {pendingApprovalCount !== undefined && pendingApprovalCount > 0 ? (
                <span
                  id="badge-pending-approvals"
                  style={{
                    fontSize: 'var(--fs-xs)',
                    minWidth: '18px',
                    height: '18px',
                    padding: '0 6px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 'var(--radius-pill)',
                    background: 'var(--danger)',
                    color: 'var(--text-on-accent)',
                    fontWeight: 700,
                    boxSizing: 'border-box',
                  }}
                >
                  {pendingApprovalCount}
                </span>
              ) : (
                <span className="ds-badge" style={{ height: '16px', padding: '0 5px', fontSize: 'var(--fs-xs)' }}>
                  P1/P2
                </span>
              )}
            </button>
          )}

          {onOpenRagas && (
            <button
              type="button"
              onClick={onOpenRagas}
              className="ds-btn ds-btn--ghost ds-btn--sm"
              style={{ flexShrink: 0 }}
              title="RAGAS Evaluation Framework"
            >
              <Target size={16} />
              <span>RAGAS Eval</span>
            </button>
          )}

          {/* SOP Runbooks Hub (Admin Only) */}
          {onOpenKB && canSeeSOPTab && (
            <button
              id="btn-sop-runbooks-hub"
              type="button"
              onClick={onOpenKB}
              className="ds-btn ds-btn--ghost ds-btn--sm"
              style={{ flexShrink: 0 }}
              title="SOP Runbooks & Ingest Hub"
            >
              <BookOpen size={16} />
              <span>SOP Runbooks</span>
            </button>
          )}

          <span aria-hidden="true" style={groupDividerStyle} />

          {/* Observability group: dashboard and telemetry links */}
          <Link
            href="/dashboard"
            id="btn-nav-dashboard"
            className="ds-btn ds-btn--ghost ds-btn--sm"
            style={{ textDecoration: 'none', flexShrink: 0 }}
            title="ServiceNow Operations Dashboard"
          >
            <LayoutDashboard size={16} />
            <span>Dashboard</span>
          </Link>

          <Link
            href="/dashboard?view=opentelemetry"
            id="btn-nav-observability"
            className="ds-btn ds-btn--ghost ds-btn--sm"
            style={{ textDecoration: 'none', flexShrink: 0 }}
            title="OpenTelemetry Distributed Tracing & MLflow LLM Tracking"
          >
            <Activity size={16} />
            <span>Observability</span>
          </Link>

          {/* Runtime mode toggles */}
          {(onToggleStreaming || onToggleAiMode) && (
            <span aria-hidden="true" style={groupDividerStyle} />
          )}

          {onToggleStreaming && (
            <button
              type="button"
              onClick={onToggleStreaming}
              className={`ds-btn ds-btn--icon ds-btn--sm ${isStreamingEnabled ? 'ds-btn--primary' : 'ds-btn--ghost'}`}
              style={{ flexShrink: 0 }}
              aria-pressed={isStreamingEnabled}
              title={isStreamingEnabled ? 'Streaming responses: on' : 'Streaming responses: off'}
              aria-label={isStreamingEnabled ? 'Streaming responses: on' : 'Streaming responses: off'}
            >
              <Radio size={16} />
            </button>
          )}

          {onToggleAiMode && (
            <button
              type="button"
              onClick={onToggleAiMode}
              className={`ds-btn ds-btn--icon ds-btn--sm ${isAiMode ? 'ds-btn--primary' : 'ds-btn--ghost'}`}
              style={{ flexShrink: 0 }}
              aria-pressed={isAiMode}
              title={isAiMode ? 'AI triage mode: on' : 'AI triage mode: off (local heuristics)'}
              aria-label={isAiMode ? 'AI triage mode: on' : 'AI triage mode: off (local heuristics)'}
            >
              <Sparkles size={16} />
            </button>
          )}

          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              className="ds-btn ds-btn--ghost ds-btn--icon ds-btn--sm"
              style={{ flexShrink: 0 }}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          )}

          <span aria-hidden="true" style={groupDividerStyle} />

          <button
            type="button"
            onClick={onResetSession}
            className="ds-btn ds-btn--primary ds-btn--sm"
            style={{ flexShrink: 0 }}
            title="Start a new triage session"
          >
            <Plus size={16} />
            <span>New Session</span>
          </button>
        </div>

        {/* Account menu */}
        <div style={{ position: 'relative', flexShrink: 0 }} ref={dropdownRef}>
          <button
            id="header-user-btn"
            type="button"
            onClick={() => {
              if (currentUser) {
                setIsDropdownOpen(prev => !prev);
              } else {
                onOpenLogin?.();
              }
            }}
            className="ds-btn ds-btn--icon"
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              padding: 0,
              color: currentUser ? 'var(--success)' : 'var(--text-secondary)',
              borderColor: currentUser ? 'var(--success-border)' : 'var(--border-accent)',
              background: currentUser ? 'var(--success-bg)' : 'var(--bg-card)',
              position: 'relative',
            }}
            title={currentUser ? `${currentUser.name} (${currentUser.role})` : "Log In to Agent AARK"}
            aria-label="User Account"
          >
            <User size={16} />
            {currentUser && (
              <span
                style={{
                  position: 'absolute',
                  bottom: '0px',
                  right: '0px',
                  width: '9px',
                  height: '9px',
                  borderRadius: '50%',
                  background: 'var(--success)',
                  border: '2px solid var(--bg-header)',
                  boxSizing: 'border-box',
                }}
              />
            )}
          </button>

          {/* User Profile Dropdown Menu */}
          {isDropdownOpen && currentUser && (
            <div
              id="user-profile-dropdown"
              className="ds-card"
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                right: 0,
                width: 'min(288px, calc(100vw - 32px))',
                background: 'var(--bg-modal)',
                borderColor: 'var(--border-accent)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-lg)',
                padding: '14px',
                zIndex: 60,
                animation: 'fadeInSlideUp 0.15s ease',
                boxSizing: 'border-box',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    background: 'var(--accent)',
                    color: 'var(--text-on-accent)',
                    fontWeight: 700,
                    fontSize: 'var(--fs-sm)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {currentUser.avatarInitials || 'US'}
                </div>
                <div style={{ overflow: 'hidden', minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                    <span style={{ fontSize: 'var(--fs-md)', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {currentUser.name}
                    </span>
                    <span className={`ds-badge ${currentUser.isAdmin ? 'ds-badge--success' : 'ds-badge--info'}`} style={{ height: '16px', padding: '0 5px', fontSize: 'var(--fs-xs)', letterSpacing: '0.02em', flexShrink: 0 }}>
                      {currentUser.isAdmin ? 'ADMIN' : 'USER'}
                    </span>
                  </div>
                  <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {currentUser.email}
                  </div>
                </div>
              </div>

              <div style={{
                padding: '8px 10px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-card-alt)',
                marginBottom: '10px',
                border: '1px solid var(--border-subtle)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '3px' }}>
                  <span style={{ fontSize: 'var(--fs-xs)', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', fontWeight: 600 }}>Active Role</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: 'var(--fs-xs)', color: 'var(--success)', fontWeight: 600 }}>
                    <span className="ds-status-dot ds-status-dot--success" />
                    Online
                  </span>
                </div>
                <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-primary)', fontWeight: 500 }}>
                  {currentUser.role}
                </div>
                {currentUser.team && (
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    Team: {currentUser.team}
                  </div>
                )}
              </div>

              {/* Dark Mode Toggle Switch in Profile */}
              {onToggleTheme && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 10px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-card-alt)',
                  border: '1px solid var(--border-subtle)',
                  marginBottom: '8px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {theme === 'dark' ? <Moon size={16} color="var(--accent)" /> : <Sun size={16} color="var(--warning)" />}
                    <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--text-primary)' }}>
                      Dark Mode
                    </span>
                  </div>
                  <button
                    id="profile-dark-mode-toggle"
                    type="button"
                    role="switch"
                    aria-checked={theme === 'dark'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleTheme();
                    }}
                    style={{
                      width: '40px',
                      height: '22px',
                      borderRadius: '11px',
                      background: theme === 'dark' ? 'var(--success)' : 'var(--border-hover)',
                      border: 'none',
                      position: 'relative',
                      cursor: 'pointer',
                      padding: '2px',
                      transition: 'background-color 0.2s ease',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                    title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                  >
                    <span
                      style={{
                        display: 'block',
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        background: 'var(--bg-card)',
                        boxShadow: 'var(--shadow-xs)',
                        transform: theme === 'dark' ? 'translateX(18px)' : 'translateX(0px)',
                        transition: 'transform 0.2s ease',
                      }}
                    />
                  </button>
                </div>
              )}

              <div style={{ height: '1px', background: 'var(--border-subtle)', margin: '8px 0' }} />

              {/* Multi-Persona Switcher for Customer Demo */}
              {onSwitchUser && (
                <div style={{ marginBottom: '8px' }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: 'var(--fs-xs)',
                    textTransform: 'uppercase',
                    color: 'var(--text-muted)',
                    fontWeight: 700,
                    letterSpacing: '0.05em',
                    marginBottom: '6px',
                    padding: '0 2px'
                  }}>
                    <span>Switch Persona</span>
                    <RefreshCw size={12} color="var(--text-muted)" />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '185px', overflowY: 'auto' }}>
                    {DEMO_USERS.filter(u => u.name !== currentUser?.name).map(demoUser => (
                      <button
                        key={demoUser.id}
                        id={`switch-to-${demoUser.id}`}
                        type="button"
                        onClick={() => {
                          onSwitchUser(demoUser);
                          setIsDropdownOpen(false);
                        }}
                        className="ds-btn ds-btn--block"
                        style={{
                          height: 'auto',
                          padding: '6px 8px',
                          justifyContent: 'space-between',
                          textAlign: 'left',
                          boxShadow: 'none',
                        }}
                        title={`Switch to ${demoUser.name} (${demoUser.isAdmin ? 'Admin' : 'User'})`}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                          <div style={{
                            width: '26px',
                            height: '26px',
                            borderRadius: '50%',
                            background: demoUser.isAdmin ? 'var(--success)' : 'var(--accent)',
                            color: 'var(--text-on-accent)',
                            fontSize: 'var(--fs-xs)',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}>
                            {demoUser.avatarInitials}
                          </div>
                          <div style={{ overflow: 'hidden', lineHeight: 1.25, minWidth: 0 }}>
                            <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {demoUser.name}
                            </div>
                            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {(demoUser.team || '').split('&')[0].trim()}
                            </div>
                          </div>
                        </div>
                        <span className={`ds-badge ${demoUser.isAdmin ? 'ds-badge--success' : 'ds-badge--info'}`} style={{ height: '16px', padding: '0 5px', fontSize: 'var(--fs-xs)', flexShrink: 0 }}>
                          {demoUser.isAdmin ? 'ADMIN' : 'USER'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                id="sign-out-btn"
                type="button"
                onClick={() => {
                  setIsDropdownOpen(false);
                  onLogout?.();
                }}
                className="ds-btn ds-btn--ghost ds-btn--block"
                style={{
                  justifyContent: 'flex-start',
                  color: 'var(--danger)',
                  fontWeight: 500,
                }}
              >
                <LogOut size={16} />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

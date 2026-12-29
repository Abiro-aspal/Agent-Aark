'use client';

import React, { useState, useRef, useEffect } from 'react';
<<<<<<< HEAD
import { Plus, Sun, Moon, User, LogOut, Target, BookOpen, RefreshCw, LayoutDashboard, Activity, ShieldCheck, Sparkles, Radio } from 'lucide-react';
import Link from 'next/link';
import { SeverityLevel, UserProfile } from '../types';
import { DEMO_USERS } from './LoginModal';
=======
import { Plus, Sun, Moon, User, LogOut, Target } from 'lucide-react';
import { SeverityLevel, UserProfile } from '../types';
>>>>>>> origin/main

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
<<<<<<< HEAD
  onOpenApprovals?: () => void;
  pendingApprovalCount?: number;
  onOpenRagas?: () => void;
  onSwitchUser?: (user: UserProfile) => void;
=======
  onOpenRagas?: () => void;
>>>>>>> origin/main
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
<<<<<<< HEAD
  onOpenApprovals,
  pendingApprovalCount = 0,
  onOpenRagas,
  onSwitchUser,
=======
  onOpenRagas,
>>>>>>> origin/main
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

<<<<<<< HEAD
  // RBAC: Alex Morgan acts as Admin (can see SOP Runbooks tab & upload); Priya is standard User (cannot see SOP Runbooks tab)
  const isAdmin = Boolean(
    currentUser?.isAdmin ||
    (currentUser?.name && currentUser.name.toLowerCase().includes('alex'))
  );
  const isPriya = Boolean(
    currentUser?.name && currentUser.name.toLowerCase().includes('priya')
  );
  const canSeeSOPTab = isAdmin && !isPriya;

=======
>>>>>>> origin/main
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
<<<<<<< HEAD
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
=======
      padding: '12px 24px',
      borderBottom: '1px solid var(--border-accent)',
      background: 'var(--bg-card)',
      position: 'sticky',
      top: 0,
      zIndex: 40,
      boxShadow: 'var(--shadow-sm)'
>>>>>>> origin/main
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
<<<<<<< HEAD
          fontSize: 'var(--fs-lg)',
          fontWeight: 650,
          letterSpacing: '-0.01em',
          color: 'var(--text-primary)',
          whiteSpace: 'nowrap',
=======
          fontSize: '1.22rem',
          fontWeight: 700,
          letterSpacing: '-0.02em',
          color: 'var(--text-primary)',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Google Sans", "Segoe UI", Roboto, sans-serif'
>>>>>>> origin/main
        }}>
          Agent AARK
        </span>
      </div>

<<<<<<< HEAD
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
=======
      {/* Right Action Buttons */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>




        {/* ServiceNow Live ITSM Hub Button */}
        {onOpenServiceNow && (
          <button
            id="btn-servicenow-hub"
            onClick={onOpenServiceNow}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              background: 'var(--bg-card)',
              color: 'var(--text-primary)',
              padding: '7px 14px',
              borderRadius: '20px',
              fontSize: '0.82rem',
              fontWeight: 600,
              border: '1px solid rgba(16, 185, 129, 0.4)',
              boxShadow: '0 1px 4px rgba(16, 185, 129, 0.15)',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = '#10b981';
              e.currentTarget.style.background = 'var(--bg-card-hover)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.4)';
              e.currentTarget.style.background = 'var(--bg-card)';
            }}
            title="ServiceNow Live ITSM Hub: dev336990 (Auto-Ingest & Triage)"
          >
            <span style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#10b981',
              boxShadow: '0 0 8px #10b981',
            }} />
            <span>ServiceNow</span>
            <span style={{
              fontSize: '0.68rem',
              padding: '1px 6px',
              borderRadius: '10px',
              background: 'rgba(16, 185, 129, 0.15)',
              color: '#10b981',
              fontWeight: 700
            }}>
              Live
            </span>
          </button>
        )}

        {/* RAGAS Evaluation Hub Button */}
        {onOpenRagas && (
          <button
            onClick={onOpenRagas}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              background: 'var(--bg-card)',
              color: 'var(--text-primary)',
              padding: '7px 14px',
              borderRadius: '20px',
              fontSize: '0.82rem',
              fontWeight: 600,
              border: '1px solid rgba(56, 189, 248, 0.4)',
              boxShadow: '0 0 10px rgba(56, 189, 248, 0.1)',
              transition: 'all 0.15s ease',
              cursor: 'pointer',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = '#38bdf8';
              e.currentTarget.style.background = 'var(--bg-card-hover)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = 'rgba(56, 189, 248, 0.4)';
              e.currentTarget.style.background = 'var(--bg-card)';
            }}
            title="RAGAS Evaluation Framework (Faithfulness, Relevance, Precision & Recall)"
          >
            <Target size={14} color="#38bdf8" />
            <span>RAGAS Eval</span>
            <span style={{
              fontSize: '0.68rem',
              padding: '1px 6px',
              borderRadius: '10px',
              background: 'rgba(56, 189, 248, 0.15)',
              color: '#38bdf8',
              fontWeight: 700,
              fontFamily: 'var(--font-mono)'
            }}>
              95%
            </span>
          </button>
        )}

        {/* Dark / Light Mode Toggle Button */}
        {onToggleTheme && (
          <button
            onClick={onToggleTheme}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'var(--bg-card)',
              color: 'var(--text-secondary)',
              padding: '7px 14px',
              borderRadius: '20px',
              fontSize: '0.82rem',
              fontWeight: 500,
              border: '1px solid var(--border-accent)',
              transition: 'all 0.15s ease',
              cursor: 'pointer',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.color = 'var(--text-primary)';
              e.currentTarget.style.background = 'var(--bg-card-hover)';
              e.currentTarget.style.borderColor = 'var(--border-hover)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.color = 'var(--text-secondary)';
              e.currentTarget.style.background = 'var(--bg-card)';
              e.currentTarget.style.borderColor = 'var(--border-accent)';
            }}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle dark or light mode"
          >
            {theme === 'dark' ? <Sun size={15} color="#fbbf24" /> : <Moon size={15} color="var(--text-secondary)" />}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        )}

        {/* New Session Button with Plus (+) Symbol */}
        <button
          onClick={onResetSession}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            background: 'var(--bg-card)',
            color: 'var(--text-secondary)',
            padding: '7px 14px',
            borderRadius: '20px',
            fontSize: '0.82rem',
            fontWeight: 500,
            border: '1px solid var(--border-accent)',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.color = 'var(--text-primary)';
            e.currentTarget.style.background = 'var(--bg-card-hover)';
            e.currentTarget.style.borderColor = 'var(--border-hover)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.color = 'var(--text-secondary)';
            e.currentTarget.style.background = 'var(--bg-card)';
            e.currentTarget.style.borderColor = 'var(--border-accent)';
          }}
          title="Start a new triage session"
        >
          <Plus size={15} />
          <span>New Session</span>
        </button>

        {/* Plain User Icon at Top Right Corner near New Session */}
        <div style={{ position: 'relative' }} ref={dropdownRef}>
          <button
            id="header-user-btn"
>>>>>>> origin/main
            onClick={() => {
              if (currentUser) {
                setIsDropdownOpen(prev => !prev);
              } else {
                onOpenLogin?.();
              }
            }}
<<<<<<< HEAD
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
=======
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              background: currentUser ? 'var(--p4-bg)' : 'var(--bg-card)',
              color: currentUser ? 'var(--brand-emerald)' : 'var(--text-secondary)',
              border: currentUser ? '1px solid var(--brand-emerald)' : '1px solid var(--border-accent)',
              cursor: 'pointer',
              position: 'relative',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.color = currentUser ? 'var(--brand-emerald)' : 'var(--text-primary)';
              e.currentTarget.style.background = 'var(--bg-card-hover)';
              e.currentTarget.style.borderColor = currentUser ? 'var(--brand-emerald)' : 'var(--border-hover)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.color = currentUser ? 'var(--brand-emerald)' : 'var(--text-secondary)';
              e.currentTarget.style.background = currentUser ? 'var(--p4-bg)' : 'var(--bg-card)';
              e.currentTarget.style.borderColor = currentUser ? '1px solid var(--brand-emerald)' : '1px solid var(--border-accent)';
            }}
            title={currentUser ? `${currentUser.name} (${currentUser.role})` : "Log In to Agent Nivi"}
>>>>>>> origin/main
            aria-label="User Account"
          >
            <User size={16} />
            {currentUser && (
              <span
                style={{
                  position: 'absolute',
<<<<<<< HEAD
                  bottom: '0px',
                  right: '0px',
                  width: '9px',
                  height: '9px',
                  borderRadius: '50%',
                  background: 'var(--success)',
                  border: '2px solid var(--bg-header)',
                  boxSizing: 'border-box',
=======
                  bottom: '1px',
                  right: '1px',
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: '#22c55e',
                  border: '1.5px solid var(--bg-card)',
>>>>>>> origin/main
                }}
              />
            )}
          </button>

          {/* User Profile Dropdown Menu */}
          {isDropdownOpen && currentUser && (
            <div
              id="user-profile-dropdown"
<<<<<<< HEAD
              className="ds-card"
=======
>>>>>>> origin/main
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                right: 0,
<<<<<<< HEAD
                width: 'min(288px, calc(100vw - 32px))',
                background: 'var(--bg-modal)',
                borderColor: 'var(--border-accent)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-lg)',
                padding: '14px',
                zIndex: 60,
                animation: 'fadeInSlideUp 0.15s ease',
                boxSizing: 'border-box',
=======
                width: '260px',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-accent)',
                borderRadius: '14px',
                boxShadow: 'var(--shadow-modal)',
                padding: '14px',
                zIndex: 60,
                animation: 'fadeInSlideUp 0.15s ease',
>>>>>>> origin/main
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
<<<<<<< HEAD
                    background: 'var(--accent)',
                    color: 'var(--text-on-accent)',
                    fontWeight: 700,
                    fontSize: 'var(--fs-sm)',
=======
                    background: 'linear-gradient(135deg, #76b900 0%, #22c55e 100%)',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.82rem',
>>>>>>> origin/main
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {currentUser.avatarInitials || 'US'}
                </div>
<<<<<<< HEAD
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
=======
                <div style={{ overflow: 'hidden' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {currentUser.name}
                    </span>
                    <span style={{
                      fontSize: '0.62rem',
                      fontWeight: 700,
                      padding: '1px 6px',
                      borderRadius: '5px',
                      background: currentUser.isAdmin ? 'rgba(34, 197, 94, 0.15)' : 'rgba(26, 115, 232, 0.15)',
                      color: currentUser.isAdmin ? '#16a34a' : '#1a73e8',
                      border: currentUser.isAdmin ? '1px solid rgba(34, 197, 94, 0.3)' : '1px solid rgba(26, 115, 232, 0.3)',
                      letterSpacing: '0.02em',
                    }}>
                      {currentUser.isAdmin ? 'ADMIN' : 'USER'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
>>>>>>> origin/main
                    {currentUser.email}
                  </div>
                </div>
              </div>

              <div style={{
                padding: '8px 10px',
<<<<<<< HEAD
                borderRadius: 'var(--radius-sm)',
=======
                borderRadius: '8px',
>>>>>>> origin/main
                background: 'var(--bg-card-alt)',
                marginBottom: '10px',
                border: '1px solid var(--border-subtle)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '3px' }}>
<<<<<<< HEAD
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
=======
                  <span style={{ fontSize: '0.66rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>Active Role</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--brand-emerald)', fontWeight: 600 }}>● Online</span>
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                  {currentUser.role}
                </div>
                {currentUser.team && (
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
>>>>>>> origin/main
                    Team: {currentUser.team}
                  </div>
                )}
              </div>

<<<<<<< HEAD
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
=======
              <div style={{ height: '1px', background: 'var(--border-subtle)', margin: '8px 0' }} />

              <button
                id="sign-out-btn"
>>>>>>> origin/main
                onClick={() => {
                  setIsDropdownOpen(false);
                  onLogout?.();
                }}
<<<<<<< HEAD
                className="ds-btn ds-btn--ghost ds-btn--block"
                style={{
                  justifyContent: 'flex-start',
                  color: 'var(--danger)',
                  fontWeight: 500,
                }}
              >
                <LogOut size={16} />
=======
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--p1-color)',
                  fontSize: '0.8rem',
                  fontWeight: 500,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = 'var(--p1-bg)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = 'transparent';
                }}
              >
                <LogOut size={14} />
>>>>>>> origin/main
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

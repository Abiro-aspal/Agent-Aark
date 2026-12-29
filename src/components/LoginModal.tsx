'use client';

import React, { useState } from 'react';
import { X, Mail, Lock, Shield, Eye, EyeOff, CheckCircle2, Sparkles, User, ArrowRight } from 'lucide-react';
import { UserProfile } from '../types';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: UserProfile) => void;
}

export const DEMO_USERS: UserProfile[] = [
  {
    id: 'user-sre-lead',
    name: 'Alex Morgan',
    email: 'alex.morgan@enterprise.io',
    role: 'Staff SRE & Incident Commander (Admin)',
    team: 'Core Reliability & Infrastructure',
    clusterAccess: 'prod-us-east-1, prod-eu-west-1',
    avatarInitials: 'AM',
    isAdmin: true,
  },
  {
    id: 'user-devops',
    name: 'Priya Sharma',
    email: 'priya.sharma@enterprise.io',
    role: 'Senior DevOps Engineer (User)',
    team: 'Platform & Kubernetes Ops',
    clusterAccess: 'k8s-prod-cluster, stage-us-east',
    avatarInitials: 'PS',
    isAdmin: false,
  },
  {
    id: 'user-ram-kishore',
    name: 'Ram Kishore',
    email: 'ram.kishore@enterprise.io',
    role: 'SRE Incident Engineer (User)',
    team: 'Cloud Reliability & Incident Response',
    clusterAccess: 'k8s-prod-us-west, ec2-monitoring-mesh',
    avatarInitials: 'RK',
    isAdmin: false,
  },
  {
    id: 'user-arun-jothi',
    name: 'Arun Jothi',
    email: 'arun.jothi@enterprise.io',
    role: 'Cloud Infrastructure Architect (User)',
    team: 'AWS Cloud Architecture & SRE',
    clusterAccess: 'aws-vpc-prod, k8s-mesh-cluster',
    avatarInitials: 'AJ',
    isAdmin: false,
  },
  {
    id: 'user-abiro-aspal',
    name: 'Abiro Aspal',
    email: 'abiro.aspal@enterprise.io',
    role: 'Lead Systems Reliability Engineer (User)',
    team: 'Enterprise Observability & Automation',
    clusterAccess: 'prod-cluster-alpha, staging-us-east',
    avatarInitials: 'AA',
    isAdmin: false,
  },
];

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'standard' | 'demo'>('standard');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');

  if (!isOpen) return null;

  const performSignup = async (signupEmail: string, signupName: string, signupPassword: string) => {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: signupEmail, name: signupName, password: signupPassword }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || 'Sign-up failed');
    }
    return data.user as { id: string; email: string; name: string; isAdmin: boolean };
  };

  const performLogin = async (
    loginEmail: string,
    loginPassword: string | null,
    fallback: Partial<UserProfile>,
  ) => {
    // Profile logins (password === null) go through the password-free demo endpoint.
    const res = await fetch(loginPassword === null ? '/api/auth/demo' : '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(loginPassword === null ? { email: loginEmail } : { email: loginEmail, password: loginPassword }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || 'Invalid email or password');
    }
    const sessionUser = data.user as { id: string; email: string; name: string; isAdmin: boolean };
    const user: UserProfile = {
      id: sessionUser.id,
      name: sessionUser.name || fallback.name || loginEmail,
      email: sessionUser.email,
      isAdmin: sessionUser.isAdmin,
      role: fallback.role || (sessionUser.isAdmin ? 'Administrator' : 'SRE Incident Responder'),
      team: fallback.team || 'Production Engineering',
      clusterAccess: fallback.clusterAccess || 'prod-cluster-primary',
      avatarInitials: fallback.avatarInitials,
    };
    return user;
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim()) {
      setErrorMessage('Please enter your email address');
      return;
    }
    if (!password.trim()) {
      setErrorMessage('Please enter your password');
      return;
    }

    setIsLoading(true);

    if (mode === 'signup') {
      if (!name.trim()) {
        setIsLoading(false);
        setErrorMessage('Please enter your full name');
        return;
      }
      performSignup(email.trim(), name.trim(), password)
        .then((su) =>
          performLogin(su.email, password, { name: su.name }).then((user) => {
            setIsLoading(false);
            onLoginSuccess(user);
            onClose();
          }),
        )
        .catch((err) => {
          setIsLoading(false);
          setErrorMessage(err.message || 'Sign-up failed.');
        });
      return;
    }

    performLogin(email.trim(), password, { name: name.trim() || undefined })
      .then((user) => {
        setIsLoading(false);
        onLoginSuccess(user);
        onClose();
      })
      .catch((err) => {
        setIsLoading(false);
        setErrorMessage(err.message || 'Sign-in failed. Please check your credentials.');
      });
  };

  const handleDemoLogin = (demoUser: UserProfile) => {
    setIsLoading(true);
    setErrorMessage(null);

    performLogin(demoUser.email, null, demoUser)
      .then((user) => {
        setIsLoading(false);
        onLoginSuccess(user);
        onClose();
      })
      .catch((err) => {
        setIsLoading(false);
        setErrorMessage(err.message || 'This demo profile is not enabled on the server.');
      });
  };

  return (
    <div
      id="login-modal-overlay"
      className="ds-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div id="login-modal-card" className="ds-modal ds-modal--sm">
        {/* Header */}
        <div
          className="ds-modal-header"
          style={{
            position: 'relative',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '10px',
            padding: '24px 22px 18px',
          }}
        >
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--accent)',
              color: 'var(--text-on-accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <Shield size={20} strokeWidth={2.4} />
          </div>
          <div>
            <h2 className="ds-modal-title" style={{ margin: 0 }}>
              Sign in to Agent AARK
            </h2>
            <p className="ds-modal-description" style={{ margin: '4px 0 0' }}>
              SRE Incident Command & Triage Portal
            </p>
          </div>

          <button
            id="close-login-modal-btn"
            onClick={onClose}
            className="ds-btn ds-btn--ghost ds-btn--icon ds-btn--sm"
            style={{ position: 'absolute', top: '12px', right: '12px' }}
            title="Close dialog"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Tab switchers: Standard vs 1-Click Demo */}
        <div style={{ padding: '16px 22px 0' }}>
          <div className="ds-segmented" style={{ display: 'flex', width: '100%' }}>
            <button
              type="button"
              onClick={() => setActiveTab('standard')}
              className={`ds-segmented-item${activeTab === 'standard' ? ' ds-segmented-item--active' : ''}`}
              style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              Enterprise Login
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('demo')}
              className={`ds-segmented-item${activeTab === 'demo' ? ' ds-segmented-item--active' : ''}`}
              style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
            >
              <Sparkles size={14} />
              <span>1-Click SRE Profiles</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="ds-modal-body">
          {errorMessage && (
            <div className="ds-banner ds-banner--danger" style={{ marginBottom: '16px' }}>
              <span>{errorMessage}</span>
            </div>
          )}

          {activeTab === 'standard' ? (
            <form onSubmit={handleCustomSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="ds-field">
                <label className="ds-label" htmlFor="login-name">
                  {mode === 'signup' ? 'Full Name' : 'Full Name (Optional)'}
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <User
                    size={16}
                    color="var(--text-muted)"
                    style={{ position: 'absolute', left: '12px', pointerEvents: 'none' }}
                  />
                  <input
                    id="login-name"
                    type="text"
                    className="ds-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Alex Morgan"
                    style={{ paddingLeft: '36px' }}
                  />
                </div>
              </div>

              <div className="ds-field">
                <label className="ds-label" htmlFor="login-email">
                  Corporate Email
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <Mail
                    size={16}
                    color="var(--text-muted)"
                    style={{ position: 'absolute', left: '12px', pointerEvents: 'none' }}
                  />
                  <input
                    id="login-email"
                    type="email"
                    className="ds-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="sre.oncall@enterprise.io"
                    style={{ paddingLeft: '36px' }}
                  />
                </div>
              </div>

              <div className="ds-field">
                <label className="ds-label" htmlFor="login-password">
                  Password / Passkey
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <Lock
                    size={16}
                    color="var(--text-muted)"
                    style={{ position: 'absolute', left: '12px', pointerEvents: 'none' }}
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    className="ds-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'At least 12 characters' : 'Enter password or passkey'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    style={{ paddingLeft: '36px', paddingRight: '40px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="ds-btn ds-btn--ghost ds-btn--icon ds-btn--sm"
                    style={{ position: 'absolute', right: '6px' }}
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: 'var(--fs-sm)',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  className="ds-checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember session on this device</span>
              </label>

              <button
                id="submit-login-btn"
                type="submit"
                disabled={isLoading}
                className="ds-btn ds-btn--primary ds-btn--lg ds-btn--block"
                style={{ marginTop: '4px' }}
              >
                {isLoading ? (
                  <span>Authenticating...</span>
                ) : (
                  <>
                    <span>{mode === 'signup' ? 'Create Account' : 'Sign In to Agent AARK'}</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'signin' ? 'signup' : 'signin');
                  setErrorMessage(null);
                }}
                className="ds-btn ds-btn--ghost ds-btn--block"
              >
                {mode === 'signin' ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
              </button>
            </form>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <p className="ds-hint" style={{ margin: '0 0 4px', lineHeight: 1.5 }}>
                Select an enterprise on-call profile to immediately simulate authentic incident commander triage workflows:
              </p>

              {DEMO_USERS.map((demo) => (
                <button
                  key={demo.id}
                  type="button"
                  onClick={() => handleDemoLogin(demo)}
                  className="ds-card ds-btn"
                  style={{
                    width: '100%',
                    height: 'auto',
                    padding: '14px 16px',
                    borderRadius: 'var(--radius-md)',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                    textAlign: 'left',
                    whiteSpace: 'normal',
                    lineHeight: 1.4,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '50%',
                        background: 'var(--accent)',
                        color: 'var(--text-on-accent)',
                        fontWeight: 650,
                        fontSize: 'var(--fs-base)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {demo.avatarInitials}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 'var(--fs-md)', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {demo.name}
                        </span>
                        <span className={`ds-badge ${demo.isAdmin ? 'ds-badge--success' : 'ds-badge--info'}`}>
                          {demo.isAdmin ? 'ADMIN' : 'USER'}
                        </span>
                      </div>
                      <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)' }}>
                        {demo.role}
                      </div>
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {demo.email} • {demo.clusterAccess?.split(',')[0]}
                      </div>
                    </div>
                  </div>

                  <span className="ds-badge ds-badge--solid" style={{ flexShrink: 0 }}>
                    <span>Use</span>
                    <ArrowRight size={12} />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

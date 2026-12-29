'use client';

import React, { useState } from 'react';
import { X, Mail, Lock, Shield, Eye, EyeOff, CheckCircle2, Sparkles, User, ArrowRight } from 'lucide-react';
import { UserProfile } from '../types';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: UserProfile) => void;
}

<<<<<<< HEAD
export const DEMO_USERS: UserProfile[] = [
=======
const DEMO_USERS: UserProfile[] = [
>>>>>>> origin/main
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
<<<<<<< HEAD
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
=======
>>>>>>> origin/main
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
<<<<<<< HEAD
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

=======

  if (!isOpen) return null;

>>>>>>> origin/main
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

<<<<<<< HEAD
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
=======
    setTimeout(() => {
      const derivedName = name.trim() || email.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      const initials = derivedName
        .split(' ')
        .map(w => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase() || 'US';

      const user: UserProfile = {
        id: `user-${Date.now()}`,
        name: derivedName,
        email: email.trim(),
        role: 'SRE Incident Responder',
        team: 'Production Engineering',
        clusterAccess: 'prod-cluster-primary',
        avatarInitials: initials,
      };

      setIsLoading(false);
      onLoginSuccess(user);
      onClose();
    }, 600);
>>>>>>> origin/main
  };

  const handleDemoLogin = (demoUser: UserProfile) => {
    setIsLoading(true);
    setErrorMessage(null);

<<<<<<< HEAD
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
=======
    setTimeout(() => {
      setIsLoading(false);
      onLoginSuccess(demoUser);
      onClose();
    }, 450);
>>>>>>> origin/main
  };

  return (
    <div
      id="login-modal-overlay"
<<<<<<< HEAD
      className="ds-modal-overlay"
=======
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'var(--bg-modal-overlay)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
        padding: '20px',
      }}
>>>>>>> origin/main
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
<<<<<<< HEAD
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
=======
      <div
        id="login-modal-card"
        style={{
          width: '100%',
          maxWidth: '460px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-accent)',
          borderRadius: '18px',
          boxShadow: 'var(--shadow-modal)',
          overflow: 'hidden',
          animation: 'fadeInSlideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '20px 24px 16px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #76b900 0%, #22c55e 55%, #10b981 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(34, 197, 94, 0.35)',
              }}
            >
              <Shield size={19} color="#ffffff" strokeWidth={2.4} />
            </div>
            <div>
              <h2
                style={{
                  fontSize: '1.1rem',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  margin: 0,
                  letterSpacing: '-0.01em',
                }}
              >
                Sign In to Agent Nivi
              </h2>
              <p
                style={{
                  fontSize: '0.78rem',
                  color: 'var(--text-muted)',
                  margin: '2px 0 0',
                }}
              >
                SRE Incident Command & Triage Portal
              </p>
            </div>
>>>>>>> origin/main
          </div>

          <button
            id="close-login-modal-btn"
            onClick={onClose}
<<<<<<< HEAD
            className="ds-btn ds-btn--ghost ds-btn--icon ds-btn--sm"
            style={{ position: 'absolute', top: '12px', right: '12px' }}
            title="Close dialog"
            aria-label="Close"
          >
            <X size={16} />
=======
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = 'var(--text-primary)';
              e.currentTarget.style.background = 'var(--bg-card-hover)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = 'var(--text-muted)';
              e.currentTarget.style.background = 'transparent';
            }}
            title="Close dialog"
            aria-label="Close"
          >
            <X size={18} />
>>>>>>> origin/main
          </button>
        </div>

        {/* Tab switchers: Standard vs 1-Click Demo */}
<<<<<<< HEAD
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
=======
        <div
          style={{
            display: 'flex',
            padding: '12px 24px 0',
            gap: '8px',
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('standard')}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: '8px',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
              border: 'none',
              background: activeTab === 'standard' ? 'var(--p4-bg)' : 'transparent',
              color: activeTab === 'standard' ? 'var(--brand-blue)' : 'var(--text-secondary)',
              transition: 'all 0.15s ease',
            }}
          >
            Enterprise Login
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('demo')}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: '8px',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
              border: 'none',
              background: activeTab === 'demo' ? 'var(--p4-bg)' : 'transparent',
              color: activeTab === 'demo' ? 'var(--brand-blue)' : 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              transition: 'all 0.15s ease',
            }}
          >
            <Sparkles size={14} />
            <span>1-Click SRE Profiles</span>
          </button>
        </div>

        {/* Content Body */}
        <div style={{ padding: '20px 24px 24px' }}>
          {errorMessage && (
            <div
              style={{
                marginBottom: '16px',
                padding: '10px 14px',
                borderRadius: '8px',
                background: 'var(--p1-bg)',
                border: '1px solid var(--p1-border)',
                color: 'var(--p1-color)',
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
>>>>>>> origin/main
              <span>{errorMessage}</span>
            </div>
          )}

          {activeTab === 'standard' ? (
<<<<<<< HEAD
            <form onSubmit={handleCustomSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="ds-field">
                <label className="ds-label" htmlFor="login-name">
                  {mode === 'signup' ? 'Full Name' : 'Full Name (Optional)'}
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
=======
            <form onSubmit={handleCustomSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    color: 'var(--text-secondary)',
                    marginBottom: '6px',
                  }}
                >
                  Full Name (Optional)
                </label>
                <div
                  style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
>>>>>>> origin/main
                  <User
                    size={16}
                    color="var(--text-muted)"
                    style={{ position: 'absolute', left: '12px', pointerEvents: 'none' }}
                  />
                  <input
<<<<<<< HEAD
                    id="login-name"
                    type="text"
                    className="ds-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Alex Morgan"
                    style={{ paddingLeft: '36px' }}
=======
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Alex Morgan"
                    style={{
                      width: '100%',
                      padding: '10px 12px 10px 38px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-accent)',
                      background: 'var(--bg-input)',
                      color: 'var(--text-primary)',
                      fontSize: '0.86rem',
                      outline: 'none',
                    }}
>>>>>>> origin/main
                  />
                </div>
              </div>

<<<<<<< HEAD
              <div className="ds-field">
                <label className="ds-label" htmlFor="login-email">
                  Corporate Email
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
=======
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    color: 'var(--text-secondary)',
                    marginBottom: '6px',
                  }}
                >
                  Corporate Email
                </label>
                <div
                  style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
>>>>>>> origin/main
                  <Mail
                    size={16}
                    color="var(--text-muted)"
                    style={{ position: 'absolute', left: '12px', pointerEvents: 'none' }}
                  />
                  <input
<<<<<<< HEAD
                    id="login-email"
                    type="email"
                    className="ds-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="sre.oncall@enterprise.io"
                    style={{ paddingLeft: '36px' }}
=======
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="sre.oncall@enterprise.io"
                    style={{
                      width: '100%',
                      padding: '10px 12px 10px 38px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-accent)',
                      background: 'var(--bg-input)',
                      color: 'var(--text-primary)',
                      fontSize: '0.86rem',
                      outline: 'none',
                    }}
>>>>>>> origin/main
                  />
                </div>
              </div>

<<<<<<< HEAD
              <div className="ds-field">
                <label className="ds-label" htmlFor="login-password">
                  Password / Passkey
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
=======
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    color: 'var(--text-secondary)',
                    marginBottom: '6px',
                  }}
                >
                  Password / Passkey
                </label>
                <div
                  style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
>>>>>>> origin/main
                  <Lock
                    size={16}
                    color="var(--text-muted)"
                    style={{ position: 'absolute', left: '12px', pointerEvents: 'none' }}
                  />
                  <input
<<<<<<< HEAD
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    className="ds-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'At least 12 characters' : 'Enter password or passkey'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    style={{ paddingLeft: '36px', paddingRight: '40px' }}
=======
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password or passkey"
                    style={{
                      width: '100%',
                      padding: '10px 38px 10px 38px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-accent)',
                      background: 'var(--bg-input)',
                      color: 'var(--text-primary)',
                      fontSize: '0.86rem',
                      outline: 'none',
                    }}
>>>>>>> origin/main
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
<<<<<<< HEAD
                    className="ds-btn ds-btn--ghost ds-btn--icon ds-btn--sm"
                    style={{ position: 'absolute', right: '6px' }}
=======
                    style={{
                      position: 'absolute',
                      right: '10px',
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      padding: '4px',
                      display: 'flex',
                      alignItems: 'center',
                    }}
>>>>>>> origin/main
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

<<<<<<< HEAD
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
=======
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: '2px',
                }}
              >
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '0.78rem',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    style={{ accentColor: 'var(--brand-emerald)', cursor: 'pointer' }}
                  />
                  <span>Remember session on this device</span>
                </label>
              </div>
>>>>>>> origin/main

              <button
                id="submit-login-btn"
                type="submit"
                disabled={isLoading}
<<<<<<< HEAD
                className="ds-btn ds-btn--primary ds-btn--lg ds-btn--block"
                style={{ marginTop: '4px' }}
=======
                style={{
                  marginTop: '8px',
                  padding: '11px 16px',
                  borderRadius: '10px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #76b900 0%, #22c55e 55%, #10b981 100%)',
                  color: '#ffffff',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                  boxShadow: '0 3px 12px rgba(34, 197, 94, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  transition: 'opacity 0.15s ease',
                  opacity: isLoading ? 0.75 : 1,
                }}
>>>>>>> origin/main
              >
                {isLoading ? (
                  <span>Authenticating...</span>
                ) : (
                  <>
<<<<<<< HEAD
                    <span>{mode === 'signup' ? 'Create Account' : 'Sign In to Agent AARK'}</span>
=======
                    <span>Sign In to Agent Nivi</span>
>>>>>>> origin/main
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
<<<<<<< HEAD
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
=======
            </form>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <p
                style={{
                  fontSize: '0.8rem',
                  color: 'var(--text-secondary)',
                  margin: '0 0 4px',
                  lineHeight: '1.4',
                }}
              >
>>>>>>> origin/main
                Select an enterprise on-call profile to immediately simulate authentic incident commander triage workflows:
              </p>

              {DEMO_USERS.map((demo) => (
<<<<<<< HEAD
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
=======
                <div
                  key={demo.id}
                  onClick={() => handleDemoLogin(demo)}
                  style={{
                    padding: '14px',
                    borderRadius: '12px',
                    border: '1px solid var(--border-accent)',
                    background: 'var(--bg-card-alt)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    transition: 'all 0.18s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--brand-emerald)';
                    e.currentTarget.style.background = 'var(--bg-card-hover)';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-accent)';
                    e.currentTarget.style.background = 'var(--bg-card-alt)';
                    e.currentTarget.style.transform = 'none';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
>>>>>>> origin/main
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '50%',
<<<<<<< HEAD
                        background: 'var(--accent)',
                        color: 'var(--text-on-accent)',
                        fontWeight: 650,
                        fontSize: 'var(--fs-base)',
=======
                        background: 'linear-gradient(135deg, #1a73e8 0%, #38bdf8 100%)',
                        color: '#ffffff',
                        fontWeight: 700,
                        fontSize: '0.85rem',
>>>>>>> origin/main
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {demo.avatarInitials}
                    </div>
<<<<<<< HEAD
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
=======
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {demo.name}
                        </span>
                        <span style={{
                          fontSize: '0.64rem',
                          fontWeight: 700,
                          padding: '1px 7px',
                          borderRadius: '6px',
                          background: demo.isAdmin ? 'rgba(34, 197, 94, 0.15)' : 'rgba(26, 115, 232, 0.15)',
                          color: demo.isAdmin ? '#16a34a' : '#1a73e8',
                          border: demo.isAdmin ? '1px solid rgba(34, 197, 94, 0.3)' : '1px solid rgba(26, 115, 232, 0.3)',
                          letterSpacing: '0.03em',
                        }}>
                          {demo.isAdmin ? 'ADMIN' : 'USER'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                        {demo.role}
                      </div>
                      <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '2px' }}>
>>>>>>> origin/main
                        {demo.email} • {demo.clusterAccess?.split(',')[0]}
                      </div>
                    </div>
                  </div>

<<<<<<< HEAD
                  <span className="ds-badge ds-badge--solid" style={{ flexShrink: 0 }}>
                    <span>Use</span>
                    <ArrowRight size={12} />
                  </span>
                </button>
=======
                  <div
                    style={{
                      padding: '6px 12px',
                      borderRadius: '20px',
                      background: 'var(--p4-bg)',
                      color: 'var(--brand-blue)',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <span>Use</span>
                    <ArrowRight size={12} />
                  </div>
                </div>
>>>>>>> origin/main
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

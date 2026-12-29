'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  X, 
  Search, 
  BookOpen, 
  Clock, 
  ShieldAlert, 
  Terminal, 
  Copy, 
  Check, 
  ExternalLink, 
  ArrowRight,
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Cpu,
  Database
} from 'lucide-react';
import { KNOWLEDGE_BASE } from '../data/knowledgeBase';
import { KBArticle, SeverityLevel, UserProfile } from '../types';

interface KBModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedArticleId?: string;
  onInjectArticleSample?: (snippet: string) => void;
  currentUser?: UserProfile | null;
}

export const KBModal: React.FC<KBModalProps> = ({
  isOpen,
  onClose,
  selectedArticleId,
  onInjectArticleSample,
  currentUser,
}) => {
  // Priya acts as a user (no SOP ingest/upload); Alex Morgan acts as an Admin (can ingest/upload SOPs)
  const isAdmin = Boolean(
    currentUser?.isAdmin ||
    (currentUser?.name && currentUser.name.toLowerCase().includes('alex'))
  );
  const isPriya = Boolean(
    currentUser?.name && currentUser.name.toLowerCase().includes('priya')
  );
  const canIngest = isAdmin && !isPriya;

  const [activeTab, setActiveTab] = useState<'browse' | 'ingest'>('browse');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [articles, setArticles] = useState<KBArticle[]>(KNOWLEDGE_BASE);
  const [activeArticleId, setActiveArticleId] = useState<string>(selectedArticleId || KNOWLEDGE_BASE[0].id);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  // Sync selected article when modal opens or when selectedArticleId prop changes
  useEffect(() => {
    if (selectedArticleId) {
      setActiveArticleId(selectedArticleId);
      setSearchQuery('');
      setSelectedCategory('All');
    }
  }, [selectedArticleId, isOpen]);

  // Fetch all documents from Supabase to merge any newly uploaded or custom runbooks
  useEffect(() => {
    if (!isOpen) return;

    fetch('/api/kb/documents')
      .then(res => res.json())
      .then(data => {
        if (data && Array.isArray(data.documents) && data.documents.length > 0) {
          setArticles(prev => {
            const existingIds = new Set(prev.map(a => a.id));
            const newArticles: KBArticle[] = [];
            for (const doc of data.documents) {
              if (!existingIds.has(doc.id)) {
                newArticles.push({
                  id: doc.id,
                  title: doc.title,
                  category: doc.category || 'Application Runtime',
                  severity: doc.severity || 'P2 - HIGH',
                  errorCodes: [doc.id],
                  keywords: [doc.id.toLowerCase(), doc.title.toLowerCase()],
                  summary: doc.summary || doc.title,
                  rootCause: doc.rootCause || 'Custom ingested SRE runbook / SOP.',
                  symptoms: ['Telemetry or alert corresponding to ' + doc.title],
                  steps: [
                    {
                      id: `${doc.id}-step-1`,
                      stepNumber: 1,
                      title: 'Execute Ingested Runbook Procedure',
                      action: doc.summary || 'Follow procedure documented in authoritative SRE repository.'
                    }
                  ],
                  escalationPath: 'Page On-Call Tier 1 / Tier 2 SRE',
                  affectedServices: ['Production Cluster'],
                  estimatedResolutionMinutes: 15
                });
              }
            }
            return newArticles.length > 0 ? [...prev, ...newArticles] : prev;
          });
        }
      })
      .catch(() => {});
  }, [isOpen]);

  // If permissions change or a non-admin user is on ingest tab, automatically switch to browse
  useEffect(() => {
    if (!canIngest && activeTab === 'ingest') {
      setActiveTab('browse');
    }
  }, [canIngest, activeTab]);

  // Ingestion form state
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState('Kubernetes & Containers');
  const [uploadSeverity, setUploadSeverity] = useState<SeverityLevel>('P2 - HIGH');
  const [uploadContent, setUploadContent] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<{
    success: boolean;
    message: string;
    documentId?: string;
    chunkCount?: number;
    storageEngine?: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const categories = [
    'All',
    'Networking & Gateway',
    'Database & Storage',
    'Kubernetes & Containers',
    'Auth & Security',
    'Cloud & Infrastructure',
    'Application Runtime'
  ];

  const filteredArticles = articles.filter(article => {
    const matchesCategory = selectedCategory === 'All' || article.category === selectedCategory;
    const matchesSearch = 
      article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (article.errorCodes || []).some(c => c.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (article.keywords || []).some(k => k.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const activeArticle = articles.find(a => a.id === activeArticleId) || filteredArticles[0] || articles[0];

  const copyCommand = (cmd: string, id: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedCmd(id);
    setTimeout(() => setCopiedCmd(null), 2000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!uploadTitle) {
      setUploadTitle(file.name.replace(/\.[^/.]+$/, ''));
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        setUploadContent(text);
      }
    };
    reader.readAsText(file);
  };

  const handleIngestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadContent.trim() || isUploading) return;

    setIsUploading(true);
    setUploadStatus(null);

    try {
      const res = await fetch('/api/kb/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: uploadTitle.trim() || 'Custom SRE Runbook',
          category: uploadCategory,
          severity: uploadSeverity,
          content: uploadContent.trim(),
          userName: currentUser?.name,
          isAdmin: currentUser?.isAdmin,
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setUploadStatus({
          success: true,
          message: `Successfully ingested and vector-indexed with NVIDIA NV-Embed-v2!`,
          documentId: data.documentId,
          chunkCount: data.chunkCount,
          storageEngine: data.storageEngine === 'supabase' ? 'Supabase pgvector' : 'Local In-Memory Vector Store'
        });
        // Clear form
        setUploadContent('');
        setUploadTitle('');
      } else {
        setUploadStatus({
          success: false,
          message: data.error || 'Failed to ingest runbook document.'
        });
      }
    } catch (err: any) {
      setUploadStatus({
        success: false,
        message: err.message || 'Network error during document ingestion.'
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="ds-modal-overlay">
      <div
        className="ds-modal ds-modal--xl"
        style={{ height: '86vh' }}
      >
        {/* Modal Header */}
        <div className="ds-modal-header" style={{ alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--accent-soft)',
                border: '1px solid var(--accent-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <BookOpen size={20} color="var(--accent)" />
            </div>
            <div style={{ minWidth: 0 }}>
              <h2 className="ds-modal-title">
                IT Knowledge Base & RAG Vector Engine
              </h2>
              <p className="ds-modal-description">
                Authoritative SRE Runbooks & Dynamic Vector Ingestion via NVIDIA NV-Embed-v2
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {/* Tab Switcher */}
            <div className="ds-segmented">
              <button
                onClick={() => setActiveTab('browse')}
                className={`ds-segmented-item${activeTab === 'browse' ? ' ds-segmented-item--active' : ''}`}
              >
                Browse SOPs ({articles.length})
              </button>
              {canIngest && (
                <button
                  id="kb-tab-ingest"
                  onClick={() => setActiveTab('ingest')}
                  className={`ds-segmented-item${activeTab === 'ingest' ? ' ds-segmented-item--active' : ''}`}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <UploadCloud size={14} />
                  <span>Ingest / Upload SOP</span>
                  <span className="ds-badge ds-badge--info">
                    ADMIN
                  </span>
                </button>
              )}
            </div>

            <button
              onClick={onClose}
              className="ds-btn ds-btn--ghost ds-btn--icon ds-btn--sm"
              title="Close"
              aria-label="Close modal"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Tab 1: Browse SOP Runbooks */}
        {activeTab === 'browse' && (
          <>
            {/* Search & Filters */}
            <div
              style={{
                padding: '12px 22px',
                borderBottom: '1px solid var(--border-subtle)',
                display: 'flex',
                gap: '12px',
                alignItems: 'center',
                background: 'var(--bg-secondary)',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ position: 'relative', flex: '1 1 240px', minWidth: 'min(240px, 100%)' }}>
                <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                <input
                  type="text"
                  className="ds-input"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search error codes (e.g. 504, 137, ORA), symptoms, keywords..."
                  style={{ paddingLeft: '36px' }}
                />
              </div>

              {/* Category Filter Pills */}
              <div className="ds-segmented" style={{ overflowX: 'auto', maxWidth: '100%' }}>
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`ds-segmented-item${selectedCategory === cat ? ' ds-segmented-item--active' : ''}`}
                    style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Main Body: Two Columns (Article List + Article View) */}
            <div style={{ display: 'flex', flexWrap: 'wrap', flex: 1, minHeight: 0, overflow: 'hidden' }}>
              {/* Article List Pane */}
              <div
                style={{
                  flex: '0 1 360px',
                  maxWidth: '100%',
                  minWidth: 0,
                  borderRight: '1px solid var(--border-subtle)',
                  overflowY: 'auto',
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  background: 'var(--bg-secondary)',
                }}
              >
                {filteredArticles.length === 0 ? (
                  <div className="ds-empty">
                    <div>No SOPs matched your query.</div>
                  </div>
                ) : (
                  filteredArticles.map(article => {
                    const isSelected = activeArticle?.id === article.id;
                    const isP1 = article.severity.startsWith('P1');
                    const isP2 = article.severity.startsWith('P2');
                    const badgeClass = isP1 ? 'badge-p1' : isP2 ? 'badge-p2' : 'badge-p3';

                    return (
                      <div
                        key={article.id}
                        onClick={() => setActiveArticleId(article.id)}
                        className="ds-card"
                        style={{
                          padding: '12px 14px',
                          cursor: 'pointer',
                          background: isSelected ? 'var(--accent-soft)' : 'var(--bg-card)',
                          borderColor: isSelected ? 'var(--accent)' : 'var(--border-accent)',
                          boxShadow: isSelected ? 'var(--shadow-sm)' : 'none',
                          transition: 'background-color 0.15s ease, border-color 0.15s ease',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '4px' }}>
                          <span style={{ fontSize: 'var(--fs-sm)', fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--accent)' }}>
                            {article.id}
                          </span>
                          <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, padding: '2px 6px', borderRadius: '4px' }} className={badgeClass}>
                            {article.severity.split(' - ')[0]}
                          </span>
                        </div>

                        <h4 style={{ fontSize: 'var(--fs-md)', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px', lineHeight: 1.3 }}>
                          {article.title}
                        </h4>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
                          <span>{article.category}</span>
                          <span>•</span>
                          <span>{article.steps.length} steps</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Article Full Detail View */}
              {activeArticle ? (
                <div style={{ flex: '1 1 360px', minWidth: 0, overflowY: 'auto', padding: '20px 24px', background: 'var(--bg-card)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: 'var(--fs-sm)',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: '6px',
                          background: 'var(--accent-soft)',
                          color: 'var(--accent)',
                        }}
                      >
                        {activeArticle.id}
                      </span>
                      <span
                        style={{
                          fontSize: 'var(--fs-sm)',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: '6px',
                        }}
                        className={activeArticle.severity.startsWith('P1') ? 'badge-p1' : 'badge-p2'}
                      >
                        {activeArticle.severity}
                      </span>
                    </div>

                    {onInjectArticleSample && (
                      <button
                        onClick={() => {
                          onInjectArticleSample(activeArticle.errorCodes[0] || activeArticle.title);
                          onClose();
                        }}
                        className="ds-btn ds-btn--primary ds-btn--sm"
                      >
                        <span>Test Triage on this SOP</span>
                        <ArrowRight size={14} />
                      </button>
                    )}
                  </div>

                  <h1 style={{ fontSize: 'var(--fs-xl)', fontWeight: 650, color: 'var(--text-primary)', lineHeight: 1.3, marginBottom: '10px' }}>
                    {activeArticle.title}
                  </h1>

                  <p style={{ fontSize: 'var(--fs-md)', color: 'var(--text-secondary)', lineHeight: 1.55, marginBottom: '20px' }}>
                    {activeArticle.summary}
                  </p>

                  {/* Error Codes & Keywords */}
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '6px',
                      marginBottom: '20px',
                      padding: '12px 16px',
                      background: 'var(--bg-card-alt)',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginRight: '6px', fontWeight: 500 }}>
                      Target Error Codes:
                    </span>
                    {(activeArticle.errorCodes || []).map((code, idx) => (
                      <span
                        key={idx}
                        className="ds-badge"
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: 'var(--fs-sm)',
                          fontWeight: 600,
                          color: 'var(--text-primary)',
                        }}
                      >
                        {code}
                      </span>
                    ))}
                  </div>

                  {/* Root Cause Box */}
                  <div
                    style={{
                      padding: '16px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--accent-soft)',
                      borderLeft: '3px solid var(--accent)',
                      marginBottom: '22px',
                    }}
                  >
                    <div className="ds-section-title" style={{ color: 'var(--accent)', marginBottom: '4px' }}>
                      Root Cause Explanation
                    </div>
                    <div style={{ fontSize: 'var(--fs-md)', color: 'var(--text-primary)', lineHeight: 1.45 }}>
                      {activeArticle.rootCause}
                    </div>
                  </div>

                  {/* SOP Steps */}
                  <div style={{ marginBottom: '22px' }}>
                    <h3 style={{ fontSize: 'var(--fs-lg)', fontWeight: 650, color: 'var(--text-primary)', marginBottom: '12px' }}>
                      Official Remediation Checklist
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {(activeArticle.steps || []).map(step => (
                        <div
                          key={step.id}
                          className="ds-card"
                          style={{
                            padding: '14px 16px',
                            background: 'var(--bg-card-alt)',
                          }}
                        >
                          <div style={{ fontSize: 'var(--fs-md)', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
                            Step {step.stepNumber}: {step.title}
                          </div>
                          <div style={{ fontSize: 'var(--fs-base)', color: 'var(--text-secondary)', marginBottom: step.command ? '10px' : '0', lineHeight: 1.4 }}>
                            {step.action}
                          </div>
                          {step.command && (
                            <div
                              style={{
                                background: 'var(--bg-terminal)',
                                padding: '8px 8px 8px 14px',
                                borderRadius: 'var(--radius-sm)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '8px',
                                marginTop: '6px',
                              }}
                            >
                              <code style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-on-accent)', fontFamily: 'var(--font-mono)', overflowX: 'auto', minWidth: 0 }}>
                                $ {step.command}
                              </code>
                              <button
                                onClick={() => copyCommand(step.command!, step.id)}
                                className="ds-btn ds-btn--ghost ds-btn--icon ds-btn--sm"
                                style={{ color: copiedCmd === step.id ? 'var(--success)' : 'var(--text-muted)', flexShrink: 0 }}
                                title="Copy command"
                                aria-label="Copy command"
                              >
                                {copiedCmd === step.id ? <Check size={14} /> : <Copy size={14} />}
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Escalation Details */}
                  <div
                    style={{
                      padding: '14px 16px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--danger-bg)',
                      border: '1px solid var(--danger-border)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px 16px',
                    }}
                  >
                    <div style={{ fontSize: 'var(--fs-base)', color: 'var(--danger)' }}>
                      <strong>Escalation Path:</strong> {activeArticle.escalationPath}
                    </div>
                    <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
                      Target Resolution: ~{activeArticle.estimatedResolutionMinutes}m
                    </div>
                  </div>
                </div>
              ) : (
                <div className="ds-empty" style={{ flex: '1 1 360px', margin: '16px' }}>
                  <div>Select an article to view details</div>
                </div>
              )}
            </div>
          </>
        )}

        {/* Tab 2: Dynamic Ingestion / File Upload (NV-Embed-v2 + pgvector) — Admin Only */}
        {activeTab === 'ingest' && canIngest && (
          <form
            onSubmit={handleIngestSubmit}
            style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
          >
            <div className="ds-modal-body">
              <div style={{ maxWidth: '820px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div
                className="ds-banner ds-banner--info"
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--accent-soft)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <Cpu size={16} color="var(--accent)" />
                  </div>
                  <div>
                    <h3 style={{ fontSize: 'var(--fs-md)', fontWeight: 650, color: 'var(--text-primary)', marginBottom: '2px' }}>
                      Dynamic SRE RAG Ingestion Pipeline
                    </h3>
                    <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)' }}>
                      Automatically extracts headings and CLI commands, generates 4096-dim <strong>NVIDIA NV-Embed-v2</strong> vectors, and indexes them into <strong>Supabase pgvector</strong> / local store.
                    </p>
                  </div>
                </div>
                <span className="ds-badge ds-badge--success" style={{ gap: '4px', whiteSpace: 'nowrap' }}>
                  <Database size={12} />
                  pgvector Active
                </span>
              </div>

              {/* Upload Form */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(200px, 100%), 1fr))', gap: '14px' }}>
                  <div>
                    <label className="ds-label" style={{ display: 'block', marginBottom: '6px' }}>
                      Runbook Document Title
                    </label>
                    <input
                      className="ds-input"
                      type="text"
                      value={uploadTitle}
                      onChange={e => setUploadTitle(e.target.value)}
                      placeholder="e.g. AWS Aurora DB Failover & Replica Lag SOP"
                      required
                    />
                  </div>

                  <div>
                    <label className="ds-label" style={{ display: 'block', marginBottom: '6px' }}>
                      SRE Category
                    </label>
                    <select
                      className="ds-select"
                      value={uploadCategory}
                      onChange={e => setUploadCategory(e.target.value)}
                    >
                      {categories.filter(c => c !== 'All').map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="ds-label" style={{ display: 'block', marginBottom: '6px' }}>
                      Default Severity
                    </label>
                    <select
                      className="ds-select"
                      value={uploadSeverity}
                      onChange={e => setUploadSeverity(e.target.value as SeverityLevel)}
                    >
                      <option value="P1 - CRITICAL">P1 - CRITICAL</option>
                      <option value="P2 - HIGH">P2 - HIGH</option>
                      <option value="P3 - MEDIUM">P3 - MEDIUM</option>
                      <option value="P4 - LOW">P4 - LOW</option>
                    </select>
                  </div>
                </div>

                {/* Drag-and-Drop or File Picker Bar */}
                <div
                  className="ds-empty"
                  style={{ padding: '24px 20px', cursor: 'pointer', transition: 'border-color 0.15s ease, background-color 0.15s ease' }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".md,.txt,.json,.log"
                    onChange={handleFileUpload}
                    style={{ display: 'none' }}
                  />
                  <UploadCloud size={20} color="var(--accent)" style={{ margin: '0 auto 8px' }} />
                  <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--text-primary)' }}>
                    Click to browse or drop Markdown (.md), Plain Text (.txt), or JSON SOP files
                  </div>
                  <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Sections with `#`, `## Step X`, and CLI commands (`kubectl`, `curl`, `systemctl`) will be automatically preserved.
                  </div>
                </div>

                {/* Markdown / Content Editor */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <label className="ds-label">
                      Runbook Markdown & Step Content
                    </label>
                    <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
                      {uploadContent.length} characters
                    </span>
                  </div>
                  <textarea
                    className="ds-textarea"
                    value={uploadContent}
                    onChange={e => setUploadContent(e.target.value)}
                    placeholder={`# Incident Runbook Title\n\n### Root Cause\nExplain the underlying failure mode or error signature.\n\n## Step 1: Isolate Node\nCheck failing pods:\n\`\`\`bash\nkubectl get pods -n production\n\`\`\`\n\n## Step 2: Rollback Deployment\n\`\`\`bash\nkubectl rollout undo deployment/api-server\n\`\`\``}
                    rows={10}
                    required
                    style={{ fontFamily: 'var(--font-mono)', lineHeight: 1.5 }}
                  />
                </div>

                {/* Status Message */}
                {uploadStatus && (
                  <div
                    className={`ds-banner ${uploadStatus.success ? 'ds-banner--success' : 'ds-banner--danger'}`}
                    style={{ display: 'flex', alignItems: 'center', gap: '10px' }}
                  >
                    {uploadStatus.success ? (
                      <CheckCircle2 size={16} color="var(--success)" />
                    ) : (
                      <AlertCircle size={16} color="var(--danger)" />
                    )}
                    <div style={{ fontSize: 'var(--fs-base)' }}>
                      <strong>{uploadStatus.message}</strong>
                      {uploadStatus.chunkCount && (
                        <div style={{ marginTop: '2px', fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)' }}>
                          Document ID: <code>{uploadStatus.documentId}</code> • Indexed Chunks: {uploadStatus.chunkCount} • Target: {uploadStatus.storageEngine}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="ds-modal-footer">
              <button
                type="button"
                className="ds-btn"
                onClick={() => {
                  setUploadTitle('');
                  setUploadContent('');
                  setUploadStatus(null);
                }}
              >
                Clear Form
              </button>

              <button
                type="submit"
                className="ds-btn ds-btn--primary"
                disabled={isUploading || !uploadContent.trim()}
              >
                {isUploading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Generating NV-Embed-v2 Vectors...
                  </>
                ) : (
                  <>
                    <Cpu size={16} />
                    Index Runbook into RAG
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

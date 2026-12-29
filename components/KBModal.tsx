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
<<<<<<< HEAD
    <div className="ds-modal-overlay">
      <div
        className="ds-modal ds-modal--xl"
        style={{ height: '86vh' }}
      >
        {/* Modal Header */}
        <div className="ds-modal-header" style={{ alignItems: 'center' }}>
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
          maxWidth: '1100px',
          height: '86vh',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-accent)',
          borderRadius: '16px',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: 'var(--shadow-modal)',
          overflow: 'hidden',
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '16px 24px',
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
                width: '38px',
                height: '38px',
<<<<<<< HEAD
                borderRadius: 'var(--radius-sm)',
                background: 'var(--accent-soft)',
                border: '1px solid var(--accent-border)',
=======
                borderRadius: '10px',
                background: 'var(--p4-bg)',
>>>>>>> origin/main
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
<<<<<<< HEAD
              <BookOpen size={20} color="var(--accent)" />
            </div>
            <div style={{ minWidth: 0 }}>
              <h2 className="ds-modal-title">
                IT Knowledge Base & RAG Vector Engine
              </h2>
              <p className="ds-modal-description">
=======
              <BookOpen size={20} color="var(--text-highlight)" />
            </div>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                IT Knowledge Base & RAG Vector Engine
              </h2>
              <p style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
>>>>>>> origin/main
                Authoritative SRE Runbooks & Dynamic Vector Ingestion via NVIDIA NV-Embed-v2
              </p>
            </div>
          </div>

<<<<<<< HEAD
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
=======
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {/* Tab Switcher */}
            <div style={{
              display: 'flex',
              background: 'var(--bg-secondary)',
              borderRadius: '20px',
              padding: '3px',
              border: '1px solid var(--border-accent)'
            }}>
              <button
                onClick={() => setActiveTab('browse')}
                style={{
                  padding: '6px 14px',
                  borderRadius: '16px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                  background: activeTab === 'browse' ? 'var(--bg-card)' : 'transparent',
                  color: activeTab === 'browse' ? 'var(--text-highlight)' : 'var(--text-secondary)',
                  boxShadow: activeTab === 'browse' ? 'var(--shadow-sm)' : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                Browse SOPs ({articles.length})
              </button>
              {canIngest && (
                <button
                  id="kb-tab-ingest"
                  onClick={() => setActiveTab('ingest')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 14px',
                    borderRadius: '16px',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    border: 'none',
                    cursor: 'pointer',
                    background: activeTab === 'ingest' ? '#1a73e8' : 'transparent',
                    color: activeTab === 'ingest' ? '#ffffff' : 'var(--text-secondary)',
                    boxShadow: activeTab === 'ingest' ? '0 1px 3px rgba(26,115,232,0.3)' : 'none',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <UploadCloud size={14} />
                  <span>Ingest / Upload SOP</span>
                  <span style={{
                    fontSize: '0.62rem',
                    padding: '1px 5px',
                    borderRadius: '6px',
                    background: 'rgba(255, 255, 255, 0.25)',
                    color: '#ffffff',
                    fontWeight: 700,
                    letterSpacing: '0.02em',
                  }}>
                    ADMIN
                  </span>
                </button>
              )}
            </div>

            <button
              onClick={onClose}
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
                marginLeft: '8px'
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Tab 1: Browse SOP Runbooks */}
        {activeTab === 'browse' && (
          <>
            {/* Search & Filters */}
            <div
              style={{
                padding: '12px 24px',
                borderBottom: '1px solid var(--border-accent)',
                display: 'flex',
                gap: '12px',
                alignItems: 'center',
                background: 'var(--bg-secondary)',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ position: 'relative', flex: '1', minWidth: '240px' }}>
                <Search size={15} color="var(--text-secondary)" style={{ position: 'absolute', left: '12px', top: '10px' }} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search error codes (e.g. 504, 137, ORA), symptoms, keywords..."
                  style={{
                    width: '100%',
                    padding: '8px 12px 8px 36px',
                    borderRadius: '20px',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-accent)',
                    color: 'var(--text-primary)',
                    fontSize: '0.82rem',
                    outline: 'none',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                />
              </div>

              {/* Category Filter Pills */}
              <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '2px' }}>
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    style={{
                      fontSize: '0.74rem',
                      padding: '5px 12px',
                      borderRadius: '16px',
                      background: selectedCategory === cat ? 'var(--p4-bg)' : 'var(--bg-card)',
                      color: selectedCategory === cat ? 'var(--text-highlight)' : 'var(--text-secondary)',
                      border: selectedCategory === cat ? '1px solid var(--text-highlight)' : '1px solid var(--border-accent)',
                      fontWeight: selectedCategory === cat ? 600 : 500,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Main Body: Two Columns (Article List + Article View) */}
            <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
              {/* Article List Pane */}
              <div
                style={{
                  width: '360px',
                  borderRight: '1px solid var(--border-accent)',
                  overflowY: 'auto',
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  background: 'var(--bg-secondary)',
                }}
              >
                {filteredArticles.length === 0 ? (
                  <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                    No SOPs matched your query.
>>>>>>> origin/main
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
<<<<<<< HEAD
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
=======
                        style={{
                          padding: '12px 14px',
                          borderRadius: '10px',
                          background: isSelected ? 'var(--p4-bg)' : 'var(--bg-card)',
                          border: isSelected ? '1px solid var(--text-highlight)' : '1px solid var(--border-accent)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          boxShadow: isSelected ? '0 1px 4px rgba(26, 115, 232, 0.15)' : 'none',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                          <span style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text-highlight)' }}>
                            {article.id}
                          </span>
                          <span style={{ fontSize: '0.66rem', fontWeight: 600, padding: '2px 6px', borderRadius: '4px' }} className={badgeClass}>
>>>>>>> origin/main
                            {article.severity.split(' - ')[0]}
                          </span>
                        </div>

<<<<<<< HEAD
                        <h4 style={{ fontSize: 'var(--fs-md)', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px', lineHeight: 1.3 }}>
                          {article.title}
                        </h4>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
=======
                        <h4 style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px', lineHeight: 1.3 }}>
                          {article.title}
                        </h4>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
>>>>>>> origin/main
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
<<<<<<< HEAD
                <div style={{ flex: '1 1 360px', minWidth: 0, overflowY: 'auto', padding: '20px 24px', background: 'var(--bg-card)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
=======
                <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px', background: 'var(--bg-card)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
>>>>>>> origin/main
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
<<<<<<< HEAD
                          fontSize: 'var(--fs-sm)',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: '6px',
                          background: 'var(--accent-soft)',
                          color: 'var(--accent)',
=======
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: '6px',
                          background: '#e8f0fe',
                          color: '#1a73e8',
>>>>>>> origin/main
                        }}
                      >
                        {activeArticle.id}
                      </span>
                      <span
                        style={{
<<<<<<< HEAD
                          fontSize: 'var(--fs-sm)',
=======
                          fontSize: '0.75rem',
>>>>>>> origin/main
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
<<<<<<< HEAD
                        className="ds-btn ds-btn--primary ds-btn--sm"
                      >
                        <span>Test Triage on this SOP</span>
                        <ArrowRight size={14} />
=======
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px',
                          background: '#1a73e8',
                          color: '#ffffff',
                          padding: '6px 14px',
                          borderRadius: '20px',
                          fontSize: '0.76rem',
                          fontWeight: 600,
                          border: 'none',
                          cursor: 'pointer',
                          boxShadow: '0 1px 3px rgba(26, 115, 232, 0.3)',
                        }}
                      >
                        <span>Test Triage on this SOP</span>
                        <ArrowRight size={13} />
>>>>>>> origin/main
                      </button>
                    )}
                  </div>

<<<<<<< HEAD
                  <h1 style={{ fontSize: 'var(--fs-xl)', fontWeight: 650, color: 'var(--text-primary)', lineHeight: 1.3, marginBottom: '10px' }}>
                    {activeArticle.title}
                  </h1>

                  <p style={{ fontSize: 'var(--fs-md)', color: 'var(--text-secondary)', lineHeight: 1.55, marginBottom: '20px' }}>
=======
                  <h1 style={{ fontSize: '1.35rem', fontWeight: 700, color: '#202124', marginBottom: '10px' }}>
                    {activeArticle.title}
                  </h1>

                  <p style={{ fontSize: '0.9rem', color: '#3c4043', lineHeight: 1.55, marginBottom: '20px' }}>
>>>>>>> origin/main
                    {activeArticle.summary}
                  </p>

                  {/* Error Codes & Keywords */}
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
<<<<<<< HEAD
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
=======
                      gap: '6px',
                      marginBottom: '20px',
                      padding: '12px 16px',
                      background: '#f8f9fa',
                      borderRadius: '10px',
                      border: '1px solid #dadce0',
                    }}
                  >
                    <span style={{ fontSize: '0.76rem', color: '#5f6368', display: 'flex', alignItems: 'center', gap: '4px', marginRight: '6px', fontWeight: 500 }}>
>>>>>>> origin/main
                      Target Error Codes:
                    </span>
                    {(activeArticle.errorCodes || []).map((code, idx) => (
                      <span
                        key={idx}
<<<<<<< HEAD
                        className="ds-badge"
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: 'var(--fs-sm)',
                          fontWeight: 600,
                          color: 'var(--text-primary)',
=======
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.74rem',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: '6px',
                          background: '#ffffff',
                          color: '#202124',
                          border: '1px solid #dadce0',
>>>>>>> origin/main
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
<<<<<<< HEAD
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
=======
                      borderRadius: '10px',
                      background: '#e8f0fe',
                      borderLeft: '4px solid #1a73e8',
                      marginBottom: '22px',
                    }}
                  >
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', marginBottom: '4px', letterSpacing: '0.5px' }}>
                      Root Cause Explanation
                    </div>
                    <div style={{ fontSize: '0.86rem', color: '#202124', lineHeight: 1.45 }}>
>>>>>>> origin/main
                      {activeArticle.rootCause}
                    </div>
                  </div>

                  {/* SOP Steps */}
                  <div style={{ marginBottom: '22px' }}>
<<<<<<< HEAD
                    <h3 style={{ fontSize: 'var(--fs-lg)', fontWeight: 650, color: 'var(--text-primary)', marginBottom: '12px' }}>
=======
                    <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#202124', marginBottom: '12px' }}>
>>>>>>> origin/main
                      Official Remediation Checklist
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {(activeArticle.steps || []).map(step => (
                        <div
                          key={step.id}
<<<<<<< HEAD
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
=======
                          style={{
                            padding: '14px 16px',
                            borderRadius: '10px',
                            background: '#f8f9fa',
                            border: '1px solid #dadce0',
                          }}
                        >
                          <div style={{ fontSize: '0.86rem', fontWeight: 600, color: '#202124', marginBottom: '4px' }}>
                            Step {step.stepNumber}: {step.title}
                          </div>
                          <div style={{ fontSize: '0.82rem', color: '#3c4043', marginBottom: step.command ? '10px' : '0', lineHeight: 1.4 }}>
>>>>>>> origin/main
                            {step.action}
                          </div>
                          {step.command && (
                            <div
                              style={{
<<<<<<< HEAD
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
=======
                                background: '#1e293b',
                                padding: '10px 14px',
                                borderRadius: '8px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                marginTop: '6px',
                              }}
                            >
                              <code style={{ fontSize: '0.78rem', color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
>>>>>>> origin/main
                                $ {step.command}
                              </code>
                              <button
                                onClick={() => copyCommand(step.command!, step.id)}
<<<<<<< HEAD
                                className="ds-btn ds-btn--ghost ds-btn--icon ds-btn--sm"
                                style={{ color: copiedCmd === step.id ? 'var(--success)' : 'var(--text-muted)', flexShrink: 0 }}
                                title="Copy command"
                                aria-label="Copy command"
                              >
                                {copiedCmd === step.id ? <Check size={14} /> : <Copy size={14} />}
=======
                                style={{
                                  background: 'transparent',
                                  border: 'none',
                                  color: '#94a3b8',
                                  cursor: 'pointer',
                                  padding: '2px',
                                  display: 'flex',
                                  alignItems: 'center',
                                }}
                              >
                                {copiedCmd === step.id ? <Check size={14} color="#34d399" /> : <Copy size={14} />}
>>>>>>> origin/main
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
<<<<<<< HEAD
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
=======
                      borderRadius: '10px',
                      background: '#fce8e6',
                      border: '1px solid #f6aea9',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div style={{ fontSize: '0.82rem', color: '#c5221f' }}>
                      <strong>Escalation Path:</strong> {activeArticle.escalationPath}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#80868b' }}>
>>>>>>> origin/main
                      Target Resolution: ~{activeArticle.estimatedResolutionMinutes}m
                    </div>
                  </div>
                </div>
              ) : (
<<<<<<< HEAD
                <div className="ds-empty" style={{ flex: '1 1 360px', margin: '16px' }}>
                  <div>Select an article to view details</div>
=======
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#5f6368' }}>
                  Select an article to view details
>>>>>>> origin/main
                </div>
              )}
            </div>
          </>
        )}

        {/* Tab 2: Dynamic Ingestion / File Upload (NV-Embed-v2 + pgvector) — Admin Only */}
        {activeTab === 'ingest' && canIngest && (
<<<<<<< HEAD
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
=======
          <div style={{ flex: 1, overflowY: 'auto', padding: '28px 36px', background: '#ffffff' }}>
            <div style={{ maxWidth: '820px', margin: '0 auto' }}>
              <div style={{
                background: '#f8fafd',
                border: '1px solid #c2e0ff',
                borderRadius: '12px',
                padding: '16px 20px',
                marginBottom: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px'
              }}>
>>>>>>> origin/main
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '36px',
                    height: '36px',
<<<<<<< HEAD
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--accent-soft)',
=======
                    borderRadius: '8px',
                    background: '#e8f0fe',
>>>>>>> origin/main
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
<<<<<<< HEAD
                    <Cpu size={16} color="var(--accent)" />
                  </div>
                  <div>
                    <h3 style={{ fontSize: 'var(--fs-md)', fontWeight: 650, color: 'var(--text-primary)', marginBottom: '2px' }}>
                      Dynamic SRE RAG Ingestion Pipeline
                    </h3>
                    <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)' }}>
=======
                    <Cpu size={20} color="#1a73e8" />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '0.92rem', fontWeight: 700, color: '#1a73e8', marginBottom: '2px' }}>
                      Dynamic SRE RAG Ingestion Pipeline
                    </h3>
                    <p style={{ fontSize: '0.78rem', color: '#5f6368' }}>
>>>>>>> origin/main
                      Automatically extracts headings and CLI commands, generates 4096-dim <strong>NVIDIA NV-Embed-v2</strong> vectors, and indexes them into <strong>Supabase pgvector</strong> / local store.
                    </p>
                  </div>
                </div>
<<<<<<< HEAD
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
=======
                <div style={{
                  padding: '4px 10px',
                  borderRadius: '12px',
                  background: '#e6f4ea',
                  color: '#137333',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  whiteSpace: 'nowrap'
                }}>
                  <Database size={12} />
                  pgvector Active
                </div>
              </div>

              {/* Upload Form */}
              <form onSubmit={handleIngestSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#202124', marginBottom: '6px' }}>
                      Runbook Document Title
                    </label>
                    <input
>>>>>>> origin/main
                      type="text"
                      value={uploadTitle}
                      onChange={e => setUploadTitle(e.target.value)}
                      placeholder="e.g. AWS Aurora DB Failover & Replica Lag SOP"
                      required
<<<<<<< HEAD
=======
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: '8px',
                        border: '1px solid #dadce0',
                        fontSize: '0.84rem',
                        outline: 'none',
                        color: '#202124'
                      }}
>>>>>>> origin/main
                    />
                  </div>

                  <div>
<<<<<<< HEAD
                    <label className="ds-label" style={{ display: 'block', marginBottom: '6px' }}>
                      SRE Category
                    </label>
                    <select
                      className="ds-select"
                      value={uploadCategory}
                      onChange={e => setUploadCategory(e.target.value)}
=======
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#202124', marginBottom: '6px' }}>
                      SRE Category
                    </label>
                    <select
                      value={uploadCategory}
                      onChange={e => setUploadCategory(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: '1px solid #dadce0',
                        fontSize: '0.84rem',
                        background: '#ffffff',
                        color: '#202124'
                      }}
>>>>>>> origin/main
                    >
                      {categories.filter(c => c !== 'All').map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div>
<<<<<<< HEAD
                    <label className="ds-label" style={{ display: 'block', marginBottom: '6px' }}>
                      Default Severity
                    </label>
                    <select
                      className="ds-select"
                      value={uploadSeverity}
                      onChange={e => setUploadSeverity(e.target.value as SeverityLevel)}
=======
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#202124', marginBottom: '6px' }}>
                      Default Severity
                    </label>
                    <select
                      value={uploadSeverity}
                      onChange={e => setUploadSeverity(e.target.value as SeverityLevel)}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: '1px solid #dadce0',
                        fontSize: '0.84rem',
                        background: '#ffffff',
                        color: '#202124'
                      }}
>>>>>>> origin/main
                    >
                      <option value="P1 - CRITICAL">P1 - CRITICAL</option>
                      <option value="P2 - HIGH">P2 - HIGH</option>
                      <option value="P3 - MEDIUM">P3 - MEDIUM</option>
                      <option value="P4 - LOW">P4 - LOW</option>
                    </select>
                  </div>
                </div>

                {/* Drag-and-Drop or File Picker Bar */}
<<<<<<< HEAD
                <div
                  className="ds-empty"
                  style={{ padding: '24px 20px', cursor: 'pointer', transition: 'border-color 0.15s ease, background-color 0.15s ease' }}
                  onClick={() => fileInputRef.current?.click()}
=======
                <div style={{
                  border: '2px dashed #dadce0',
                  borderRadius: '12px',
                  padding: '20px',
                  textAlign: 'center',
                  background: '#f8f9fa',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
                onClick={() => fileInputRef.current?.click()}
>>>>>>> origin/main
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".md,.txt,.json,.log"
                    onChange={handleFileUpload}
                    style={{ display: 'none' }}
                  />
<<<<<<< HEAD
                  <UploadCloud size={20} color="var(--accent)" style={{ margin: '0 auto 8px' }} />
                  <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--text-primary)' }}>
                    Click to browse or drop Markdown (.md), Plain Text (.txt), or JSON SOP files
                  </div>
                  <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)', marginTop: '4px' }}>
=======
                  <UploadCloud size={30} color="#1a73e8" style={{ margin: '0 auto 8px' }} />
                  <div style={{ fontSize: '0.86rem', fontWeight: 600, color: '#202124' }}>
                    Click to browse or drop Markdown (.md), Plain Text (.txt), or JSON SOP files
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#5f6368', marginTop: '4px' }}>
>>>>>>> origin/main
                    Sections with `#`, `## Step X`, and CLI commands (`kubectl`, `curl`, `systemctl`) will be automatically preserved.
                  </div>
                </div>

                {/* Markdown / Content Editor */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
<<<<<<< HEAD
                    <label className="ds-label">
                      Runbook Markdown & Step Content
                    </label>
                    <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
=======
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#202124' }}>
                      Runbook Markdown & Step Content
                    </label>
                    <span style={{ fontSize: '0.74rem', color: '#5f6368' }}>
>>>>>>> origin/main
                      {uploadContent.length} characters
                    </span>
                  </div>
                  <textarea
<<<<<<< HEAD
                    className="ds-textarea"
=======
>>>>>>> origin/main
                    value={uploadContent}
                    onChange={e => setUploadContent(e.target.value)}
                    placeholder={`# Incident Runbook Title\n\n### Root Cause\nExplain the underlying failure mode or error signature.\n\n## Step 1: Isolate Node\nCheck failing pods:\n\`\`\`bash\nkubectl get pods -n production\n\`\`\`\n\n## Step 2: Rollback Deployment\n\`\`\`bash\nkubectl rollout undo deployment/api-server\n\`\`\``}
                    rows={10}
                    required
<<<<<<< HEAD
                    style={{ fontFamily: 'var(--font-mono)', lineHeight: 1.5 }}
=======
                    style={{
                      width: '100%',
                      padding: '12px 14px',
                      borderRadius: '8px',
                      border: '1px solid #dadce0',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.82rem',
                      lineHeight: 1.5,
                      color: '#202124',
                      background: '#ffffff',
                      outline: 'none'
                    }}
>>>>>>> origin/main
                  />
                </div>

                {/* Status Message */}
                {uploadStatus && (
<<<<<<< HEAD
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
=======
                  <div style={{
                    padding: '12px 16px',
                    borderRadius: '8px',
                    background: uploadStatus.success ? '#e6f4ea' : '#fce8e6',
                    border: `1px solid ${uploadStatus.success ? '#ceead6' : '#fad2cf'}`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                  }}>
                    {uploadStatus.success ? (
                      <CheckCircle2 size={18} color="#137333" />
                    ) : (
                      <AlertCircle size={18} color="#c5221f" />
                    )}
                    <div style={{ fontSize: '0.82rem', color: uploadStatus.success ? '#137333' : '#c5221f' }}>
                      <strong>{uploadStatus.message}</strong>
                      {uploadStatus.chunkCount && (
                        <div style={{ marginTop: '2px', fontSize: '0.76rem', color: '#3c4043' }}>
>>>>>>> origin/main
                          Document ID: <code>{uploadStatus.documentId}</code> • Indexed Chunks: {uploadStatus.chunkCount} • Target: {uploadStatus.storageEngine}
                        </div>
                      )}
                    </div>
                  </div>
                )}
<<<<<<< HEAD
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
=======

                {/* Submit Button */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setUploadTitle('');
                      setUploadContent('');
                      setUploadStatus(null);
                    }}
                    style={{
                      padding: '10px 18px',
                      borderRadius: '20px',
                      border: '1px solid #dadce0',
                      background: '#ffffff',
                      color: '#5f6368',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Clear Form
                  </button>

                  <button
                    type="submit"
                    disabled={isUploading || !uploadContent.trim()}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '10px 24px',
                      borderRadius: '20px',
                      border: 'none',
                      background: isUploading || !uploadContent.trim() ? '#dadce0' : '#1a73e8',
                      color: '#ffffff',
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      cursor: isUploading || !uploadContent.trim() ? 'not-allowed' : 'pointer',
                      boxShadow: isUploading || !uploadContent.trim() ? 'none' : '0 2px 6px rgba(26,115,232,0.35)',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {isUploading ? (
                      <>
                        <Loader2 size={15} className="animate-spin" />
                        Generating NV-Embed-v2 Vectors...
                      </>
                    ) : (
                      <>
                        <Cpu size={15} />
                        Index Runbook into RAG
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
>>>>>>> origin/main
        )}
      </div>
    </div>
  );
};

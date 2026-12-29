'use client';

import React, { useState } from 'react';
import { 
  Check, 
  Copy, 
  Terminal, 
  Sparkles, 
  Clock, 
  Zap,
  ArrowRight
} from 'lucide-react';

interface RichMessageRendererProps {
  content: string;
  modelUsed?: string;
  timestamp?: string;
  isStreaming?: boolean;
  onSendPrompt?: (prompt: string) => void;
}

interface CapabilityItem {
  emoji?: string;
  title: string;
  desc: string;
}

export const RichMessageRenderer: React.FC<RichMessageRendererProps> = ({
  content,
  modelUsed,
  timestamp,
  isStreaming,
  onSendPrompt
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedCodeIdx, setCopiedCodeIdx] = useState<number | null>(null);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyCode = (code: string, idx: number) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeIdx(idx);
    setTimeout(() => setCopiedCodeIdx(null), 2000);
  };

  // Helper to render inline markdown: **bold**, *italic*, `code`, [link](url)
  const renderInlineMarkdown = (text: string) => {
    if (!text) return null;

    // Split by code blocks first
    const codeParts = text.split(/`([^`]+)`/g);

    return codeParts.map((part, pIdx) => {
      // Odd index is inline code
      if (pIdx % 2 === 1) {
        return (
          <code
            key={pIdx}
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.82rem',
              color: '#38bdf8',
              background: 'rgba(56, 189, 248, 0.12)',
              border: '1px solid rgba(56, 189, 248, 0.28)',
              padding: '1.5px 6px',
              borderRadius: '4px',
              fontWeight: 500,
              display: 'inline-block',
              margin: '0 2px',
              verticalAlign: 'baseline',
              wordBreak: 'break-word',
            }}
          >
            {part}
          </code>
        );
      }

      // Even index: process bold (**text**)
      const boldParts = part.split(/\*\*([^*]+)\*\*/g);
      return (
        <span key={pIdx}>
          {boldParts.map((bPart, bIdx) => {
            if (bIdx % 2 === 1) {
              return (
                <strong
                  key={bIdx}
                  style={{
                    color: 'var(--text-primary)',
                    fontWeight: 700,
                    letterSpacing: '-0.01em',
                  }}
                >
                  {bPart}
                </strong>
              );
            }

            // Process italic (*text* or _text_)
            const italicParts = bPart.split(/\*([^*]+)\*|_([^_]+)_/g);
            return (
              <span key={bIdx}>
                {italicParts.map((iPart, iIdx) => {
                  if (iPart === undefined) return null;
                  if (iIdx % 3 === 1 || iIdx % 3 === 2) {
                    return <em key={iIdx} style={{ fontStyle: 'italic', color: 'var(--text-secondary)' }}>{iPart}</em>;
                  }
                  return iPart;
                })}
              </span>
            );
          })}
        </span>
      );
    });
  };

  // Parse structured blocks from the raw markdown string
  const renderStructuredContent = () => {
    if (!content) return null;

    const lines = content.split('\n');
    const elements: React.ReactNode[] = [];
    let currentCapabilityItems: CapabilityItem[] = [];
    let inCodeBlock = false;
    let codeLanguage = '';
    let currentCodeLines: string[] = [];
    let codeBlockIdx = 0;

    const flushCapabilities = () => {
      if (currentCapabilityItems.length > 0) {
        const items = [...currentCapabilityItems];
        currentCapabilityItems = [];
        elements.push(
          <div
            key={`caps-${elements.length}`}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '10px',
              margin: '14px 0',
            }}
          >
            {items.map((item, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px',
                  padding: '12px 14px',
                  background: 'rgba(255, 255, 255, 0.025)',
                  border: '1px solid var(--border-accent)',
                  borderRadius: '10px',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.12)',
                  transition: 'transform 0.15s ease, border-color 0.15s ease',
                }}
              >
                {item.emoji && (
                  <div
                    style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '8px',
                      background: 'rgba(56, 189, 248, 0.12)',
                      border: '1px solid rgba(56, 189, 248, 0.25)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.1rem',
                      flexShrink: 0,
                    }}
                  >
                    {item.emoji}
                  </div>
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: '0.86rem',
                      fontWeight: 700,
                      color: '#38bdf8',
                      marginBottom: '3px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <span>{item.title}</span>
                  </div>
                  <div
                    style={{
                      fontSize: '0.81rem',
                      color: 'var(--text-secondary)',
                      lineHeight: 1.48,
                    }}
                  >
                    {renderInlineMarkdown(item.desc)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        );
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Handle code fences
      if (line.trim().startsWith('```')) {
        if (!inCodeBlock) {
          flushCapabilities();
          inCodeBlock = true;
          codeLanguage = line.trim().slice(3).trim() || 'bash';
          currentCodeLines = [];
        } else {
          // Closing code block
          inCodeBlock = false;
          const codeText = currentCodeLines.join('\n');
          const thisIdx = codeBlockIdx++;
          elements.push(
            <div
              key={`code-${elements.length}`}
              style={{
                margin: '12px 0',
                borderRadius: '8px',
                overflow: 'hidden',
                border: '1px solid var(--border-accent)',
                background: 'var(--bg-terminal)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 12px',
                  background: 'rgba(255, 255, 255, 0.04)',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                  fontSize: '0.72rem',
                  color: 'var(--text-secondary)',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                <span>{codeLanguage.toUpperCase()}</span>
                <button
                  type="button"
                  onClick={() => handleCopyCode(codeText, thisIdx)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    fontSize: '0.72rem',
                  }}
                >
                  {copiedCodeIdx === thisIdx ? <Check size={12} color="#22c55e" /> : <Copy size={12} />}
                  <span>{copiedCodeIdx === thisIdx ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre
                style={{
                  padding: '12px 14px',
                  margin: 0,
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.82rem',
                  color: '#e2e8f0',
                  lineHeight: 1.5,
                  overflowX: 'auto',
                }}
              >
                {codeText}
              </pre>
            </div>
          );
        }
        continue;
      }

      if (inCodeBlock) {
        currentCodeLines.push(line);
        continue;
      }

      // Check for Capability Item pattern:
      // Examples:
      // - 🔍 **Triage** production errors, stack traces, or alerts
      // - **Analyze** logs, metrics, or distributed traces
      // - 🎫 **Look up** ServiceNow incidents, changes, or problem records
      const capMatch = line.match(/^[-*•]\s*([^\s*]*\s*)?\*\*([^*]+)\*\*(?:\s*[:—–-]\s*|\s+)(.*)$/);
      if (capMatch) {
        const rawPrefix = (capMatch[1] || '').trim();
        const isEmoji = rawPrefix.length > 0 && /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}]/u.test(rawPrefix);
        const title = capMatch[2].trim();
        const desc = capMatch[3].trim();

        currentCapabilityItems.push({
          emoji: isEmoji ? rawPrefix : undefined,
          title,
          desc,
        });
        continue;
      } else {
        flushCapabilities();
      }

      // Standard headings (# Header)
      if (line.startsWith('### ')) {
        elements.push(
          <h4
            key={`h3-${i}`}
            style={{
              fontSize: '0.94rem',
              fontWeight: 700,
              color: 'var(--text-primary)',
              margin: '14px 0 6px 0',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span style={{ width: '4px', height: '14px', borderRadius: '2px', background: 'var(--brand-cyan)' }} />
            {renderInlineMarkdown(line.slice(4))}
          </h4>
        );
        continue;
      }

      if (line.startsWith('## ')) {
        elements.push(
          <h3
            key={`h2-${i}`}
            style={{
              fontSize: '1.02rem',
              fontWeight: 700,
              color: 'var(--text-primary)',
              margin: '16px 0 8px 0',
            }}
          >
            {renderInlineMarkdown(line.slice(3))}
          </h3>
        );
        continue;
      }

      if (line.startsWith('# ')) {
        elements.push(
          <h2
            key={`h1-${i}`}
            style={{
              fontSize: '1.14rem',
              fontWeight: 800,
              color: 'var(--text-primary)',
              margin: '18px 0 10px 0',
              letterSpacing: '-0.02em',
            }}
          >
            {renderInlineMarkdown(line.slice(2))}
          </h2>
        );
        continue;
      }

      // Standard bullet items (- text)
      if (line.startsWith('- ') || line.startsWith('* ') || line.startsWith('• ')) {
        elements.push(
          <div
            key={`bullet-${i}`}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
              fontSize: '0.86rem',
              color: 'var(--text-primary)',
              lineHeight: 1.6,
              margin: '4px 0 4px 6px',
            }}
          >
            <span
              style={{
                width: '5px',
                height: '5px',
                borderRadius: '50%',
                background: 'var(--brand-cyan)',
                marginTop: '9px',
                flexShrink: 0,
              }}
            />
            <div style={{ flex: 1 }}>{renderInlineMarkdown(line.slice(2))}</div>
          </div>
        );
        continue;
      }

      // Empty line -> spacing
      if (!line.trim()) {
        continue;
      }

      // Regular paragraph
      // Check if it's an Agent Nivi introduction line
      const isIntro = line.includes("Agent Nivi") && (line.includes("Hey!") || line.includes("I'm") || line.includes("Hello"));
      if (isIntro) {
        elements.push(
          <div
            key={`intro-${i}`}
            style={{
              fontSize: '0.94rem',
              fontWeight: 600,
              color: 'var(--text-primary)',
              lineHeight: 1.6,
              marginBottom: '12px',
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '6px',
            }}
          >
            {renderInlineMarkdown(line)}
          </div>
        );
        continue;
      }

      // Check if it's the invitation line (e.g. "What's on your mind? ...")
      const isInvitation = line.toLowerCase().includes("what's on your mind") || line.toLowerCase().includes("paste an error") || line.toLowerCase().includes("drop a log");
      if (isInvitation) {
        elements.push(
          <div
            key={`invitation-${i}`}
            style={{
              fontSize: '0.86rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.55,
              marginTop: '12px',
              marginBottom: '6px',
              padding: '8px 12px',
              background: 'rgba(56, 189, 248, 0.05)',
              borderRadius: '8px',
              borderLeft: '3px solid var(--brand-cyan)',
            }}
          >
            {renderInlineMarkdown(line)}
          </div>
        );
        continue;
      }

      // General paragraph
      elements.push(
        <p
          key={`p-${i}`}
          style={{
            fontSize: '0.88rem',
            color: 'var(--text-primary)',
            lineHeight: 1.65,
            margin: '0 0 10px 0',
          }}
        >
          {renderInlineMarkdown(line)}
        </p>
      );
    }

    flushCapabilities();
    return elements;
  };

  // Suggestion chips for quick diagnostic testing
  const suggestions = [
    { label: '504 Gateway Timeout', prompt: 'HTTP 504 Gateway Timeout on /api/v1/checkout - Http5xxRateHigh threshold 2% breached' },
    { label: 'K8s OOMKilled (Exit 137)', prompt: 'Exit Code 137: ContainerOOMKilled in production pod cartservice-7dfb-9x2kp (cgroup memory limit 2Gi exceeded)' },
    { label: 'Postgres Connection Pool', prompt: 'FATAL: remaining connection slots are reserved for non-replication superuser connections. PostgresConnectionsHigh alert on primary db-01' },
    { label: 'Redis Eviction Storm', prompt: 'RedisMemoryHigh: OOM command not allowed when used memory > maxmemory (98% RAM utilization on redis-cluster-0)' },
  ];

  const showSuggestions = onSendPrompt && (
    content.toLowerCase().includes("what's on your mind") ||
    content.toLowerCase().includes("ready to help") ||
    content.toLowerCase().includes("hey! i'm") ||
    content.toLowerCase().includes("paste an error")
  );

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        marginBottom: '20px',
        animation: 'fadeInSlideUp 0.3s ease',
        width: '100%',
      }}
    >
      {/* Header Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          maxWidth: '760px',
          marginBottom: '8px',
          padding: '0 4px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              width: '22px',
              height: '22px',
              borderRadius: '6px',
              background: 'linear-gradient(135deg, #76b900 0%, #22c55e 55%, #10b981 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 6px rgba(34, 197, 94, 0.35)',
            }}
          >
            <Terminal size={12} color="#ffffff" />
          </div>
          <span style={{ fontWeight: 700, fontSize: '0.84rem', color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
            Agent Nivi
          </span>
          <span
            style={{
              fontSize: '0.66rem',
              fontWeight: 700,
              padding: '1.5px 6px',
              borderRadius: '4px',
              background: 'rgba(34, 197, 94, 0.12)',
              color: '#22c55e',
              border: '1px solid rgba(34, 197, 94, 0.3)',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}
          >
            SRE Commander
          </span>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '0.72rem',
              color: 'var(--text-secondary)',
              background: 'var(--bg-card)',
              padding: '2px 8px',
              borderRadius: '12px',
              border: '1px solid var(--border-accent)',
            }}
          >
            <span
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: '#22c55e',
                boxShadow: '0 0 6px #22c55e',
                display: 'inline-block',
              }}
            />
            <span>{modelUsed || 'NVIDIA Nemotron-3 Ultra 550B (Session Copilot)'}</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {timestamp && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              <Clock size={11} />
              <span>{timestamp}</span>
            </div>
          )}
          <button
            type="button"
            onClick={handleCopy}
            title="Copy entire response"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              background: 'transparent',
              border: '1px solid var(--border-accent)',
              borderRadius: '5px',
              padding: '2px 7px',
              fontSize: '0.7rem',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            {copied ? <Check size={11} color="#22c55e" /> : <Copy size={11} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {/* Main Glassmorphic Response Card */}
      <div
        style={{
          maxWidth: '760px',
          width: '100%',
          background: 'linear-gradient(180deg, var(--bg-card) 0%, var(--bg-secondary) 100%)',
          border: '1px solid var(--border-accent)',
          borderRadius: '14px',
          padding: '20px 22px',
          boxShadow: 'var(--shadow-md), 0 0 0 1px rgba(255, 255, 255, 0.03)',
          position: 'relative',
        }}
      >
        {renderStructuredContent()}

        {/* Quick Diagnostic Preset Chips */}
        {showSuggestions && (
          <div
            style={{
              marginTop: '16px',
              paddingTop: '14px',
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <div
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginBottom: '8px',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <Zap size={11} color="var(--brand-cyan)" />
              <span>Try Instant Diagnostic Presets:</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {suggestions.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSendPrompt(item.prompt)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    fontSize: '0.76rem',
                    fontWeight: 500,
                    color: 'var(--text-primary)',
                    background: 'rgba(56, 189, 248, 0.08)',
                    border: '1px solid rgba(56, 189, 248, 0.25)',
                    padding: '5px 11px',
                    borderRadius: '7px',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(56, 189, 248, 0.18)';
                    e.currentTarget.style.borderColor = 'rgba(56, 189, 248, 0.5)';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(56, 189, 248, 0.08)';
                    e.currentTarget.style.borderColor = 'rgba(56, 189, 248, 0.25)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <span>{item.label}</span>
                  <ArrowRight size={10} color="var(--brand-cyan)" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

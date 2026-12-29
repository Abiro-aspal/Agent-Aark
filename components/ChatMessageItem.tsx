'use client';

import React, { useState } from 'react';
import { 
  Check, 
  Copy, 
  Terminal, 
  AlertTriangle, 
  FileText, 
  ExternalLink, 
  ShieldAlert, 
  CheckCircle, 
  Bell, 
  Clock, 
  Tag, 
  HelpCircle,
  Share2,
  Sparkles,
  Brain,
  Cpu,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Send,
  Loader2,
  BookOpen,
  Zap,
  Bot,
  Target,
  ShieldCheck
} from 'lucide-react';
import { ChatMessage, RemediationStep, SeverityLevel, RagasMetrics } from '../types';
<<<<<<< HEAD
import { MarkdownRenderer } from './MarkdownRenderer';
=======
import { RichMessageRenderer } from './RichMessageRenderer';
>>>>>>> origin/main

interface ChatMessageItemProps {
  message: ChatMessage;
  index?: number;
  onToggleStep: (messageId: string, stepId: string) => void;
  onOpenTicketModal: (draft: any) => void;
  onOpenKBModal: (articleId: string) => void;
  onEscalate: (messageId: string) => void;
<<<<<<< HEAD
  onOpenRemediation?: (incident: any) => void;
}

// Helper to highlight technical keywords, metrics, error codes, and backticked terms in clean enterprise chips
=======
  onSendPrompt?: (prompt: string) => void;
}

// Helper to highlight technical keywords, metrics, error codes, and backticked terms in amber/orange chips
>>>>>>> origin/main
const renderHighlightedText = (rawText: string) => {
  if (!rawText) return null;

  let text = rawText;
<<<<<<< HEAD
=======
  // If text does not already contain backticks, auto-detect common SRE terms & commands
>>>>>>> origin/main
  if (!text.includes('`')) {
    const patterns = [
      /\b(SELECT\s+[\s\S]+?FROM\s+[\s\S]+?;)/gi,
      /\b([a-z0-9_]+_timeout)\b/gi,
      /\b(HikariPool-[0-9]+)\b/gi,
      /\b(Connection is not available(?:, request timed out after \d+ms)?)\b/gi,
      /\b(remaining connection slots are reserved)\b/gi,
      /\b(idle in transaction)\b/gi,
      /\b(HTTP\s+(?:404|500|502|503|504))\b/gi,
      /\b(CrashLoopBackOff|OOMKilled|ENOSPC|ORA-\d+|Exit Code \d+)\b/gi,
      /\b(kubectl\s+[^\n,]+)/gi,
      /\b(dmesg\s+[^\n,]+)/gi,
      /\b(journalctl\s+[^\n,]+)/gi,
      /\b(uptime\s+&&\s+free\s+-m[^\n,]*)/gi,
    ];

    patterns.forEach(regex => {
      text = text.replace(regex, (match) => `\`${match}\``);
    });
  }

  // Split by backticks
  const parts = text.split(/`([^`]+)`/g);
  return (
    <>
      {parts.map((part, idx) => {
<<<<<<< HEAD
        // Odd index is inside backticks -> render as clean neutral code chip
=======
        // Odd index is inside backticks -> render as amber code chip
>>>>>>> origin/main
        if (idx % 2 === 1) {
          return (
            <code
              key={idx}
              style={{
<<<<<<< HEAD
                background: 'var(--bg-tertiary)',
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.82rem',
                padding: '1px 6px',
                borderRadius: '4px',
                border: '1px solid var(--border-subtle)',
=======
                background: 'rgba(245, 158, 11, 0.18)',
                color: '#fbbf24',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.82rem',
                padding: '1.5px 6px',
                borderRadius: '4px',
                border: '1px solid rgba(245, 158, 11, 0.3)',
>>>>>>> origin/main
                fontWeight: 600,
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

<<<<<<< HEAD
        // Even index: regular text with **bold** support in high contrast
=======
        // Even index: regular text with **bold** support
>>>>>>> origin/main
        const boldParts = part.split(/\*\*([^*]+)\*\*/g);
        return (
          <span key={idx}>
            {boldParts.map((bPart, bIdx) => {
              if (bIdx % 2 === 1) {
<<<<<<< HEAD
                return <strong key={bIdx} style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{bPart}</strong>;
=======
                return <strong key={bIdx} style={{ color: '#ffffff', fontWeight: 600 }}>{bPart}</strong>;
>>>>>>> origin/main
              }
              return bPart;
            })}
          </span>
        );
      })}
    </>
  );
};

// Resilient parser for streaming SSE JSON chunks
function parsePartialTriage(raw: string) {
  if (!raw) return null;
  try {
    const direct = JSON.parse(raw);
    if (direct && typeof direct === 'object') return direct;
  } catch {}

  const result: any = {};
  const sevMatch = raw.match(/"severity"\s*:\s*"([^"]+)"/);
  if (sevMatch) result.severity = sevMatch[1];

  const titleMatch = raw.match(/"title"\s*:\s*"([^"]+)"/);
  if (titleMatch) result.title = titleMatch[1];

  const rcMatch = raw.match(/"rootCause"\s*:\s*"((?:\\.|[^"\\])*)/);
  if (rcMatch) {
    result.rootCause = rcMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"');
  }

  const kbMatch = raw.match(/"isOutOfKnowledgeBase"\s*:\s*(true|false)/);
  if (kbMatch) result.isOutOfKnowledgeBase = kbMatch[1] === 'true';

  const annMatch = raw.match(/"annotation"\s*:\s*"((?:\\.|[^"\\])*)/);
  if (annMatch) {
    result.productionCaution = annMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"');
  }

  const steps: any[] = [];
  const stepRegex = /\{[^{}]*?(?:"resolution"|"title"|"action")\s*:\s*"((?:\\.|[^"\\])*)"[^{}]*?\}/g;
  let sMatch;
  let idx = 1;
  while ((sMatch = stepRegex.exec(raw)) !== null) {
    try {
      const stepObj = JSON.parse(sMatch[0].endsWith('}') ? sMatch[0] : sMatch[0] + '}');
      steps.push({
        stepNumber: stepObj.stepNumber || idx++,
        title: stepObj.resolution || stepObj.title || stepObj.action || `Resolution ${idx}`,
        action: stepObj.action || stepObj.resolution || stepObj.title || '',
      });
    } catch {
      const resTextMatch = sMatch[0].match(/(?:"resolution"|"title"|"action")\s*:\s*"((?:\\.|[^"\\])*)"/);
      if (resTextMatch) {
        const clean = resTextMatch[1].replace(/\\"/g, '"').replace(/\\n/g, ' ').trim();
        steps.push({
          stepNumber: idx++,
          title: clean,
          action: clean,
        });
      }
    }
  }
  if (steps.length > 0) {
    result.steps = steps;
  }

  return result;
<<<<<<< HEAD
}

// English prose verbs that indicate an instructional step description, NOT an executable command
const PROSE_VERB_PREFIXES = [
  'identify', 'verify', 'check', 'test', 'validate', 'enable', 'disable',
  'force', 'review', 'consider', 'implement', 'inspect', 'roll', 'rollback',
  'ensure', 'monitor', 'analyze', 'determine', 'configure', 'investigate',
  'update', 'contact', 'escalate', 'deploy', 'apply', 'please', 'note',
  'confirm', 'assess', 'increase', 'decrease', 'adjust', 'troubleshoot',
  'isolate', 'examine', 'audit', 'mitigate', 'resolve', 'fix'
];

function isCliCommandString(str: string): boolean {
  if (!str) return false;
  const trimmed = str.trim().replace(/^[`"']|[`"']$/g, '').trim();
  if (!trimmed) return false;

  const words = trimmed.split(/\s+/);
  const firstWord = words[0].toLowerCase();

  // If it starts with a common descriptive action verb, it's a prose instruction, NOT a CLI script
  if (PROSE_VERB_PREFIXES.includes(firstWord)) {
    return false;
  }

  // Common CLI command binaries
  const cliTokens = [
    'kubectl', 'systemctl', 'journalctl', 'docker', 'docker-compose',
    'aws', 'curl', 'pkill', 'kill', 'killall', 'grep', 'cat', 'ps', 'top', 'htop',
    'df', 'free', 'netstat', 'lsof', 'chmod', 'chown', 'sudo', 'npm', 'yarn', 'pnpm',
    'git', 'pg_dump', 'psql', 'mysql', 'redis-cli', 'iptables', 'ufw', 'openssl',
    'ssh', 'scp', 'ping', 'traceroute', 'dig', 'nslookup', 'sed', 'awk', 'find',
    'helm', 'terraform', 'ansible', 'dmesg', 'uptime', 'echo', 'export', 'nc',
    'tcpdump', 'strace', 'sar', 'vmstat', 'iostat', 'ethtool', 'ip', 'ifconfig'
  ];

  if (cliTokens.includes(firstWord)) {
    return true;
  }

  // SQL queries (SELECT, UPDATE, ALTER, etc.)
  if (/^(select|update|delete|insert|alter|drop|truncate|grant|revoke)\s+/i.test(trimmed)) {
    return true;
  }

  // Shell scripts & binary paths: /bin/..., /usr/bin/..., ./..., sh ..., bash ..., python ...
  if (/^(\/bin\/|\/usr\/bin\/|\.\/|sh\s+|bash\s+|python\s+|node\s+)/i.test(trimmed)) {
    return true;
  }

  return false;
}

// Helper to extract executable CLI or script command from a remediation step
function getExecutableCommand(step: RemediationStep): string | null {
  // 1. If explicit command property is provided, verify it is actually an executable command
  if (step.command && typeof step.command === 'string' && step.command.trim().length > 0) {
    const trimmedCmd = step.command.trim();
    if (isCliCommandString(trimmedCmd)) {
      return trimmedCmd;
    }
    // Check if backticks inside step.command contain a CLI command
    const backtickInCmd = trimmedCmd.match(/`([^`]+)`/);
    if (backtickInCmd && isCliCommandString(backtickInCmd[1])) {
      return backtickInCmd[1].trim();
    }
  }

  const text = (step.title || step.action || '').trim();
  if (!text) return null;

  // 2. Check for explicit backticked CLI command inside title/action (e.g. "Run `systemctl restart nginx` to recover")
  const backtickMatches = text.match(/`([^`]+)`/g);
  if (backtickMatches) {
    for (const match of backtickMatches) {
      const candidate = match.replace(/`/g, '').trim();
      if (isCliCommandString(candidate)) {
        return candidate;
      }
    }
  }

  // 3. Check if the line itself is a direct CLI command
  if (isCliCommandString(text)) {
    return text;
  }

  return null;
=======
>>>>>>> origin/main
}

export const ChatMessageItem: React.FC<ChatMessageItemProps> = ({
  message,
  index = 1,
  onToggleStep,
  onOpenTicketModal,
  onOpenKBModal,
  onEscalate,
<<<<<<< HEAD
  onOpenRemediation,
=======
  onSendPrompt
>>>>>>> origin/main
}) => {
  const [copiedCommandId, setCopiedCommandId] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [isReasoningOpen, setIsReasoningOpen] = useState(false);
  const [copilotQuestion, setCopilotQuestion] = useState('');
  const [copilotHistory, setCopilotHistory] = useState<{ role: 'user' | 'assistant'; content: string; reasoning?: string }[]>([]);
  const [isCopilotLoading, setIsCopilotLoading] = useState(false);
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [isRagasOpen, setIsRagasOpen] = useState(false);

  const handleAskCopilot = async (overrideQuestion?: string) => {
    const q = (overrideQuestion || copilotQuestion).trim();
    if (!q || isCopilotLoading || !message.triageResult) return;

    setCopilotHistory(prev => [...prev, { role: 'user', content: q }]);
    setCopilotQuestion('');
    setIsCopilotLoading(true);
    setIsCopilotOpen(true);

    try {
      const res = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          incidentContext: {
            title: message.triageResult.matchedArticle.title,
            severity: message.triageResult.severity,
            category: message.triageResult.matchedArticle.category,
            rootCause: message.triageResult.matchedArticle.rootCause,
            steps: message.triageResult.matchedArticle.steps
          },
          chatHistory: copilotHistory
        })
      });

      const data = await res.json();
      if (data.answer) {
        setCopilotHistory(prev => [...prev, { role: 'assistant', content: data.answer, reasoning: data.reasoning }]);
      } else {
        setCopilotHistory(prev => [...prev, { role: 'assistant', content: 'Unable to get response from NVIDIA Nemotron-3 Ultra.' }]);
      }
    } catch (err: any) {
      setCopilotHistory(prev => [...prev, { role: 'assistant', content: `Error contacting SRE Copilot: ${err.message}` }]);
    } finally {
      setIsCopilotLoading(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCommandId(id);
    setTimeout(() => setCopiedCommandId(null), 2000);
  };

  const copyFullSummary = () => {
    if (!message.triageResult) return;
    const { matchedArticle, severity, severityReason } = message.triageResult;
<<<<<<< HEAD
    const summary = `[IT Triage Report - Agent AARK]
=======
    const summary = `[IT Triage Report - Agent Nivi]
>>>>>>> origin/main
Triage ID: TRIAGE-${index}
Severity: ${severity}
Classification Rationale: ${severityReason}
Root Cause: ${matchedArticle.rootCause}

Resolutions:
${matchedArticle.steps.map(s => `• [ ] ${s.title}`).join('\n')}

Related: ${matchedArticle.id}, ${message.triageResult.ticketDraft?.ticketId || 'INC-2025'}
`;
    navigator.clipboard.writeText(summary);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  // Helper to render severity badge matching Image 2
<<<<<<< HEAD
  // Helper to render severity badge with clean enterprise palette
=======
>>>>>>> origin/main
  const renderSeverityBadge = (severityStr?: string, isAnalyzing?: boolean) => {
    const sev = (severityStr || '').toUpperCase();
    const isCrit = sev.includes('CRITICAL') || sev.includes('P1');
    const isHigh = sev.includes('HIGH') || sev.includes('P2');
    const isMed = sev.includes('MEDIUM') || sev.includes('P3');

<<<<<<< HEAD
    let dotColor = 'var(--p4-color)';
    let badgeClass = 'badge-p4';
    let labelText = 'LOW (P4)';

    if (isAnalyzing) {
      dotColor = 'var(--text-muted)';
      badgeClass = 'ds-badge';
      labelText = 'ANALYZING...';
    } else if (isCrit) {
      dotColor = 'var(--p1-color)';
      badgeClass = 'badge-p1';
      labelText = 'CRITICAL (P1)';
    } else if (isHigh) {
      dotColor = 'var(--p2-color)';
      badgeClass = 'badge-p2';
      labelText = 'HIGH (P2)';
    } else if (isMed) {
      dotColor = 'var(--p3-color)';
      badgeClass = 'badge-p3';
      labelText = 'MEDIUM (P3)';
    }

    return (
      <span className={badgeClass} style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        height: '22px',
        padding: '0 9px',
        borderRadius: 'var(--radius-xs)',
        fontSize: 'var(--fs-sm)',
        fontWeight: 600,
        fontFamily: 'var(--font-mono)',
        whiteSpace: 'nowrap',
      }}>
        <span style={{
          width: '6px',
          height: '6px',
          borderRadius: '50%',
          background: dotColor,
          display: 'inline-block'
        }} />
        <span>{labelText}</span>
      </span>
=======
    let dotColor = '#38bdf8';
    let textColor = '#7dd3fc';
    let bgColor = 'rgba(56, 189, 248, 0.08)';
    let borderColor = 'rgba(56, 189, 248, 0.35)';
    let labelText = 'SEVERITY — LOW';

    if (isAnalyzing) {
      dotColor = '#38bdf8';
      textColor = '#7dd3fc';
      bgColor = 'rgba(56, 189, 248, 0.08)';
      borderColor = 'rgba(56, 189, 248, 0.35)';
      labelText = 'SEVERITY — ANALYZING...';
    } else if (isCrit) {
      dotColor = '#ef4444';
      textColor = '#f87171';
      bgColor = 'rgba(239, 68, 68, 0.08)';
      borderColor = 'rgba(239, 68, 68, 0.35)';
      labelText = 'SEVERITY — CRITICAL';
    } else if (isHigh) {
      dotColor = '#f97316';
      textColor = '#fb923c';
      bgColor = 'rgba(249, 115, 22, 0.08)';
      borderColor = 'rgba(249, 115, 22, 0.35)';
      labelText = 'SEVERITY — HIGH';
    } else if (isMed) {
      dotColor = '#eab308';
      textColor = '#fde047';
      bgColor = 'rgba(234, 179, 8, 0.08)';
      borderColor = 'rgba(234, 179, 8, 0.35)';
      labelText = 'SEVERITY — MEDIUM';
    }

    return (
      <div style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        padding: '5px 12px',
        borderRadius: '6px',
        background: bgColor,
        border: `1px solid ${borderColor}`,
        fontFamily: 'var(--font-mono)',
        fontSize: '0.78rem',
        fontWeight: 700,
        letterSpacing: '0.06em',
        color: textColor,
        marginTop: '12px',
        marginBottom: '16px'
      }}>
        <span style={{
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          background: dotColor,
          boxShadow: `0 0 8px ${dotColor}`,
          display: 'inline-block'
        }} />
        <span>• {labelText}</span>
      </div>
>>>>>>> origin/main
    );
  };

  // Helper to render RAGAS Metric Badge
  const renderRagasBadge = (metrics?: RagasMetrics) => {
    if (!metrics) return null;
    const score = metrics.ragasScore;
<<<<<<< HEAD

    return (
      <button
        className="ds-btn ds-btn--sm"
        onClick={() => setIsRagasOpen(prev => !prev)}
        style={{
          fontFamily: 'var(--font-mono)',
          fontWeight: 600,
          color: 'var(--text-secondary)',
        }}
        title="View RAGAS Evaluation metrics"
      >
        <Target size={14} color="var(--success)" />
        <span>RAGAS {score.toFixed(0)}%</span>
        <span style={{ color: 'var(--text-muted)', fontSize: 'var(--fs-xs)', fontWeight: 500 }}>
          (F:{metrics.faithfulness.toFixed(0)}% • P:{metrics.contextPrecision.toFixed(0)}%)
        </span>
        {isRagasOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
=======
    const scoreColor = score >= 90 ? '#10b981' : score >= 75 ? '#38bdf8' : score >= 60 ? '#f59e0b' : '#ef4444';
    const bg = score >= 90 ? 'rgba(16, 185, 129, 0.08)' : score >= 75 ? 'rgba(56, 189, 248, 0.08)' : 'rgba(245, 158, 11, 0.08)';
    const border = score >= 90 ? 'rgba(16, 185, 129, 0.35)' : score >= 75 ? 'rgba(56, 189, 248, 0.35)' : 'rgba(245, 158, 11, 0.35)';

    return (
      <button
        onClick={() => setIsRagasOpen(prev => !prev)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '5px 12px',
          borderRadius: '6px',
          background: bg,
          border: `1px solid ${border}`,
          fontFamily: 'var(--font-mono)',
          fontSize: '0.78rem',
          fontWeight: 700,
          letterSpacing: '0.04em',
          color: scoreColor,
          marginTop: '12px',
          marginBottom: '16px',
          marginLeft: '8px',
          cursor: 'pointer',
          transition: 'all 0.15s ease',
        }}
        title="Click to view RAGAS Evaluation metrics (Faithfulness, Precision, Recall, Safety)"
      >
        <Target size={13} color={scoreColor} />
        <span>🎯 RAGAS: {score.toFixed(0)}%</span>
        <span style={{ color: 'var(--text-secondary)', fontSize: '0.72rem', fontWeight: 500 }}>
          • F:{metrics.faithfulness.toFixed(0)}% • P:{metrics.contextPrecision.toFixed(0)}%
        </span>
        {isRagasOpen ? <ChevronUp size={12} color={scoreColor} /> : <ChevronDown size={12} color={scoreColor} />}
>>>>>>> origin/main
      </button>
    );
  };

<<<<<<< HEAD
  // Helper to render clean enterprise advisory callout
  const renderCautionBanner = (cautionText?: string) => (
    <div className="ds-banner ds-banner--warning" style={{
      marginTop: '12px',
      marginBottom: '16px',
      borderLeft: '3px solid var(--warning)',
    }}>
      <AlertTriangle size={16} color="var(--warning)" style={{ flexShrink: 0, marginTop: '2px' }} />
      <div style={{ fontSize: 'var(--fs-base)', lineHeight: 1.5, color: 'var(--text-primary)' }}>
        <strong style={{ color: 'var(--warning)', marginRight: '6px', fontWeight: 600 }}>
          Advisory:
        </strong>
        {cautionText || 'This error is not documented in the internal corporate Knowledge Base. Remediation steps are generated from standard SRE runbooks.'}
=======
  // Helper to render Knowledge Base Advisory & Production Caution Banner (Image 1 style)
  const renderCautionBanner = (cautionText?: string) => (
    <div style={{
      marginTop: '6px',
      marginBottom: '16px',
      padding: '12px 16px',
      borderRadius: '8px',
      background: 'rgba(234, 134, 0, 0.1)',
      border: '1px solid rgba(234, 134, 0, 0.4)',
      borderLeft: '4px solid #e37400',
      display: 'flex',
      alignItems: 'flex-start',
      gap: '12px',
    }}>
      <AlertTriangle size={18} color="#e37400" style={{ flexShrink: 0, marginTop: '2px' }} />
      <div style={{ fontSize: '0.84rem', lineHeight: 1.5, color: 'var(--text-primary)' }}>
        <strong style={{ color: '#e37400', display: 'block', marginBottom: '2px' }}>
          Knowledge Base Advisory & Production Caution:
        </strong>
        {cautionText || '⚠️ This incident/error is not documented in the internal corporate Knowledge Base. The remediation steps provided below are generic industry-standard troubleshooting recommendations. Please be cautious before applying these steps to production.'}
>>>>>>> origin/main
      </div>
    </div>
  );

  // ---------------------------------------------------------------------------
  // 1. User Message
  // ---------------------------------------------------------------------------
  if (message.sender === 'user') {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        marginBottom: '20px',
        animation: 'fadeInSlideUp 0.3s ease',
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          marginBottom: '6px',
          fontSize: 'var(--fs-sm)',
          color: 'var(--text-secondary)',
        }}>
          <span style={{ fontWeight: 600, color: 'var(--text-highlight)' }}>IT Operator</span>
          <span>•</span>
          <span>{message.timestamp}</span>
        </div>

        <div style={{
<<<<<<< HEAD
          maxWidth: 'min(85%, 640px)',
          background: 'var(--accent-soft)',
          border: '1px solid var(--accent-border)',
          borderRadius: '12px 12px 4px 12px',
          overflow: 'hidden',
        }}>
          {message.content && (
            <div style={{
              padding: '10px 14px',
              fontSize: 'var(--fs-md)',
=======
          maxWidth: '85%',
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-accent)',
          borderRadius: '16px 16px 4px 16px',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-sm)',
        }}>
          {message.content && (
            <div style={{
              padding: '12px 16px',
              fontSize: '0.9rem',
>>>>>>> origin/main
              color: 'var(--text-primary)',
              lineHeight: 1.5,
            }}>
              {message.content}
            </div>
          )}

          {message.rawSnippet && message.rawSnippet.trim() !== message.content.trim() && (
            <div style={{
              background: 'var(--bg-card)',
<<<<<<< HEAD
              borderTop: message.content ? '1px solid var(--accent-border)' : 'none',
              padding: '10px 12px',
=======
              borderTop: message.content ? '1px solid var(--border-accent)' : 'none',
              padding: '12px 14px',
>>>>>>> origin/main
              position: 'relative',
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '8px',
                borderBottom: '1px solid var(--border-subtle)',
                paddingBottom: '6px',
              }}>
                <span style={{
                  fontSize: 'var(--fs-xs)',
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px'
                }}>
<<<<<<< HEAD
                  <Terminal size={14} color="var(--text-highlight)" />
=======
                  <Terminal size={12} color="var(--text-highlight)" />
>>>>>>> origin/main
                  RAW_ERROR_PAYLOAD
                </span>
                <button
                  className="ds-btn ds-btn--sm"
                  onClick={() => copyToClipboard(message.rawSnippet || '', 'user-raw')}
<<<<<<< HEAD
                  style={{ height: '24px', padding: '0 8px', fontSize: 'var(--fs-xs)' }}
=======
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '0.7rem',
                    color: 'var(--text-secondary)',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-accent)',
                    padding: '3px 8px',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
>>>>>>> origin/main
                  title="Copy raw error payload"
                >
                  {copiedCommandId === 'user-raw' ? <Check size={12} color="var(--success)" /> : <Copy size={12} />}
                  <span>{copiedCommandId === 'user-raw' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <pre style={{
                fontFamily: 'var(--font-mono)',
<<<<<<< HEAD
                fontSize: 'var(--fs-sm)',
=======
                fontSize: '0.78rem',
>>>>>>> origin/main
                color: 'var(--text-primary)',
                lineHeight: 1.5,
                overflowX: 'auto',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                maxHeight: '220px',
                margin: 0,
              }}>
                {message.rawSnippet}
              </pre>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 2. Bot Message: Live Streaming (Image 2 Streaming Layout)
  // ---------------------------------------------------------------------------
  if (!message.triageResult && message.isStreaming) {
<<<<<<< HEAD
=======
    const partial = parsePartialTriage(message.streamingContent || '') || {};
    const hasSources = message.retrievedSources && message.retrievedSources.length > 0;
    const relatedStr = hasSources 
      ? message.retrievedSources!.map(s => s.documentId).join(', ')
      : 'RB-003, INC-2025-002';

>>>>>>> origin/main
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        marginBottom: '24px',
        animation: 'fadeInSlideUp 0.25s ease',
        width: '100%',
      }}>
        {/* Timestamp Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          marginBottom: '8px',
<<<<<<< HEAD
          fontSize: 'var(--fs-sm)',
=======
          fontSize: '0.75rem',
>>>>>>> origin/main
          color: 'var(--text-secondary)',
        }}>
          <div style={{
            width: '20px',
            height: '20px',
<<<<<<< HEAD
            borderRadius: '6px',
            background: 'var(--accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <Terminal size={12} color="var(--text-on-accent)" strokeWidth={2.5} />
          </div>
          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Agent AARK</span>
=======
            borderRadius: '5px',
            background: 'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 1px 4px rgba(2, 132, 199, 0.4)'
          }}>
            <Terminal size={11} color="#ffffff" strokeWidth={2.5} />
          </div>
          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Agent Nivi</span>
          <span>•</span>
          <span style={{ color: 'var(--brand-cyan)', fontFamily: 'var(--font-mono)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Loader2 size={11} className="animate-spin" />
            {message.streamingStatus || 'Streaming live SRE triage...'}
          </span>
>>>>>>> origin/main
          <span>•</span>
          <span>{message.timestamp}</span>
        </div>

<<<<<<< HEAD
        {/* Clean "Analysing the issue" Loading Indicator */}
        <div className="ds-card" style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '12px',
          padding: '12px 16px',
        }}>
          <Loader2 size={16} className="animate-spin" color="var(--accent)" />
          <span style={{
            fontSize: 'var(--fs-md)',
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-sans)',
            fontWeight: 500,
            letterSpacing: '0.01em',
          }}>
            {message.streamingStatus && !message.streamingStatus.includes('Streaming live') && !message.streamingStatus.includes('Initializing RAG')
              ? message.streamingStatus
              : 'Analysing the issue...'}
          </span>
=======
        {/* Image 2 Card Container during Streaming */}
        <div style={{
          width: '100%',
          maxWidth: '920px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-accent)',
          borderRadius: '12px',
          padding: '24px',
          boxShadow: 'var(--shadow-md)',
          position: 'relative',
        }}>
          {/* Header Row: Bot Circle Icon + TRIAGE-X */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                background: '#0284c7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 10px rgba(2, 132, 199, 0.4)',
                flexShrink: 0
              }}>
                <Terminal size={13} color="#ffffff" strokeWidth={2.5} />
              </div>
              <span style={{
                color: '#38bdf8',
                fontFamily: 'var(--font-mono)',
                fontWeight: 700,
                fontSize: '0.85rem',
                letterSpacing: '0.06em'
              }}>
                TRIAGE-{index}
              </span>
            </div>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.72rem',
              color: 'var(--text-secondary)',
              fontFamily: 'var(--font-mono)'
            }}>
              <Loader2 size={12} className="animate-spin" color="var(--brand-cyan)" />
              <span>NVIDIA 550B Neural Streaming</span>
            </div>
          </div>

          {/* Severity Badge */}
          {renderSeverityBadge(partial.severity, !partial.severity)}

          {/* Caution Advisory Banner (if unindexed / out of KB) */}
          {(partial.isOutOfKnowledgeBase || partial.productionCaution) && (
            renderCautionBanner(partial.productionCaution)
          )}

          {/* ROOT CAUSE HYPOTHESIS */}
          <div style={{ marginBottom: '18px' }}>
            <div style={{
              fontSize: '0.88rem',
              fontWeight: 700,
              color: '#ffffff',
              letterSpacing: '0.04em',
              marginBottom: '6px'
            }}>
              ROOT CAUSE HYPOTHESIS:
            </div>
            <div style={{
              fontSize: '0.88rem',
              lineHeight: 1.6,
              color: '#cbd5e1',
            }}>
              {partial.rootCause ? (
                <>
                  {renderHighlightedText(partial.rootCause)}
                  <span style={{
                    display: 'inline-block',
                    width: '7px',
                    height: '13px',
                    background: 'var(--brand-cyan)',
                    marginLeft: '4px',
                    verticalAlign: 'middle',
                    animation: 'pulseLive 1s infinite'
                  }} />
                </>
              ) : (
                <span style={{ color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                  Correlating system telemetry, stack traces, and error signatures with NVIDIA Nemotron-3 Ultra 550B...
                  <span style={{
                    display: 'inline-block',
                    width: '6px',
                    height: '12px',
                    background: 'var(--brand-cyan)',
                    marginLeft: '4px',
                    verticalAlign: 'middle'
                  }} />
                </span>
              )}
            </div>
          </div>

          {/* RESOLUTIONS */}
          <div style={{ marginBottom: '20px' }}>
            <div style={{
              fontSize: '0.88rem',
              fontWeight: 700,
              color: '#ffffff',
              letterSpacing: '0.04em',
              marginTop: '18px',
              marginBottom: '10px'
            }}>
              RESOLUTIONS:
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {partial.steps && partial.steps.length > 0 ? (
                partial.steps.map((step: any, sIdx: number) => (
                  <div key={sIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                    <span style={{ color: '#94a3b8', fontSize: '1rem', lineHeight: '1.4' }}>•</span>
                    <span style={{
                      marginTop: '3px',
                      width: '15px',
                      height: '15px',
                      borderRadius: '3px',
                      border: '1.5px solid #64748b',
                      background: 'transparent',
                      display: 'inline-block',
                      flexShrink: 0
                    }} />
                    <div style={{ fontSize: '0.86rem', lineHeight: 1.6, color: '#cbd5e1' }}>
                      {renderHighlightedText(step.title || step.action)}
                    </div>
                  </div>
                ))
              ) : null}

              {/* Streaming resolution indicator */}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', color: 'var(--text-secondary)' }}>
                <span style={{ color: '#94a3b8', fontSize: '1rem', lineHeight: '1.4' }}>•</span>
                <span style={{
                  marginTop: '3px',
                  width: '15px',
                  height: '15px',
                  borderRadius: '3px',
                  border: '1.5px dashed #64748b',
                  background: 'transparent',
                  display: 'inline-block',
                  flexShrink: 0
                }} />
                <span style={{ fontSize: '0.84rem', fontStyle: 'italic', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  Formulating verified resolution steps...
                  <span style={{
                    display: 'inline-block',
                    width: '6px',
                    height: '12px',
                    background: 'var(--brand-cyan)',
                    animation: 'pulseLive 1s infinite'
                  }} />
                </span>
              </div>
            </div>
          </div>


          {/* Related references */}
          <div style={{
            marginTop: '20px',
            marginBottom: '14px',
            fontSize: '0.84rem',
            color: '#94a3b8',
            fontFamily: 'var(--font-mono)'
          }}>
            <strong style={{ color: '#cbd5e1' }}>Related: </strong>
            <span>{relatedStr}</span>
          </div>

          {/* Bottom Knowledge Base Pill Tag */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 14px',
            borderRadius: '8px',
            background: hasSources ? 'rgba(16, 185, 129, 0.1)' : 'rgba(56, 189, 248, 0.08)',
            border: `1px solid ${hasSources ? 'rgba(16, 185, 129, 0.3)' : 'rgba(56, 189, 248, 0.25)'}`,
            color: hasSources ? '#34d399' : '#38bdf8',
            fontSize: '0.8rem',
            fontFamily: 'var(--font-mono)',
            fontWeight: 600,
          }}>
            {hasSources ? (
              <>
                <BookOpen size={13} color="#34d399" />
                <span>From your knowledge base: {relatedStr}</span>
              </>
            ) : (
              <>
                <BookOpen size={13} color="#38bdf8" />
                <span>Searching internal knowledge base via Supabase pgvector...</span>
              </>
            )}
          </div>

          {/* Collapsible Deep Diagnostic Reasoning Trace */}
          {message.streamingReasoning && (
            <div style={{ marginTop: '16px', borderTop: '1px solid var(--border-subtle)', paddingTop: '12px' }}>
              <button
                onClick={() => setIsReasoningOpen(prev => !prev)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'transparent',
                  border: 'none',
                  color: '#a3e635',
                  fontSize: '0.76rem',
                  fontFamily: 'var(--font-mono)',
                  cursor: 'pointer',
                  padding: 0
                }}
              >
                <Brain size={13} color="#76b900" />
                <span>{isReasoningOpen ? 'Hide Neural Reasoning Trace' : 'View Nemotron-3 Deep Reasoning Trace'}</span>
                {isReasoningOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>

              {isReasoningOpen && (
                <div style={{
                  marginTop: '10px',
                  background: '#04070d',
                  border: '1px solid rgba(118, 185, 0, 0.25)',
                  borderRadius: '8px',
                  padding: '12px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.78rem',
                  color: '#cbd5e1',
                  lineHeight: 1.5,
                  maxHeight: '220px',
                  overflowY: 'auto',
                  whiteSpace: 'pre-wrap'
                }}>
                  {message.streamingReasoning}
                  <span style={{
                    display: 'inline-block',
                    width: '6px',
                    height: '12px',
                    background: '#22c55e',
                    marginLeft: '3px',
                    verticalAlign: 'middle'
                  }} />
                </div>
              )}
            </div>
          )}
>>>>>>> origin/main
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 3. Rejection / Greeting / Prompt Guard / Incident Resolution Intercept
  // ---------------------------------------------------------------------------
  if (!message.triageResult && (message.isRejection || message.isResolution)) {
<<<<<<< HEAD
    const isGreet = message.isGreetingReply === true;
    const isGuard = message.isGuardBlocked === true;
    const isRes = message.isResolution === true;
    const accentCol = isGuard ? 'var(--p1-color)' : isRes ? 'var(--success)' : isGreet ? 'var(--accent)' : 'var(--p3-color)';
    const lines = message.content.split('\n').filter(l => l.trim() !== '');

    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        marginBottom: '20px',
        animation: 'fadeInSlideUp 0.3s ease',
        width: '100%',
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          marginBottom: '8px',
          fontSize: 'var(--fs-sm)',
          color: 'var(--text-secondary)',
        }}>
          <div style={{
            width: '20px',
            height: '20px',
            borderRadius: '6px',
            background: isRes ? 'var(--success)' : 'var(--accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            {isRes ? (
              <CheckCircle size={12} color="var(--text-on-accent)" />
            ) : (
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="var(--text-on-accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="5 6 12 12 5 18" />
                <line x1="14" y1="18" x2="20" y2="18" />
              </svg>
            )}
          </div>
          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
            Agent AARK • {isGuard ? 'SRE Perimeter Guardrails' : isRes ? 'Incident Resolved' : 'SRE Triage Agent'}
          </span>
          <span>•</span>
          <span>{message.timestamp}</span>
        </div>

        <div style={{
          maxWidth: '760px',
          width: '100%',
          borderLeft: `3px solid ${accentCol}`,
          padding: '2px 0 2px 16px',
        }}>
          <MarkdownRenderer content={message.content} />
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 4. Generic Assistant Message (e.g. SRE Copilot follow-up reply)
  // ---------------------------------------------------------------------------
  const triage = message.triageResult;
  if (!triage) {
=======
    if (message.isGreetingReply) {
      return (
        <RichMessageRenderer
          content={message.content}
          modelUsed={message.modelUsed || 'NVIDIA Nemotron-3 Ultra 550B (Session Copilot)'}
          timestamp={message.timestamp}
          isStreaming={message.isStreaming}
          onSendPrompt={onSendPrompt}
        />
      );
    }

    const isGuard = message.isGuardBlocked === true;
    const isRes = message.isResolution === true;
    const accentCol = isGuard ? 'var(--p1-color)' : isRes ? 'var(--brand-emerald)' : 'var(--p3-color)';
    const accentBg  = isGuard ? 'var(--p1-bg)' : isRes ? 'var(--bg-card)' : 'var(--p3-bg)';
    const borderCol = isGuard ? 'var(--p1-border)' : isRes ? 'rgba(34, 197, 94, 0.35)' : 'var(--p3-border)';
    const lines = message.content.split('\n').filter(l => l.trim() !== '');

>>>>>>> origin/main
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        marginBottom: '20px',
        animation: 'fadeInSlideUp 0.3s ease',
        width: '100%',
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          marginBottom: '8px',
<<<<<<< HEAD
          fontSize: 'var(--fs-sm)',
          color: 'var(--text-secondary)',
        }}>
          <div style={{
            width: '20px',
            height: '20px',
            borderRadius: '6px',
            background: 'var(--accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <Terminal size={12} color="var(--text-on-accent)" />
          </div>
          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
            Agent AARK • {message.modelUsed || 'SRE Assistant'}
=======
          fontSize: '0.75rem',
          color: 'var(--text-secondary)',
        }}>
          <div style={{
            width: '18px',
            height: '18px',
            borderRadius: '5px',
            background: 'linear-gradient(135deg, #76b900 0%, #22c55e 55%, #10b981 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 1px 4px rgba(34, 197, 94, 0.3)'
          }}>
            {isRes ? (
              <CheckCircle size={11} color="#ffffff" />
            ) : (
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="5 6 12 12 5 18" />
                <line x1="14" y1="18" x2="20" y2="18" />
              </svg>
            )}
          </div>
          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
            Agent Nivi • {isGuard ? 'SRE Perimeter Guardrails' : isRes ? 'Incident Resolved' : 'SRE Triage Agent'}
>>>>>>> origin/main
          </span>
          <span>•</span>
          <span>{message.timestamp}</span>
        </div>
<<<<<<< HEAD
        <div style={{
          maxWidth: '760px',
          width: '100%',
          borderLeft: '3px solid var(--accent-border)',
          padding: '2px 0 2px 16px',
        }}>
          <MarkdownRenderer content={message.content} />
=======

        <div style={{
          maxWidth: '720px',
          width: '100%',
          background: accentBg,
          border: `1px solid ${borderCol}`,
          borderRadius: '4px 12px 12px 4px',
          padding: '16px 20px',
          boxShadow: 'var(--shadow-sm)',
        }}>
          {lines.map((line, i) => {
            if (line.startsWith('🛡') || line.startsWith('✅') || line.startsWith('ℹ️') || (line.startsWith('**') && line.endsWith('**'))) {
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                  <span style={{ fontSize: '0.92rem', fontWeight: 700, color: accentCol }}>
                    {line.replace(/\*\*/g, '')}
                  </span>
                </div>
              );
            }
            if (line.startsWith('•')) {
              const colonIdx = line.indexOf(':');
              if (colonIdx !== -1) {
                const label = line.slice(1, colonIdx + 1).replace(/\*\*/g, '').trim();
                const val   = line.slice(colonIdx + 1).replace(/\*\*/g, '').trim();
                return (
                  <div key={i} style={{ display: 'flex', gap: '6px', fontSize: '0.82rem', marginBottom: '6px', lineHeight: 1.5 }}>
                    <span style={{ color: 'var(--text-secondary)', minWidth: '130px', fontWeight: 600 }}>• {label}</span>
                    <span style={{ color: 'var(--text-primary)', fontFamily: label.includes('Payload') ? 'var(--font-mono)' : 'inherit' }}>
                      {val}
                    </span>
                  </div>
                );
              }
            }
            if (line.startsWith('_')) {
              return (
                <p key={i} style={{ marginTop: '12px', fontSize: '0.78rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                  {line.replace(/_/g, '')}
                </p>
              );
            }
            if (line.trim().length > 0) {
              const parts = line.split(/(\*\*.*?\*\*)/g);
              return (
                <p key={i} style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '10px' }}>
                  {parts.map((part, pIdx) => {
                    if (part.startsWith('**') && part.endsWith('**')) {
                      return <strong key={pIdx} style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{part.slice(2, -2)}</strong>;
                    }
                    return part;
                  })}
                </p>
              );
            }
            return null;
          })}
>>>>>>> origin/main
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
<<<<<<< HEAD
=======
  // 4. Generic Assistant Message (e.g. SRE Copilot follow-up reply)
  // ---------------------------------------------------------------------------
  const triage = message.triageResult;
  if (!triage) {
    return (
      <RichMessageRenderer
        content={message.content}
        modelUsed={message.modelUsed || 'NVIDIA Nemotron-3 Ultra 550B (Session Copilot)'}
        timestamp={message.timestamp}
        isStreaming={message.isStreaming}
        onSendPrompt={onSendPrompt}
      />
    );
  }

  // ---------------------------------------------------------------------------
>>>>>>> origin/main
  // 5. Completed Incident Triage Card (Image 2 Design + Image 1 Palette)
  // ---------------------------------------------------------------------------
  const matchedArticle = triage.matchedArticle;
  const isOutOfKb = triage.isOutOfKnowledgeBase === true || matchedArticle.id === 'KB-GEN-DIAG';

  // Construct related reference string (e.g. "INC-2026-8883, RB-003")
  const relatedList: string[] = [];
  if (triage.ticketDraft?.ticketId) {
    relatedList.push(triage.ticketDraft.ticketId);
  }
  if (!isOutOfKb && matchedArticle.id && matchedArticle.id !== 'KB-GEN-DIAG') {
    relatedList.push(matchedArticle.id);
  }
  if (!isOutOfKb && triage.retrievedSources) {
    triage.retrievedSources.forEach(s => {
      if (s.documentId && !relatedList.includes(s.documentId)) {
        relatedList.push(s.documentId);
      }
    });
  }
  if (relatedList.length === 0) {
    relatedList.push(isOutOfKb ? 'Unindexed Incident' : 'RB-001');
  }
  const relatedStr = relatedList.join(', ');
<<<<<<< HEAD
  const sUpper = (triage.severity || '').toUpperCase();
  const isCrit = sUpper.includes('CRITICAL') || sUpper.includes('P1');
  const isHigh = sUpper.includes('HIGH') || sUpper.includes('P2');
  const isMed = sUpper.includes('MEDIUM') || sUpper.includes('P3');
=======
>>>>>>> origin/main

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      marginBottom: '24px',
      animation: 'fadeInSlideUp 0.3s ease',
      width: '100%',
    }}>
      {/* Bot Persona Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        marginBottom: '8px',
<<<<<<< HEAD
        fontSize: 'var(--fs-sm)',
=======
        fontSize: '0.75rem',
>>>>>>> origin/main
        color: 'var(--text-secondary)',
      }}>
        <div style={{
          width: '20px',
          height: '20px',
<<<<<<< HEAD
          borderRadius: '6px',
          background: 'var(--accent)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <Terminal size={12} color="var(--text-on-accent)" strokeWidth={2.5} />
        </div>
        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Agent AARK</span>
        <span>•</span>
        <span style={{ color: 'var(--text-highlight)', fontFamily: 'var(--font-mono)', fontWeight: 500 }}>
=======
          borderRadius: '5px',
          background: 'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 1px 4px rgba(2, 132, 199, 0.4)'
        }}>
          <Terminal size={11} color="#ffffff" strokeWidth={2.5} />
        </div>
        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Agent Nivi</span>
        <span>•</span>
        <span style={{ color: 'var(--brand-cyan)', fontFamily: 'var(--font-mono)', fontWeight: 500 }}>
>>>>>>> origin/main
          {message.processingTimeMs ? `${message.processingTimeMs}ms triage` : '< 20ms triage'}
        </span>
        <span>•</span>
        <span>{message.timestamp}</span>
      </div>

<<<<<<< HEAD
      {/* Enterprise Executive Triage Card */}
      <div
        className={`ds-card ${isCrit ? 'glow-p1' : isHigh ? 'glow-p2' : isMed ? 'glow-p3' : 'glow-p4'}`}
        style={{
          width: '100%',
          maxWidth: '920px',
          padding: '18px 20px',
          overflow: 'hidden',
          transition: 'box-shadow 0.2s ease',
        }}
      >
        {/* Header: Incident Title & Clean Severity / Confidence Metadata */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          paddingBottom: '14px',
          borderBottom: '1px solid var(--border-subtle)',
          marginBottom: '16px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', minWidth: 0 }}>
            {renderSeverityBadge(triage.severity)}
            <span style={{
              fontSize: 'var(--fs-lg)',
              fontWeight: 650,
              color: 'var(--text-primary)',
              letterSpacing: '-0.01em',
              overflowWrap: 'anywhere',
            }}>
              {matchedArticle.title || 'Incident Triage Analysis'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
              TRIAGE-{index}
            </span>
            {triage.confidenceScore && (
              <>
                <span>•</span>
                <span>{triage.confidenceScore}% confidence</span>
              </>
            )}
            <span>•</span>
            <span style={{ color: 'var(--text-muted)' }}>
              {triage.modelUsed || 'Nemotron-3 Ultra'}
            </span>
            {renderRagasBadge(triage.ragasMetrics || message.ragasMetrics)}
          </div>
        </div>

        {/* Knowledge Base Advisory & Production Caution Banner */}
=======
      {/* Main Image 2 Triage Card */}
      <div style={{
        width: '100%',
        maxWidth: '920px',
        background: 'var(--bg-card)',
        border: '1px solid var(--border-accent)',
        borderRadius: '12px',
        padding: '24px',
        boxShadow: 'var(--shadow-md)',
        overflow: 'hidden',
      }}>
        {/* Header: Circle Bot Icon + Monospace Label TRIAGE-X */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '26px',
              height: '26px',
              borderRadius: '50%',
              background: '#0284c7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 10px rgba(2, 132, 199, 0.5)',
              flexShrink: 0
            }}>
              <Terminal size={13} color="#ffffff" strokeWidth={2.5} />
            </div>
            <span style={{
              color: '#38bdf8',
              fontFamily: 'var(--font-mono)',
              fontWeight: 700,
              fontSize: '0.85rem',
              letterSpacing: '0.06em'
            }}>
              TRIAGE-{index}
            </span>
          </div>

          {/* Neural Triage Tag */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {triage.confidenceScore && (
              <span style={{
                fontSize: '0.74rem',
                fontFamily: 'var(--font-mono)',
                color: '#34d399',
                background: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.25)',
                padding: '2px 8px',
                borderRadius: '6px',
                fontWeight: 600
              }}>
                Match: {triage.confidenceScore}%
              </span>
            )}
            <span style={{
              fontSize: '0.72rem',
              color: 'var(--text-secondary)',
              fontFamily: 'var(--font-mono)'
            }}>
              {triage.modelUsed || 'NVIDIA 550B Neural Triage'}
            </span>
          </div>
        </div>

        {/* Severity Badge & RAGAS Metric Pill */}
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
          {renderSeverityBadge(triage.severity)}
          {renderRagasBadge(triage.ragasMetrics || message.ragasMetrics)}
        </div>

        {/* Knowledge Base Advisory & Production Caution Banner (Image 1 style) */}
>>>>>>> origin/main
        {(triage.isOutOfKnowledgeBase || triage.productionCaution) && (
          renderCautionBanner(triage.productionCaution)
        )}

<<<<<<< HEAD
        {/* ROOT CAUSE ANALYSIS */}
        <div style={{ marginBottom: '20px' }}>
          <div className="ds-section-title" style={{ marginBottom: '6px' }}>
            Root Cause Analysis
          </div>
          <p style={{
            fontSize: 'var(--fs-md)',
            lineHeight: 1.6,
            color: 'var(--text-primary)',
=======
        {/* ROOT CAUSE HYPOTHESIS */}
        <div style={{ marginBottom: '20px' }}>
          <div style={{
            fontSize: '0.88rem',
            fontWeight: 700,
            color: '#ffffff',
            letterSpacing: '0.04em',
            marginBottom: '6px'
          }}>
            ROOT CAUSE HYPOTHESIS:
          </div>
          <p style={{
            fontSize: '0.88rem',
            lineHeight: 1.6,
            color: '#cbd5e1',
>>>>>>> origin/main
          }}>
            {renderHighlightedText(matchedArticle.rootCause)}
          </p>
        </div>

<<<<<<< HEAD
        {/* RECOMMENDED REMEDIATION RUNBOOK */}
        <div style={{ marginBottom: '20px' }}>
          <div className="ds-section-title" style={{ marginBottom: '10px' }}>
            Recommended Remediation Runbook
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {matchedArticle.steps.map((step: RemediationStep, sIdx: number) => {
              const textContent = step.title || step.action || '';

              return (
                <div
                  key={step.id || sIdx}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: 'var(--fs-sm)', fontFamily: 'var(--font-mono)', fontWeight: 600, marginTop: '2px' }}>
                      {sIdx + 1}.
                    </span>
                    <div style={{
                      fontSize: 'var(--fs-base)',
                      lineHeight: 1.5,
                      color: 'var(--text-primary)',
                      flex: 1,
                      minWidth: 0,
                    }}>
                      {renderHighlightedText(textContent)}
                    </div>
=======
        {/* RESOLUTIONS */}
        <div style={{ marginBottom: '22px' }}>
          <div style={{
            fontSize: '0.88rem',
            fontWeight: 700,
            color: '#ffffff',
            letterSpacing: '0.04em',
            marginTop: '18px',
            marginBottom: '12px'
          }}>
            RESOLUTIONS:
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {matchedArticle.steps.map((step: RemediationStep) => {
              const isChecked = triage.stepProgress[step.id] === true;
              return (
                <div key={step.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <span style={{ color: '#94a3b8', fontSize: '1rem', lineHeight: '1.4' }}>•</span>
                  <button
                    onClick={() => onToggleStep(message.id, step.id)}
                    style={{
                      marginTop: '3px',
                      width: '15px',
                      height: '15px',
                      borderRadius: '3px',
                      border: isChecked ? '1px solid #0284c7' : '1.5px solid #64748b',
                      background: isChecked ? '#0284c7' : 'transparent',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      flexShrink: 0,
                      padding: 0
                    }}
                    title={isChecked ? 'Mark resolution incomplete' : 'Mark resolution completed'}
                  >
                    {isChecked && <Check size={11} color="#ffffff" strokeWidth={3} />}
                  </button>

                  <div style={{
                    flex: 1,
                    fontSize: '0.86rem',
                    lineHeight: 1.6,
                    color: isChecked ? '#64748b' : '#cbd5e1',
                    textDecoration: isChecked ? 'line-through' : 'none'
                  }}>
                    {renderHighlightedText(step.title || step.action)}
>>>>>>> origin/main
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Related references */}
        <div style={{
<<<<<<< HEAD
          marginTop: '16px',
          marginBottom: '14px',
          fontSize: 'var(--fs-sm)',
          color: 'var(--text-muted)',
          fontFamily: 'var(--font-mono)',
          overflowWrap: 'anywhere',
        }}>
          <strong style={{ color: 'var(--text-secondary)' }}>Related: </strong>
          <span>{relatedStr}</span>
        </div>

        {/* Bottom Knowledge Base Pill Tag */}
        {!isOutOfKb && matchedArticle && matchedArticle.id !== 'KB-GEN-DIAG' && (
          <button
            className="ds-btn ds-btn--sm"
            onClick={() => onOpenKBModal(matchedArticle.id)}
            style={{ marginBottom: '16px', maxWidth: '100%' }}
            title={`View authoritative SOP: ${matchedArticle.id}`}
          >
            <BookOpen size={14} color="var(--success)" />
            <span>SOP Article: {relatedStr}</span>
            <ExternalLink size={12} color="var(--text-muted)" />
=======
          marginTop: '22px',
          marginBottom: '14px',
          fontSize: '0.84rem',
          color: '#94a3b8',
          fontFamily: 'var(--font-mono)'
        }}>
          <strong style={{ color: '#cbd5e1' }}>Related: </strong>
          <span>{relatedStr}</span>
        </div>

        {/* Bottom Knowledge Base Pill Tag: ONLY rendered if genuinely matched from RAG */}
        {!isOutOfKb && matchedArticle && matchedArticle.id !== 'KB-GEN-DIAG' && (
          <button
            onClick={() => onOpenKBModal(matchedArticle.id)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 14px',
              borderRadius: '8px',
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: '#34d399',
              fontSize: '0.8rem',
              fontFamily: 'var(--font-mono)',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              marginBottom: '18px'
            }}
            title={`Click to view authoritative SOP: ${matchedArticle.id}`}
          >
            <BookOpen size={13} color="#34d399" />
            <span>From your knowledge base: {relatedStr}</span>
            <ExternalLink size={11} color="#34d399" />
>>>>>>> origin/main
          </button>
        )}

        {/* Footer Actions Toolbar */}
        <div style={{
          paddingTop: '16px',
<<<<<<< HEAD
          borderTop: '1px solid var(--border-subtle)',
=======
          borderTop: '1px solid var(--border-accent)',
>>>>>>> origin/main
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {onOpenRemediation && (
              <button
                className="ds-btn ds-btn--primary ds-btn--sm"
                onClick={() =>
                  onOpenRemediation({
                    number: triage.ticketDraft?.ticketId || 'INC0010055',
                    title: triage.matchedArticle.title,
                    description: triage.matchedArticle.summary,
                    priority: triage.severity,
                    instanceId:
                      triage.matchedArticle.summary?.match(/i-[0-9a-fA-F]+/)?.[0] ||
                      triage.matchedArticle.title?.match(/i-[0-9a-fA-F]+/)?.[0] ||
                      'i-08fd130ed7f937022',
                  })
                }
              >
                <Zap size={14} />
                <span>Multi-Agent Resolve</span>
              </button>
            )}

            {triage.ticketDraft && (
              <button
                className="ds-btn ds-btn--sm"
                onClick={() => onOpenTicketModal(triage.ticketDraft)}
<<<<<<< HEAD
              >
                <FileText size={14} color="var(--text-secondary)" />
                <span>Create ServiceNow Ticket</span>
=======
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'var(--bg-secondary)',
                  color: 'var(--text-highlight)',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  border: '1px solid var(--border-accent)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <FileText size={13} color="var(--text-highlight)" />
                <span>Generate Ticket (ServiceNow/Jira)</span>
>>>>>>> origin/main
              </button>
            )}

            <button
<<<<<<< HEAD
              className="ds-btn ds-btn--sm"
              onClick={() => setIsCopilotOpen(prev => !prev)}
            >
              <MessageSquare size={14} color="var(--text-secondary)" />
              <span>{isCopilotOpen ? 'Close Copilot' : 'Ask SRE Copilot'}</span>
=======
              onClick={() => setIsCopilotOpen(prev => !prev)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: 'var(--bg-secondary)',
                color: 'var(--text-primary)',
                padding: '6px 12px',
                borderRadius: '6px',
                fontSize: '0.78rem',
                fontWeight: 600,
                border: '1px solid var(--border-accent)',
                cursor: 'pointer',
              }}
            >
              <MessageSquare size={13} color="var(--brand-emerald)" />
              <span>{isCopilotOpen ? 'Close Copilot' : 'Ask SRE Copilot'}</span>
            </button>

            {triage.aiReasoning && (
              <button
                onClick={() => setIsReasoningOpen(prev => !prev)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'var(--bg-secondary)',
                  color: '#a3e635',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  border: '1px solid rgba(163, 230, 53, 0.3)',
                  cursor: 'pointer',
                }}
              >
                <Brain size={13} color="#76b900" />
                <span>{isReasoningOpen ? 'Hide Reasoning' : 'View Reasoning Trace'}</span>
              </button>
            )}

            {/* RAGAS Metrics Button */}
            {(triage.ragasMetrics || message.ragasMetrics) && (
              <button
                onClick={() => setIsRagasOpen(prev => !prev)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: isRagasOpen ? 'rgba(16, 185, 129, 0.15)' : 'var(--bg-secondary)',
                  color: isRagasOpen ? '#34d399' : 'var(--text-primary)',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  border: isRagasOpen ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid var(--border-accent)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <Target size={13} color="#10b981" />
                <span>{isRagasOpen ? 'Hide RAGAS' : `RAGAS Metrics (${(triage.ragasMetrics || message.ragasMetrics)!.ragasScore.toFixed(0)}%)`}</span>
              </button>
            )}

            <button
              onClick={() => onEscalate(message.id)}
              disabled={triage.isEscalated}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: triage.isEscalated ? 'var(--p4-bg)' : 'var(--p1-bg)',
                color: triage.isEscalated ? 'var(--brand-emerald)' : 'var(--p1-color)',
                padding: '6px 12px',
                borderRadius: '6px',
                fontSize: '0.78rem',
                fontWeight: 600,
                border: triage.isEscalated ? '1px solid var(--p4-border)' : '1px solid var(--p1-border)',
                cursor: triage.isEscalated ? 'default' : 'pointer',
              }}
            >
              <Bell size={13} />
              <span>{triage.isEscalated ? 'On-Call Paged' : 'Page On-Call'}</span>
>>>>>>> origin/main
            </button>

            {triage.aiReasoning && (
              <button
                className="ds-btn ds-btn--sm"
                onClick={() => setIsReasoningOpen(prev => !prev)}
              >
                <Brain size={14} color="var(--text-secondary)" />
                <span>{isReasoningOpen ? 'Hide Trace' : 'View Reasoning Trace'}</span>
              </button>
            )}
          </div>

          <div>
            <button
              className="ds-btn ds-btn--sm"
              onClick={copyFullSummary}
<<<<<<< HEAD
              title="Copy incident triage report to clipboard"
            >
              {copiedSummary ? <Check size={14} color="var(--success)" /> : <Copy size={14} />}
              <span>{copiedSummary ? 'Copied' : 'Copy Summary'}</span>
=======
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                background: 'var(--bg-secondary)',
                color: 'var(--text-secondary)',
                padding: '6px 12px',
                borderRadius: '6px',
                fontSize: '0.78rem',
                border: '1px solid var(--border-accent)',
                cursor: 'pointer'
              }}
              title="Copy incident triage summary to clipboard"
            >
              {copiedSummary ? <Check size={13} color="#1e8e3e" /> : <Copy size={13} />}
              <span>{copiedSummary ? 'Summary Copied' : 'Copy Summary'}</span>
>>>>>>> origin/main
            </button>
          </div>
        </div>

        {/* Expandable Reasoning Trace */}
        {isReasoningOpen && triage.aiReasoning && (
<<<<<<< HEAD
          <div className="cli-terminal-window" style={{
            marginTop: '14px',
            padding: '12px',
            fontFamily: 'var(--font-mono)',
            fontSize: 'var(--fs-sm)',
            color: 'var(--text-on-accent)',
=======
          <div style={{
            marginTop: '14px',
            background: '#04070d',
            border: '1px solid rgba(118, 185, 0, 0.25)',
            borderRadius: '8px',
            padding: '12px',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.78rem',
            color: '#cbd5e1',
>>>>>>> origin/main
            lineHeight: 1.5,
            maxHeight: '220px',
            overflowY: 'auto',
            whiteSpace: 'pre-wrap',
            animation: 'fadeInSlideUp 0.2s ease'
          }}>
<<<<<<< HEAD
            <div style={{ color: 'var(--text-highlight)', fontSize: 'var(--fs-xs)', marginBottom: '6px', fontWeight: 700 }}>
=======
            <div style={{ color: '#76b900', fontSize: '0.7rem', marginBottom: '6px', fontWeight: 700 }}>
>>>>>>> origin/main
              NVIDIA NEMOTRON-3 ULTRA 550B // SRE DEEP REASONING TRACE:
            </div>
            {triage.aiReasoning}
          </div>
        )}

        {/* Expandable RAGAS Metric Evaluation Drawer */}
        {isRagasOpen && (triage.ragasMetrics || message.ragasMetrics) && (() => {
          const m = (triage.ragasMetrics || message.ragasMetrics)!;
<<<<<<< HEAD
          const getMetricColor = (val: number) => val >= 90 ? 'var(--success)' : val >= 75 ? 'var(--accent)' : val >= 60 ? 'var(--warning)' : 'var(--danger)';
=======
          const getMetricColor = (val: number) => val >= 90 ? '#10b981' : val >= 75 ? '#38bdf8' : val >= 60 ? '#f59e0b' : '#ef4444';
>>>>>>> origin/main

          return (
            <div style={{
              marginTop: '14px',
              padding: '16px',
              borderRadius: '10px',
              background: 'var(--bg-secondary)',
<<<<<<< HEAD
              border: '1px solid var(--success-border)',
=======
              border: '1px solid rgba(16, 185, 129, 0.35)',
>>>>>>> origin/main
              animation: 'fadeInSlideUp 0.2s ease',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px'
            }}>
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
<<<<<<< HEAD
                  <Target size={16} color="var(--success)" />
=======
                  <Target size={16} color="#10b981" />
>>>>>>> origin/main
                  <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    RAGAS Assessment & Groundedness Audit
                  </span>
                  <span style={{
                    fontSize: '0.7rem',
                    fontFamily: 'var(--font-mono)',
<<<<<<< HEAD
                    color: 'var(--success)',
                    background: 'var(--success-bg)',
=======
                    color: '#34d399',
                    background: 'rgba(16, 185, 129, 0.12)',
>>>>>>> origin/main
                    padding: '2px 6px',
                    borderRadius: '4px'
                  }}>
                    L1 SRE Benchmark
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Composite RAGAS:</span>
                  <span style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '1.2rem',
                    fontWeight: 800,
                    color: getMetricColor(m.ragasScore)
                  }}>
                    {m.ragasScore.toFixed(0)}%
                  </span>
                </div>
              </div>

              {/* 5 Core Metric Progress Bars */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                gap: '10px'
              }}>
                {[
                  { label: 'Faithfulness', score: m.faithfulness, desc: 'Context Grounding' },
                  { label: 'Answer Relevance', score: m.answerRelevance, desc: 'Error Directness' },
                  { label: 'Context Precision', score: m.contextPrecision, desc: 'Signal-to-Noise' },
                  { label: 'Context Recall', score: m.contextRecall, desc: 'SOP Coverage' },
                  { label: 'Command Safety', score: m.commandSafetyScore, desc: 'Safe Execution' },
                ].map((item, idx) => {
                  const col = getMetricColor(item.score);
                  return (
                    <div key={idx} style={{
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '8px',
                      padding: '10px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                          {item.label}
                        </span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', fontWeight: 800, color: col }}>
                          {item.score.toFixed(0)}%
                        </span>
                      </div>
                      <div style={{ width: '100%', height: '4px', background: 'var(--border-subtle)', borderRadius: '2px', overflow: 'hidden' }}>
                        <div style={{ width: `${item.score}%`, height: '100%', background: col, borderRadius: '2px' }} />
                      </div>
                      <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                        {item.desc}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Critique Explanations */}
              <div style={{
                background: 'var(--bg-card)',
                borderRadius: '8px',
                padding: '12px',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px'
              }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  Evaluator Reasoning & Critique:
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
<<<<<<< HEAD
                  <strong style={{ color: 'var(--accent)' }}>• Faithfulness:</strong> {m.critique.faithfulnessExplanation}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  <strong style={{ color: 'var(--accent)' }}>• Answer Relevance:</strong> {m.critique.answerRelevanceExplanation}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  <strong style={{ color: 'var(--accent)' }}>• Context Precision:</strong> {m.critique.contextPrecisionExplanation}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  <strong style={{ color: 'var(--success)' }}>• Command Safety:</strong> {m.critique.safetyExplanation}
=======
                  <strong style={{ color: '#38bdf8' }}>• Faithfulness:</strong> {m.critique.faithfulnessExplanation}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  <strong style={{ color: '#38bdf8' }}>• Answer Relevance:</strong> {m.critique.answerRelevanceExplanation}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  <strong style={{ color: '#38bdf8' }}>• Context Precision:</strong> {m.critique.contextPrecisionExplanation}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  <strong style={{ color: '#34d399' }}>• Command Safety:</strong> {m.critique.safetyExplanation}
>>>>>>> origin/main
                </div>
              </div>
            </div>
          );
        })()}

        {/* Expandable SRE Copilot Drawer */}
        {isCopilotOpen && (
          <div style={{
            marginTop: '14px',
            padding: '14px',
            borderRadius: '8px',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-accent)',
            animation: 'fadeInSlideUp 0.2s ease'
          }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <MessageSquare size={14} color="var(--brand-emerald)" />
              <span>Ask SRE Copilot (Nemotron-3 Ultra 550B)</span>
            </div>

            {/* Quick Prompts */}
            <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '8px', marginBottom: '10px' }}>
              {[
                'Generate rollback script',
                'Draft post-mortem incident brief',
                'What if restarting the service fails?',
                'Explain root cause to leadership'
              ].map((q, idx) => (
                <button
                  key={idx}
<<<<<<< HEAD
                  className="ds-btn ds-btn--sm"
                  onClick={() => handleAskCopilot(q)}
                  disabled={isCopilotLoading}
                  style={{ borderRadius: 'var(--radius-pill, 999px)', whiteSpace: 'nowrap', flexShrink: 0 }}
=======
                  onClick={() => handleAskCopilot(q)}
                  disabled={isCopilotLoading}
                  style={{
                    fontSize: '0.72rem',
                    padding: '3px 10px',
                    borderRadius: '12px',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-accent)',
                    color: 'var(--text-primary)',
                    whiteSpace: 'nowrap',
                    cursor: 'pointer'
                  }}
>>>>>>> origin/main
                >
                  ⚡ {q}
                </button>
              ))}
            </div>

            {/* Copilot Q&A history */}
            {copilotHistory.length > 0 && (
              <div style={{
                maxHeight: '200px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                marginBottom: '10px'
              }}>
                {copilotHistory.map((item, idx) => (
                  <div key={idx} style={{
                    padding: '8px 12px',
                    borderRadius: '6px',
                    background: item.role === 'user' ? 'var(--p4-bg)' : 'var(--bg-card)',
                    border: item.role === 'user' ? '1px solid var(--p4-border)' : '1px solid var(--border-accent)',
                    fontSize: '0.8rem',
                    lineHeight: 1.4,
                    color: 'var(--text-primary)'
                  }}>
<<<<<<< HEAD
                  <strong style={{ color: item.role === 'user' ? 'var(--text-highlight)' : 'var(--success)', display: 'block', fontSize: '0.7rem', marginBottom: '2px' }}>
                      {item.role === 'user' ? 'Operator' : 'SRE Copilot'}
                    </strong>
                    {item.role === 'assistant' ? (
                      <MarkdownRenderer content={item.content} />
                    ) : (
                      <div style={{ whiteSpace: 'pre-wrap' }}>{item.content}</div>
                    )}
=======
                    <strong style={{ color: item.role === 'user' ? 'var(--text-highlight)' : '#1e8e3e', display: 'block', fontSize: '0.7rem', marginBottom: '2px' }}>
                      {item.role === 'user' ? 'Operator' : 'SRE Copilot'}
                    </strong>
                    <div style={{ whiteSpace: 'pre-wrap' }}>{item.content}</div>
>>>>>>> origin/main
                  </div>
                ))}
                {isCopilotLoading && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.74rem', color: 'var(--text-highlight)' }}>
                    <Loader2 size={12} className="animate-spin" />
                    <span>Nemotron-3 Ultra 550B formulating response...</span>
                  </div>
                )}
              </div>
            )}

            {/* Input */}
            <form onSubmit={e => { e.preventDefault(); handleAskCopilot(); }} style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
<<<<<<< HEAD
                className="ds-input"
=======
>>>>>>> origin/main
                placeholder="Ask SRE Copilot anything about this incident..."
                value={copilotQuestion}
                onChange={e => setCopilotQuestion(e.target.value)}
                disabled={isCopilotLoading}
<<<<<<< HEAD
                style={{ flex: 1 }}
              />
              <button
                type="submit"
                className="ds-btn ds-btn--primary ds-btn--sm"
                disabled={!copilotQuestion.trim() || isCopilotLoading}
                style={{ padding: '0 14px', gap: '4px', fontWeight: 600 }}
              >
                <Send size={14} />
=======
                style={{
                  flex: 1,
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-accent)',
                  borderRadius: '6px',
                  padding: '7px 12px',
                  fontSize: '0.8rem',
                  color: 'var(--text-primary)',
                  outline: 'none'
                }}
              />
              <button
                type="submit"
                disabled={!copilotQuestion.trim() || isCopilotLoading}
                style={{
                  background: copilotQuestion.trim() && !isCopilotLoading ? '#1a73e8' : 'var(--bg-card-hover)',
                  color: copilotQuestion.trim() && !isCopilotLoading ? '#ffffff' : 'var(--text-muted)',
                  borderRadius: '6px',
                  padding: '0 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  cursor: copilotQuestion.trim() && !isCopilotLoading ? 'pointer' : 'not-allowed'
                }}
              >
                <Send size={12} />
>>>>>>> origin/main
                <span>Ask</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

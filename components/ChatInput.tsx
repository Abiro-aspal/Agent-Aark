'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Send, Terminal, Trash2, Search, Plus, FileUp, Clipboard, Sparkles, FileText, X } from 'lucide-react';

interface ChatInputProps {
  onSendMessage: (content: string, rawSnippet?: string) => void;
  isLoading?: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({ onSendMessage, isLoading }) => {
  const [input, setInput] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);
  const [attachedFileName, setAttachedFileName] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollHeight = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = `${Math.min(Math.max(scrollHeight, 48), 160)}px`;
    }
  }, [input]);

  // Close + Add menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsAddMenuOpen(false);
      }
    };
    if (isAddMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isAddMenuOpen]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading) return;

<<<<<<< HEAD
    // Preserve the user's actual text. Only prefix when an explicit file is attached.
    const messageText = attachedFileName 
      ? `Triage log file [${attachedFileName}]:\n\n${input.trim()}`
      : input.trim();
    const isDiagnosticLog = Boolean(attachedFileName) || input.includes('\n') || /^(?:at\s+|traceback|error:|exception:|\[\w+\]|\d{4}-\d{2}-\d{2})/i.test(input.trim());
    const rawSnippet = isDiagnosticLog && attachedFileName ? input.trim() : undefined;
=======
    // Check if input looks like a multiline stack trace/log snippet
    const lines = input.trim().split('\n');
    let messageText = '';
    let rawSnippet: string | undefined = undefined;

    if (lines.length > 2 || input.length > 120 || input.includes('at ') || input.includes('Error:') || input.includes('HTTP/')) {
      messageText = attachedFileName 
        ? `Triage log file [${attachedFileName}]:` 
        : `Please triage the following error log / stack trace snippet:`;
      rawSnippet = input.trim();
    } else {
      messageText = input.trim();
      rawSnippet = input.trim();
    }
>>>>>>> origin/main

    onSendMessage(messageText, rawSnippet);
    setInput('');
    setAttachedFileName(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = '48px';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setInput(prev => (prev ? `${prev}\n${text}` : text));
      }
    } catch {
      // Fallback
    }
    setIsAddMenuOpen(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAttachedFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setInput(content);
        if (textareaRef.current) {
          textareaRef.current.focus();
        }
      }
    };
    reader.readAsText(file);
    setIsAddMenuOpen(false);
    // Reset file input so same file can be chosen again
    e.target.value = '';
  };

  const handleInsertSample = (sampleType: '504' | '137' | 'deadlock') => {
    let sample = '';
    if (sampleType === '504') {
      sample = `[error] 2026/10/13 14:22:01 [error] 14221#14221: *104294 upstream timed out (110: Connection timed out) while reading response header from upstream, client: 198.51.100.42, server: api.production.internal, request: "POST /v1/checkout/process HTTP/1.1", upstream: "http://10.244.3.18:8080/v1/checkout/process", host: "api.production.internal"`;
    } else if (sampleType === '137') {
      sample = `Containers:
  checkout-service:
    Container ID:   containerd://e6398b16c52a0a256...
    State:          Terminated
      Reason:       OOMKilled
      Exit Code:    137
      Started:      Tue, 13 Oct 2026 13:45:00 UTC
      Finished:     Tue, 13 Oct 2026 14:15:32 UTC
    Limits:
      memory:  2Gi
      cpu:     1000m
Warning  OOMKilled  3m   kubelet  Memory cgroup out of memory: Killed process 38491 (java)`;
    } else if (sampleType === 'deadlock') {
      sample = `ERROR:  deadlock detected
DETAIL:  Process 28192 waits for ShareLock on transaction 849204; blocked by process 28204.
Process 28204 waits for ExclusiveLock on tuple (48,12) of relation 16385 of database 16384; blocked by process 28192.
HINT:  See server log for query details.
STATEMENT:  UPDATE accounts SET balance = balance - 100 WHERE id = 42;`;
    }
    setInput(sample);
    setIsAddMenuOpen(false);
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  return (
    <div style={{
      padding: '12px 28px 16px',
      background: 'var(--bg-primary)',
      borderTop: '1px solid var(--border-subtle)',
      position: 'sticky',
      bottom: 0,
      zIndex: 30,
      transition: 'background-color 0.2s ease, border-color 0.2s ease',
    }}>
      {/* Hidden File Input for uploading logs */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept=".log,.txt,.json,.md,.out,.err,.csv,.yaml,.yml"
        style={{ display: 'none' }}
      />

<<<<<<< HEAD
      {/* Omnibox Search Command Bar */}
      <div className="ds-card" style={{
        maxWidth: '820px',
        margin: '0 auto',
        background: 'var(--bg-card)',
        border: `1px solid ${isFocused ? 'var(--border-focus)' : 'var(--border-subtle)'}`,
        borderRadius: 'var(--radius-md)',
        padding: '12px 16px 10px',
        boxShadow: isFocused
          ? '0 0 0 3px var(--accent-soft), var(--shadow-md)'
          : 'var(--shadow-md)',
=======
      {/* Omnibox Search Capsule */}
      <div style={{
        maxWidth: '820px',
        margin: '0 auto',
        background: 'var(--bg-card)',
        border: `1px solid ${isFocused ? 'var(--text-highlight)' : 'var(--border-accent)'}`,
        borderRadius: '24px',
        padding: '10px 18px 8px',
        boxShadow: isFocused ? 'var(--shadow-lg)' : 'var(--shadow-sm)',
>>>>>>> origin/main
        transition: 'box-shadow 0.2s ease, border-color 0.2s ease, background-color 0.2s ease',
      }}>
        {/* Attached file chip if any */}
        {attachedFileName && (
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: 'var(--p4-bg)',
            color: 'var(--text-highlight)',
            border: '1px solid var(--p4-border)',
            borderRadius: '12px',
            padding: '2px 10px',
            fontSize: '0.74rem',
            marginBottom: '6px',
            fontWeight: 500
          }}>
            <FileText size={12} />
            <span>{attachedFileName}</span>
            <button
              type="button"
              onClick={() => setAttachedFileName(null)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'inherit',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                padding: '1px'
              }}
              title="Remove attached file"
            >
              <X size={12} />
            </button>
          </div>
        )}

        {/* Input Row with Search Icon */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
          <Search size={18} color="var(--text-muted)" style={{ marginTop: '6px', flexShrink: 0 }} />
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder="Search error codes (e.g. 504, 137, ORA-01017) or paste server logs, stack traces..."
            style={{
              width: '100%',
              background: 'transparent',
              border: 'none',
              color: 'var(--text-primary)',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.88rem',
              lineHeight: 1.5,
              resize: 'none',
              outline: 'none',
              minHeight: '48px',
            }}
          />
        </div>

        {/* Input Footer Controls */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: '1px solid var(--border-subtle)',
          paddingTop: '8px',
          marginTop: '6px',
          position: 'relative'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', position: 'relative' }} ref={menuRef}>
            {/* "+" Symbol Action Button replacing Paste icon */}
            <button
              type="button"
<<<<<<< HEAD
              className="ds-btn ds-btn--ghost ds-btn--sm"
=======
>>>>>>> origin/main
              onClick={() => setIsAddMenuOpen(prev => !prev)}
              style={{
                gap: '5px',
<<<<<<< HEAD
                color: isAddMenuOpen ? 'var(--accent)' : undefined,
                background: isAddMenuOpen ? 'var(--accent-soft)' : undefined,
                borderColor: isAddMenuOpen ? 'var(--accent-border)' : undefined,
                borderRadius: 'var(--radius-pill)',
                fontWeight: 600
              }}
=======
                fontSize: '0.74rem',
                color: isAddMenuOpen ? 'var(--text-highlight)' : 'var(--text-secondary)',
                background: isAddMenuOpen ? 'var(--p4-bg)' : 'var(--bg-secondary)',
                border: `1px solid ${isAddMenuOpen ? 'var(--text-highlight)' : 'var(--border-accent)'}`,
                padding: '4px 10px',
                borderRadius: '16px',
                transition: 'all 0.15s ease',
                cursor: 'pointer',
                fontWeight: 600
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = 'var(--bg-card-hover)';
                e.currentTarget.style.color = 'var(--text-primary)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = isAddMenuOpen ? 'var(--p4-bg)' : 'var(--bg-secondary)';
                e.currentTarget.style.color = isAddMenuOpen ? 'var(--text-highlight)' : 'var(--text-secondary)';
              }}
>>>>>>> origin/main
              title="Add error log file, paste from clipboard, or insert sample incidents"
              aria-label="Add or attach"
            >
              <Plus size={14} strokeWidth={2.5} />
              <span>Add</span>
            </button>

            {/* Popover Menu for + Add feature */}
            {isAddMenuOpen && (
<<<<<<< HEAD
              <div className="ds-card" style={{
                position: 'absolute',
                bottom: '36px',
                left: '0',
                padding: '6px',
                borderRadius: 'var(--radius-md)',
=======
              <div style={{
                position: 'absolute',
                bottom: '36px',
                left: '0',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-accent)',
                borderRadius: '12px',
                padding: '6px',
>>>>>>> origin/main
                boxShadow: 'var(--shadow-modal)',
                zIndex: 50,
                width: '260px',
                display: 'flex',
                flexDirection: 'column',
                gap: '2px',
                animation: 'fadeInSlideUp 0.18s ease',
              }}>
                <div style={{
                  padding: '6px 8px 4px',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: 'var(--text-muted)'
                }}>
                  Add Diagnostics
                </div>

                <button
                  type="button"
<<<<<<< HEAD
                  className="ds-btn ds-btn--ghost"
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    justifyContent: 'flex-start',
                    width: '100%',
                    height: 'auto',
                    gap: '8px',
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-sm)',
                    textAlign: 'left',
                    fontSize: '0.78rem',
                  }}
                >
                  <FileUp size={15} color="var(--accent)" />
=======
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 10px',
                    borderRadius: '8px',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-primary)',
                    fontSize: '0.78rem',
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'background 0.15s ease',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-card-hover)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <FileUp size={15} color="var(--text-highlight)" />
>>>>>>> origin/main
                  <div>
                    <div style={{ fontWeight: 600 }}>Upload Log File</div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>.log, .txt, .json, .md</div>
                  </div>
                </button>

                <button
                  type="button"
<<<<<<< HEAD
                  className="ds-btn ds-btn--ghost"
                  onClick={handlePasteClipboard}
                  style={{
                    justifyContent: 'flex-start',
                    width: '100%',
                    height: 'auto',
                    gap: '8px',
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-sm)',
                    textAlign: 'left',
                    fontSize: '0.78rem',
                  }}
                >
                  <Clipboard size={15} color="var(--success)" />
=======
                  onClick={handlePasteClipboard}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 10px',
                    borderRadius: '8px',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-primary)',
                    fontSize: '0.78rem',
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'background 0.15s ease',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-card-hover)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <Clipboard size={15} color="#1e8e3e" />
>>>>>>> origin/main
                  <div>
                    <div style={{ fontWeight: 600 }}>Paste from Clipboard</div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Insert clipboard text</div>
                  </div>
                </button>

                <div style={{
                  borderTop: '1px solid var(--border-subtle)',
                  margin: '4px 0',
                  padding: '6px 8px 4px',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: 'var(--text-muted)'
                }}>
                  Quick Sample Incidents
                </div>

                <button
                  type="button"
<<<<<<< HEAD
                  className="ds-btn ds-btn--ghost"
                  onClick={() => handleInsertSample('504')}
                  style={{
                    justifyContent: 'flex-start',
                    width: '100%',
                    height: 'auto',
                    gap: '8px',
                    padding: '6px 10px',
                    borderRadius: 'var(--radius-sm)',
                    textAlign: 'left',
                    fontSize: '0.75rem',
                  }}
                >
                  <Sparkles size={13} color="var(--warning)" />
=======
                  onClick={() => handleInsertSample('504')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '6px 10px',
                    borderRadius: '6px',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-primary)',
                    fontSize: '0.75rem',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-card-hover)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <Sparkles size={13} color="#c26401" />
>>>>>>> origin/main
                  <span>504 Gateway Timeout (Nginx)</span>
                </button>

                <button
                  type="button"
<<<<<<< HEAD
                  className="ds-btn ds-btn--ghost"
                  onClick={() => handleInsertSample('137')}
                  style={{
                    justifyContent: 'flex-start',
                    width: '100%',
                    height: 'auto',
                    gap: '8px',
                    padding: '6px 10px',
                    borderRadius: 'var(--radius-sm)',
                    textAlign: 'left',
                    fontSize: '0.75rem',
                  }}
                >
                  <Sparkles size={13} color="var(--danger)" />
=======
                  onClick={() => handleInsertSample('137')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '6px 10px',
                    borderRadius: '6px',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-primary)',
                    fontSize: '0.75rem',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-card-hover)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <Sparkles size={13} color="#c5221f" />
>>>>>>> origin/main
                  <span>OOMKilled Exit Code 137 (K8s)</span>
                </button>

                <button
                  type="button"
<<<<<<< HEAD
                  className="ds-btn ds-btn--ghost"
                  onClick={() => handleInsertSample('deadlock')}
                  style={{
                    justifyContent: 'flex-start',
                    width: '100%',
                    height: 'auto',
                    gap: '8px',
                    padding: '6px 10px',
                    borderRadius: 'var(--radius-sm)',
                    textAlign: 'left',
                    fontSize: '0.75rem',
                  }}
                >
                  <Sparkles size={13} color="var(--warning)" />
=======
                  onClick={() => handleInsertSample('deadlock')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '6px 10px',
                    borderRadius: '6px',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-primary)',
                    fontSize: '0.75rem',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-card-hover)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <Sparkles size={13} color="#b06000" />
>>>>>>> origin/main
                  <span>PostgreSQL Deadlock Detected</span>
                </button>
              </div>
            )}

            {input.length > 0 && (
              <button
                type="button"
<<<<<<< HEAD
                className="ds-btn ds-btn--ghost ds-btn--sm"
                onClick={() => {
                  setInput('');
                  setAttachedFileName(null);
                }}
                style={{ gap: '4px', color: 'var(--text-muted)', borderRadius: 'var(--radius-pill)' }}
=======
                onClick={() => {
                  setInput('');
                  setAttachedFileName(null);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '0.74rem',
                  color: 'var(--text-muted)',
                  background: 'transparent',
                  padding: '4px 8px',
                  borderRadius: '16px',
                  cursor: 'pointer',
                }}
                onMouseEnter={e => e.currentTarget.style.color = 'var(--text-primary)'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
>>>>>>> origin/main
              >
                <Trash2 size={12} />
                <span>Clear</span>
              </button>
            )}

<<<<<<< HEAD
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginLeft: '6px', display: 'inline-flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
              Press <span className="ds-kbd">Enter</span> to triage • <span className="ds-kbd">Shift</span> + <span className="ds-kbd">Enter</span> for newline
=======
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginLeft: '6px' }}>
              Press <strong>Enter</strong> to triage • <strong>Shift + Enter</strong> for newline
>>>>>>> origin/main
            </span>
          </div>

          <button
            type="button"
            className="ds-btn ds-btn--primary ds-btn--sm"
            onClick={() => handleSubmit()}
            disabled={!input.trim() || isLoading}
<<<<<<< HEAD
            style={{ gap: '6px', fontWeight: 600 }}
=======
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: input.trim() && !isLoading ? '#1a73e8' : 'var(--bg-card-hover)',
              color: input.trim() && !isLoading ? '#ffffff' : 'var(--text-muted)',
              padding: '6px 18px',
              borderRadius: '20px',
              fontWeight: 600,
              fontSize: '0.82rem',
              cursor: input.trim() && !isLoading ? 'pointer' : 'not-allowed',
              boxShadow: input.trim() && !isLoading ? '0 1px 3px rgba(26, 115, 232, 0.4)' : 'none',
              transition: 'all 0.15s ease',
            }}
>>>>>>> origin/main
          >
            <span>Triage</span>
            <Send size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};

'use client';

import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
  style?: React.CSSProperties;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, style }) => {
  if (!content) return null;

  // Split content by code blocks first
  const blocks = parseMarkdownBlocks(content);

  return (
    <div
      className="markdown-content"
      style={{
        fontSize: '0.88rem',
        lineHeight: 1.6,
        color: 'var(--text-primary)',
        wordBreak: 'break-word',
        ...style,
      }}
    >
      {blocks.map((block, idx) => (
        <React.Fragment key={idx}>{renderBlock(block, idx)}</React.Fragment>
      ))}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Block Parser
// ---------------------------------------------------------------------------
type BlockType =
  | { type: 'code'; language: string; code: string }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'header'; level: number; text: string }
  | { type: 'hr' }
  | { type: 'list'; items: string[]; ordered: boolean }
  | { type: 'paragraph'; text: string };

function parseMarkdownBlocks(rawText: string): BlockType[] {
  const blocks: BlockType[] = [];
  const lines = rawText.split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // 1. Code Block (```lang)
    if (line.trim().startsWith('```')) {
      const language = line.trim().slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing ```
      blocks.push({
        type: 'code',
        language,
        code: codeLines.join('\n'),
      });
      continue;
    }

    // 2. Horizontal Rule (--- or ***)
    if (line.trim() === '---' || line.trim() === '***' || line.trim() === '___') {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    // 3. Headers (# H1, ## H2, ### H3, #### H4)
    const headerMatch = line.match(/^(#{1,4})\s+(.*)$/);
    if (headerMatch) {
      blocks.push({
        type: 'header',
        level: headerMatch[1].length,
        text: headerMatch[2],
      });
      i++;
      continue;
    }

    // 4. Tables (| Col1 | Col2 |)
    if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }
      if (tableLines.length >= 2) {
        const rawHeaders = tableLines[0]
          .slice(1, -1)
          .split('|')
          .map((h) => h.trim());
        
        // Skip separator line (e.g. |---|---|)
        const rowLines = tableLines.slice(1).filter((l) => !/^\|(\s*:?-+:?\s*\|)+$/.test(l));
        const rows = rowLines.map((row) =>
          row
            .slice(1, -1)
            .split('|')
            .map((c) => c.trim())
        );

        blocks.push({
          type: 'table',
          headers: rawHeaders,
          rows,
        });
        continue;
      }
    }

    // 5. Lists (•, -, *, or 1.)
    const isBullet = /^(\s*[-*•]|\s*\d+\.)\s+(.*)$/.test(line);
    if (isBullet) {
      const listItems: string[] = [];
      const isOrdered = /^\s*\d+\.\s+/.test(line);

      while (i < lines.length) {
        const curr = lines[i];
        const match = curr.match(/^(\s*[-*•]|\s*\d+\.)\s+(.*)$/);
        if (match) {
          listItems.push(match[2]);
          i++;
        } else if (curr.trim() === '') {
          // Empty line might separate list or end it
          if (i + 1 < lines.length && /^(\s*[-*•]|\s*\d+\.)\s+(.*)$/.test(lines[i + 1])) {
            i++;
            continue;
          }
          break;
        } else {
          break;
        }
      }

      blocks.push({
        type: 'list',
        items: listItems,
        ordered: isOrdered,
      });
      continue;
    }

    // 6. Regular Paragraph or grouped lines
    if (line.trim() === '') {
      i++;
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('|') &&
      !/^(\s*[-*•]|\s*\d+\.)\s+/.test(lines[i]) &&
      lines[i].trim() !== '---'
    ) {
      paraLines.push(lines[i]);
      i++;
    }

    blocks.push({
      type: 'paragraph',
      text: paraLines.join('\n'),
    });
  }

  return blocks;
}

// ---------------------------------------------------------------------------
// Block Renderer
// ---------------------------------------------------------------------------
function renderBlock(block: BlockType, key: number) {
  switch (block.type) {
    case 'code':
      return <CodeBlock key={key} language={block.language} code={block.code} />;

    case 'table':
      return (
        <div
          key={key}
          style={{
            overflowX: 'auto',
            margin: '14px 0',
            borderRadius: '10px',
            border: '1px solid var(--border-subtle)',
            background: 'var(--bg-card)',
          }}
        >
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '0.82rem',
              textAlign: 'left',
            }}
          >
            <thead>
              <tr style={{ background: 'var(--bg-tertiary)', borderBottom: '1px solid var(--border-subtle)' }}>
                {block.headers.map((h, i) => (
                  <th
                    key={i}
                    style={{
                      padding: '8px 12px',
                      fontWeight: 650,
                      color: 'var(--text-secondary)',
                      fontSize: '0.75rem',
                      letterSpacing: '0.02em',
                    }}
                  >
                    {renderInlineFormatted(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rIdx) => (
                <tr
                  key={rIdx}
                  style={{
                    borderBottom: rIdx < block.rows.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                    background: rIdx % 2 === 1 ? 'var(--bg-secondary)' : 'transparent',
                  }}
                >
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      style={{
                        padding: '8px 12px',
                        color: 'var(--text-primary)',
                        verticalAlign: 'top',
                      }}
                    >
                      {renderInlineFormatted(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    case 'header': {
      const sizes: Record<number, { size: string; color: string; margin: string }> = {
        1: { size: '1.25rem', color: 'var(--text-primary)', margin: '16px 0 8px' },
        2: { size: '1.1rem', color: 'var(--text-primary)', margin: '14px 0 6px' },
        3: { size: '0.98rem', color: 'var(--text-primary)', margin: '12px 0 6px' },
        4: { size: '0.9rem', color: 'var(--text-secondary)', margin: '10px 0 4px' },
      };
      const conf = sizes[block.level] || sizes[3];
      return (
        <div
          key={key}
          style={{
            fontSize: conf.size,
            fontWeight: 650,
            lineHeight: 1.3,
            color: conf.color,
            margin: conf.margin,
            letterSpacing: '-0.01em',
          }}
        >
          {renderInlineFormatted(block.text)}
        </div>
      );
    }

    case 'hr':
      return (
        <div
          key={key}
          style={{
            height: '1px',
            background: 'var(--border-subtle)',
            margin: '14px 0',
          }}
        />
      );

    case 'list':
      return (
        <div key={key} style={{ margin: '8px 0', paddingLeft: '6px' }}>
          {block.items.map((item, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                marginBottom: '6px',
                fontSize: '0.86rem',
                lineHeight: 1.55,
              }}
            >
              <span style={{ color: 'var(--accent)', fontWeight: 650, flexShrink: 0, marginTop: '1px' }}>
                {block.ordered ? `${idx + 1}.` : '•'}
              </span>
              <span style={{ color: 'var(--text-primary)', flex: 1 }}>{renderInlineFormatted(item)}</span>
            </div>
          ))}
        </div>
      );

    case 'paragraph': {
      // Check if line is a prominent callout (e.g. **Status Check:...**)
      return (
        <div key={key} style={{ marginBottom: '10px' }}>
          {block.text.split('\n').map((line, lIdx) => (
            <div
              key={lIdx}
              style={{
                marginBottom: lIdx < block.text.split('\n').length - 1 ? '4px' : '0',
                color: 'var(--text-primary)',
              }}
            >
              {renderInlineFormatted(line)}
            </div>
          ))}
        </div>
      );
    }
  }
}

// ---------------------------------------------------------------------------
// Inline Formatter (Handles **bold**, *italic*, `code`, [link](url))
// ---------------------------------------------------------------------------
function renderInlineFormatted(text: string): React.ReactNode {
  if (!text) return null;

  // Regex tokens: Bold (**text**), Inline Code (`code`), Links ([text](url)), Italic (*text* or _text_)
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|_[^_]+_|\*[^*]+\*)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;

    // Bold: **text**
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={idx} style={{ color: 'var(--text-primary)', fontWeight: 650 }}>
          {part.slice(2, -2)}
        </strong>
      );
    }

    // Inline Code: `code`
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={idx}
          style={{
            background: 'var(--bg-tertiary)',
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.82em',
            padding: '2px 6px',
            borderRadius: '4px',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    // Link: [label](url)
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            color: 'var(--accent)',
            textDecoration: 'underline',
            textUnderlineOffset: '2px',
            fontWeight: 600,
          }}
        >
          {linkMatch[1]}
        </a>
      );
    }

    // Italic: *text* or _text_
    if ((part.startsWith('*') && part.endsWith('*')) || (part.startsWith('_') && part.endsWith('_'))) {
      return (
        <em key={idx} style={{ color: 'var(--text-secondary)', fontStyle: 'italic' }}>
          {part.slice(1, -1)}
        </em>
      );
    }

    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

// ---------------------------------------------------------------------------
// Interactive Code Block Component
// ---------------------------------------------------------------------------
const CodeBlock: React.FC<{ language: string; code: string }> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      style={{
        margin: '12px 0',
        borderRadius: '8px',
        border: '1px solid var(--border-subtle)',
        background: 'var(--bg-terminal)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 12px',
          borderBottom: '1px solid rgba(148, 163, 184, 0.2)',
          fontSize: '0.72rem',
          color: 'var(--text-muted)',
          fontFamily: 'var(--font-mono)',
        }}
      >
        <span>{language || 'text'}</span>
        <button
          type="button"
          className="ds-btn ds-btn--ghost ds-btn--sm"
          onClick={handleCopy}
          style={{ color: copied ? 'var(--text-on-accent)' : 'var(--text-muted)', fontWeight: 600 }}
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre
        style={{
          margin: 0,
          padding: '12px 14px',
          fontSize: '0.8rem',
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-on-accent)',
          lineHeight: 1.5,
          overflowX: 'auto',
          whiteSpace: 'pre',
        }}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
};

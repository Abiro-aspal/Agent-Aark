import { KBArticle } from '../types';

export interface RawChunk {
  chunkIndex: number;
  sectionTitle: string;
  content: string;
  commandSnippets: string[];
  category: string;
}

/**
 * Extracts CLI command blocks from markdown or plain text
 */
function extractCommandSnippets(text: string): string[] {
  const commands: string[] = [];
  
  // 1. Triple backtick code blocks
  const codeBlockRegex = /```(?:bash|sh|shell|zsh)?\s*([\s\S]*?)```/g;
  let match;
  while ((match = codeBlockRegex.exec(text)) !== null) {
    const cmd = match[1].trim();
    if (cmd) commands.push(cmd);
  }

  // 2. Lines starting with $ or common CLI utilities
  const lines = text.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (/^(\$|kubectl|curl|systemctl|journalctl|docker|git|aws|gcloud|az|dmesg|netstat|ss|top|ps)\b/i.test(trimmed)) {
      const cleanCmd = trimmed.replace(/^\$\s*/, '');
      if (!commands.includes(cleanCmd)) {
        commands.push(cleanCmd);
      }
    }
  }

  return commands;
}

/**
 * Parses markdown or text into structured SRE chunks by headings
 */
export function chunkSREDocument(
  content: string,
  title: string,
  category = 'Application Runtime'
): RawChunk[] {
  const normalized = content.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  // Match markdown headers (#, ##, ###) or step indicators
  const headingRegex = /(?:^|\n)(#{1,4}\s+[^\n]+|[A-Z\s]{3,25}:|Step\s+\d+[:\s\-\.][^\n]+)/i;
  const sections = normalized.split(headingRegex);

  const chunks: RawChunk[] = [];
  let chunkIndex = 0;

  // If document contains headings, assemble chunks by heading
  if (sections.length > 2) {
    let currentTitle = `${title} - Overview`;
    let currentBody = '';

    for (let i = 0; i < sections.length; i++) {
      const segment = sections[i].trim();
      if (!segment) continue;

      if (headingRegex.test(segment) || /^#{1,4}\s+/.test(segment)) {
        // Save previous chunk if substantial
        if (currentBody.trim().length > 30) {
          chunks.push({
            chunkIndex: chunkIndex++,
            sectionTitle: currentTitle.replace(/^#{1,4}\s+/, '').trim(),
            content: `${title} > ${currentTitle}\n${currentBody.trim()}`,
            commandSnippets: extractCommandSnippets(currentBody),
            category
          });
        }
        currentTitle = segment;
        currentBody = '';
      } else {
        currentBody += (currentBody ? '\n\n' : '') + segment;
      }
    }

    if (currentBody.trim().length > 20) {
      chunks.push({
        chunkIndex: chunkIndex++,
        sectionTitle: currentTitle.replace(/^#{1,4}\s+/, '').trim(),
        content: `${title} > ${currentTitle}\n${currentBody.trim()}`,
        commandSnippets: extractCommandSnippets(currentBody),
        category
      });
    }
  }

  // Fallback to sliding window if structured headings resulted in 0 or 1 huge chunk
  if (chunks.length === 0 || (chunks.length === 1 && normalized.length > 1200)) {
    return chunkSlidingWindow(normalized, title, category);
  }

  return chunks;
}

/**
 * Sliding window chunker for unstructured logs or long narrative text
 */
function chunkSlidingWindow(
  text: string,
  title: string,
  category: string,
  chunkSize = 800,
  overlap = 150
): RawChunk[] {
  const chunks: RawChunk[] = [];
  let start = 0;
  let chunkIndex = 0;

  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);
    const windowSlice = text.slice(start, end).trim();

    if (windowSlice) {
      chunks.push({
        chunkIndex: chunkIndex++,
        sectionTitle: `${title} (Part ${chunkIndex})`,
        content: `Document: ${title}\nCategory: ${category}\n\n${windowSlice}`,
        commandSnippets: extractCommandSnippets(windowSlice),
        category
      });
    }

    if (end >= text.length) break;
    start += (chunkSize - overlap);
  }

  return chunks;
}

/**
 * Transforms an existing built-in KBArticle into structured chunks
 */
export function chunkKBArticle(article: KBArticle): RawChunk[] {
  const chunks: RawChunk[] = [];
  let chunkIndex = 0;

  // 1. Overview & Diagnostics Chunk
  const overviewContent = `SOP ID: ${article.id}
Title: ${article.title}
Category: ${article.category}
Severity: ${article.severity}
Error Codes: ${article.errorCodes.join(', ')}
Keywords: ${article.keywords.join(', ')}
Summary: ${article.summary}
Root Cause: ${article.rootCause}
Symptoms:
${article.symptoms.map(s => `- ${s}`).join('\n')}
Escalation: ${article.escalationPath} (SLA: ${article.estimatedResolutionMinutes}m)`;

  chunks.push({
    chunkIndex: chunkIndex++,
    sectionTitle: `${article.title} - Root Cause & Symptoms`,
    content: overviewContent,
    commandSnippets: [],
    category: article.category
  });

  // 2. Individual Step Chunks (keeps commands attached to action)
  for (const step of article.steps) {
    const stepContent = `SOP: ${article.id} - ${article.title}
Step ${step.stepNumber}: ${step.title}
Action: ${step.action}
${step.command ? `Command: \`${step.command}\`` : ''}
${step.expectedOutput ? `Expected Output: ${step.expectedOutput}` : ''}
${step.warningNote ? `Warning: ${step.warningNote}` : ''}`;

    chunks.push({
      chunkIndex: chunkIndex++,
      sectionTitle: `Step ${step.stepNumber}: ${step.title}`,
      content: stepContent,
      commandSnippets: step.command ? [step.command] : [],
      category: article.category
    });
  }

  return chunks;
}

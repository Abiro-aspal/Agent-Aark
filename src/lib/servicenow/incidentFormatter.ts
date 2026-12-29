/**
 * Incident Formatter for ServiceNow ITSM
 * Enforces plain-text enterprise ticket hygiene:
 * - Plain text only: no JSON, no markdown (#, **), no emojis, no raw chat commands, no internal IDs
 * - Max 1500 chars, neutral tone like an L1 engineer wrote it, never mentions AI
 * - Fixed template for description
 * - short_description: "<Component>: <symptom>", max 100 chars, no [P1] prefix
 * - Technical details (steps, citations) formatted into work notes with "[Agent AARK]" prefix
 */

export interface IncidentFormatterInput {
  title: string;
  severity?: string;
  component?: string;
  symptoms?: string | string[];
  rootCause?: string;
  runbookId?: string;
  caller?: string;
  isUngrounded?: boolean;
  steps?: { title?: string; action?: string; command?: string }[];
  citations?: { title?: string; section?: string }[];
}

export interface FormattedIncidentPayload {
  short_description: string;
  description: string;
  technicalWorkNote?: string;
}

/**
 * Removes emojis and non-standard symbols
 */
export function stripEmojis(text: string): string {
  return text
    .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FAFF}\u{200D}]/gu, '')
    .trim();
}

/**
 * Strips markdown symbols, brackets, backticks, braces, and JSON-like fragments
 */
export function stripMarkdownAndSymbols(text: string): string {
  let cleaned = text
    .replace(/```[\s\S]*?```/g, '') // remove code blocks
    .replace(/`([^`]+)`/g, '$1')   // inline code backticks
    .replace(/\*\*([^*]+)\*\*/g, '$1') // bold
    .replace(/\*([^*]+)\*/g, '$1')   // italic
    .replace(/__([^_]+)__/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/^#+\s+/gm, '')       // headings
    .replace(/^>\s+/gm, '')        // blockquotes
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // links
    .replace(/[\[\]]/g, '')        // square brackets
    .replace(/[{}]/g, '');         // JSON braces

  // Remove AI / LLM jargon
  cleaned = cleaned
    .replace(/\b(NVIDIA|Nemotron|Nemotron-3|Ultra 550B|ChatGPT|Claude|Anthropic|Gemini|OpenAI|LLM|AI-Triaged|AI|Copilot)\b/gi, 'Platform Automation')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return stripEmojis(cleaned);
}

/**
 * Alias for stripping markdown, code blocks, JSON, emojis, and AI mentions
 */
export function sanitizePlainText(text: string): string {
  return stripMarkdownAndSymbols(text);
}

/**
 * Truncates text safely with ellipsis
 */
export function truncateText(text: string, maxLen: number): string {
  if (!text) return '';
  if (text.length <= maxLen) return text;
  return text.slice(0, Math.max(0, maxLen - 3)).trim() + '...';
}

/**
 * Ensures a one-sentence headline
 */
function toOneSentence(text: string, maxLen = 200): string {
  const stripped = stripMarkdownAndSymbols(text);
  const firstSentence = stripped.split(/(?<=[.!?])\s+/)[0] || stripped;
  if (firstSentence.length <= maxLen) return firstSentence.trim();
  return firstSentence.slice(0, maxLen - 3).trim() + '...';
}

/**
 * Masks IP addresses to last octet (10.0.1.xxx), redacts tokens/secrets,
 * strips markdown, and truncates to maxLen (default 600 chars).
 */
export function sanitizeAndMaskSymptoms(rawText: string, maxLen = 600): string {
  let cleaned = stripMarkdownAndSymbols(rawText || '');

  // 1. Mask IP addresses to last octet (e.g. 10.0.1.45 -> 10.0.1.xxx)
  cleaned = cleaned.replace(/\b(\d{1,3}\.\d{1,3}\.\d{1,3}\.)\d{1,3}\b/g, '$1xxx');

  // 2. Redact tokens, secrets, passwords
  cleaned = cleaned.replace(/nvapi-[A-Za-z0-9_-]+/g, '[REDACTED]');
  cleaned = cleaned.replace(/Bearer\s+[A-Za-z0-9._~+/-]+=*/gi, 'Bearer [REDACTED]');
  cleaned = cleaned.replace(
    /(password|passwd|secret|api_?key|token|auth_?token|client_?secret)\s*[:=]\s*["']?([^"',;\s]+)["']?/gi,
    '$1: "[REDACTED]"'
  );

  return truncateText(cleaned, maxLen);
}

/**
 * Formats symptoms into readable plain text
 */
function formatSymptoms(symptoms?: string | string[], isUngrounded?: boolean): string {
  if (!symptoms) return 'System health degradation observed in telemetry.';
  if (Array.isArray(symptoms)) {
    const list = symptoms.map((s) => isUngrounded ? sanitizeAndMaskSymptoms(s, 600) : stripMarkdownAndSymbols(s)).filter(Boolean);
    return list.length > 0 ? list.join('; ') : 'Telemetry alerts triggered.';
  }
  return isUngrounded ? sanitizeAndMaskSymptoms(symptoms, 600) : stripMarkdownAndSymbols(symptoms);
}

/**
 * Builds the compliant plain text short_description:
 * "<Component>: <symptom>", max 100 chars, no [P1] prefix.
 */
export function buildShortDescription(params: {
  component?: string;
  symptom?: string;
  title?: string;
}): string {
  let comp = stripMarkdownAndSymbols(params.component || 'Infrastructure').replace(/^\[.*?\]\s*/, '');
  let symp = stripMarkdownAndSymbols(params.symptom || params.title || 'Operational Alert').replace(/^\[.*?\]\s*/, '');

  // Strip any lingering [P1], [P2], etc.
  comp = comp.replace(/^P[1-4]\s*[-:]*\s*/i, '').trim();
  symp = symp.replace(/^P[1-4]\s*[-:]*\s*/i, '').trim();

  if (!comp) comp = 'Core System';
  if (!symp) symp = 'Incident reported';

  let combined = `${comp}: ${symp}`;
  if (combined.length > 100) {
    combined = combined.slice(0, 97).trim() + '...';
  }
  return combined;
}

/**
 * Builds the compliant plain text description according to the fixed template:
 * Issue: <one sentence>
 * Impact: <who/what is affected>
 * Observed symptoms: <from the log or user report>
 * Affected service/component: <value>
 * Probable cause: <from the matched runbook> (KB: <id>)
 * Reported via: Agent AARK on behalf of <caller>
 * Max 1500 chars, neutral tone like an L1 engineer wrote it, never mentions AI.
 */
export function buildIncidentDescription(input: IncidentFormatterInput): string {
  const component = stripMarkdownAndSymbols(input.component || 'Core Infrastructure');
  const caller = stripMarkdownAndSymbols(input.caller || 'Service Desk Operator');
  const runbookId = stripMarkdownAndSymbols(input.runbookId || 'Standard Operations');

  const issue = toOneSentence(input.title);
  const impact = `Operational degradation affecting ${component} service availability and dependent workflows.`;
  const symptoms = formatSymptoms(input.symptoms, input.isUngrounded);

  const isUngrounded = input.isUngrounded || input.rootCause?.includes('Not determined from runbooks');
  const probableCause = isUngrounded
    ? 'Not determined from runbooks; requires further investigation'
    : input.rootCause
      ? `${stripMarkdownAndSymbols(input.rootCause)} (KB: ${runbookId})`
      : `Investigating root cause per standard operational procedures (KB: ${runbookId})`;

  const lines = [
    `Issue: ${issue}`,
    `Impact: ${impact}`,
    `Observed symptoms: ${symptoms}`,
    `Affected service/component: ${component}`,
    `Probable cause: ${probableCause}`,
    `Reported via: Agent AARK on behalf of ${caller}`,
  ];

  let description = lines.join('\n');

  // Hard cap at 1500 chars
  if (description.length > 1500) {
    description = description.slice(0, 1490).trim() + '...';
  }

  return description;
}

/**
 * Formats technical details (retrieved steps, citations) into an internal work note
 * prefixed with "[Agent AARK]".
 */
export function buildTechnicalWorkNote(input: {
  runbookId?: string;
  steps?: { title?: string; action?: string; command?: string }[];
  citations?: { title?: string; section?: string }[];
}): string {
  const parts: string[] = ['[Agent AARK] Technical Runbook Diagnostic Reference:'];

  if (input.runbookId) {
    parts.push(`Reference SOP/Runbook: ${stripMarkdownAndSymbols(input.runbookId)}`);
  }

  if (input.steps && input.steps.length > 0) {
    parts.push('Recommended Remediation Steps:');
    input.steps.forEach((step, idx) => {
      const stepTitle = stripMarkdownAndSymbols(step.title || step.action || `Step ${idx + 1}`);
      const cmd = step.command ? ` [Command: ${stripMarkdownAndSymbols(step.command)}]` : '';
      parts.push(`  ${idx + 1}. ${stepTitle}${cmd}`);
    });
  }

  if (input.citations && input.citations.length > 0) {
    parts.push('Authoritative Citations:');
    input.citations.forEach((c) => {
      const title = stripMarkdownAndSymbols(c.title || 'Documentation');
      const sec = c.section ? ` - ${stripMarkdownAndSymbols(c.section)}` : '';
      parts.push(`  - ${title}${sec}`);
    });
  }

  return parts.join('\n');
}

/**
 * Master formatter producing the complete incident payload
 */
export function formatIncidentPayload(input: IncidentFormatterInput): FormattedIncidentPayload {
  const short_description = buildShortDescription({
    component: input.component,
    title: input.title,
    symptom: Array.isArray(input.symptoms) ? input.symptoms[0] : input.symptoms,
  });

  const description = buildIncidentDescription(input);
  const technicalWorkNote = buildTechnicalWorkNote({
    runbookId: input.runbookId,
    steps: input.steps,
    citations: input.citations,
  });

  return {
    short_description,
    description,
    technicalWorkNote,
  };
}

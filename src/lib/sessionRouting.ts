/**
 * Session Continuity & Topic Drift Detection for Agent AARK
 * Detects when a user inquiry is irrelevant to the currently active incident
 * session, allowing the UI to automatically spawn a fresh session.
 */

export interface ActiveIncidentRef {
  id: string;
  title: string;
  severity?: string;
  category?: string;
  rootCause?: string;
}

/**
 * Checks if a user's prompt is irrelevant to the active incident session.
 * Returns true if the query is a new incident, unrelated SRE question,
 * or targets a different record/topic.
 */
export function isIrrelevantToActiveSession(
  query: string,
  activeIncident?: ActiveIncidentRef
): boolean {
  if (!activeIncident || !query) return false;

  const q = query.toLowerCase().trim();

  // 1. Direct follow-up references & conversation continuity for the CURRENT active incident
  const continuationRegexes = [
    /\b(this|the|current)\s+([a-z0-9_-]+\s+)?(issue|incident|ticket|error|problem|outage|failure|bug|alert)\b/i,
    /\b(what\s+next|what\s+should\s+i\s+do|how\s+to\s+fix|how\s+to\s+resolve|how\s+to\s+solve)\b/i,
    /\b(run\s+step|execute\s+step|apply\s+step|remediation\s+step)\b/i,
    /\b(rollback|rollback\s+procedure|recommended\s+rollback|remediation\s+runbook)\b/i,
    /\b(create\s+(a\s+)?ticket|generate\s+(a\s+)?ticket|file\s+(an?\s+)?incident)\b/i,
    /\b(resolve|mark\s+(as\s+)?(solved|resolved)|close\s+this|ticket\s+status)\b/i,
    /\b(assign|reassign|escalate|add\s+note|work\s*note)\b/i,
    /\b(why\s+did\s+it\s+happen|tell\s+me\s+more\s+about\s+this|explain\s+this\s+cause)\b/i,
    /\b(can\s+we|should\s+we|could\s+we|what\s+if\s+we)\b/i,
  ];

  if (continuationRegexes.some((regex) => regex.test(q))) {
    return false; // Explicit follow-up or operational command for active session
  }

  // If query mentions the active ticket number or related domain terms
  if (activeIncident.id && q.includes(activeIncident.id.toLowerCase())) {
    return false;
  }

  const activeCombined = `${activeIncident.title || ''} ${activeIncident.rootCause || ''} ${activeIncident.category || ''}`.toLowerCase();

  // 2. Mentioning a completely different incident/ticket number (e.g. INC0010042 while in INC0010026)
  const ticketMatch = q.match(/\b(inc\d+|ritm\d+|sctask\d+)\b/i);
  if (ticketMatch && ticketMatch[1].toUpperCase() !== activeIncident.id.toUpperCase()) {
    return true; // Targeting a different ticket -> spawn new session
  }

  // 3. Different technology domains that are foreign to active incident
  const technologyDomains = [
    { tech: 'redis', keywords: ['redis', 'maxmemory', 'eviction', 'redis-cli', 'jedis'] },
    { tech: 'kafka', keywords: ['kafka', 'consumer lag', 'partition', 'zookeeper', 'broker'] },
    { tech: 'postgres', keywords: ['postgres', 'postgresql', 'hikaripool', 'pg_stat', 'max_connections'] },
    { tech: 'kubernetes', keywords: ['k8s', 'kubernetes', 'pod', 'deployment', 'ingress', 'crashloopbackoff', 'imagepullbackoff', 'oomkilled'] },
    { tech: 'elasticsearch', keywords: ['elasticsearch', 'es_rejected_execution_exception', 'jvm heap', 'cluster yellow'] },
    { tech: 'network_gateway', keywords: ['504 gateway timeout', '504 gateway time-out', '502 bad gateway', 'ssl handshake', 'alb', 'stripe webhook'] },
  ];

  for (const domain of technologyDomains) {
    const isDomainQuery = domain.keywords.some((kw) => q.includes(kw));
    if (isDomainQuery) {
      const isDomainInActive = domain.keywords.some((kw) => activeCombined.includes(kw)) || activeCombined.includes(domain.tech);
      if (!isDomainInActive) {
        return true; // Foreign technology domain detected -> spawn new session
      }
    }
  }

  // Domain synonym mapping (e.g. postgresql -> db, database, sql)
  if (activeCombined.includes('postgres') || activeCombined.includes('sql') || activeCombined.includes('database')) {
    if (/\b(database|db|postgres|postgresql|table|query|connection|pool|hikari|max_connections)\b/i.test(q)) {
      return false; // Domain match for active database incident
    }
  }

  const titleWords = (activeIncident.title || '')
    .toLowerCase()
    .split(/[\s\-_:/]+/)
    .filter((w) => w.length > 3 && !['with', 'from', 'that', 'this', 'then', 'into', 'over', 'service'].includes(w));
  
  const matchesTitle = titleWords.some((w) => q.includes(w));
  if (matchesTitle) {
    return false; // Related to active title
  }

  // 4. Standalone educational or generic questions ("what is 404", "explain dns", "how does redis work")
  const educationalPatterns = [
    /^what\s+is\s+(error\s+)?(\d{3}|[a-z0-9_-]{3,})/i,
    /^explain\s+[a-z0-9_-]{3,}/i,
    /^how\s+does\s+[a-z0-9_-]+\s+work/i,
    /^tell\s+me\s+about\s+[a-z0-9_-]{3,}/i,
  ];

  if (educationalPatterns.some((pattern) => pattern.test(q))) {
    return true; // Unrelated educational inquiry -> spawn new session
  }

  // 5. Error code mismatch
  const errorCodes = ['404', '403', '500', '502', '503', '504'];
  for (const code of errorCodes) {
    if (q.includes(code) && !activeCombined.includes(code)) {
      return true; // Different HTTP error code
    }
  }

  return false;
}

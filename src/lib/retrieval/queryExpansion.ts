/**
 * SRE Query Expander & Diagnostic Normalizer (HyDE / Keyword Enrichment)
 * Transforms short, noisy, or cryptic error codes and log fragments into
 * rich semantic diagnostic queries to maximize hybrid vector search recall.
 */

interface ExpansionRule {
  pattern: RegExp;
  enrichmentTerms: string[];
}

const EXPANSION_RULES: ExpansionRule[] = [
  {
    pattern: /\b(oomkilled|exit code 137|cgroup oom|out of memory)\b/gi,
    enrichmentTerms: [
      'Kubernetes Pod OOMKilled memory limit exceeded',
      'cgroup memory exhaustion JVM heap heapdump',
      'vertical pod autoscaler memory request limit crashloop',
    ],
  },
  {
    pattern: /\b(504|gateway timeout|upstream timed out)\b/gi,
    enrichmentTerms: [
      'HTTP 504 Gateway Timeout upstream proxy nginx timeout',
      'ingress controller keepalive timeout slow database query latency',
    ],
  },
  {
    pattern: /\b(502|bad gateway|connection refused|econnrefused)\b/gi,
    enrichmentTerms: [
      'HTTP 502 Bad Gateway downstream service unavailable',
      'upstream connection refused pod readiness probe failure',
    ],
  },
  {
    pattern: /\b(500|internal server error|unhandled rejection)\b/gi,
    enrichmentTerms: [
      'HTTP 500 Internal Server Error application exception',
      'stack trace crash runtime error database transaction rollback',
    ],
  },
  {
    pattern: /\b(too many connections|pool exhaustion|max_connections|pg_stat_activity)\b/gi,
    enrichmentTerms: [
      'PostgreSQL connection pool exhaustion max_connections reached',
      'PgBouncer connection leak idle in transaction database saturation',
    ],
  },
  {
    pattern: /\b(crashloopbackoff|back-off restarting failed container)\b/gi,
    enrichmentTerms: [
      'Kubernetes Pod CrashLoopBackOff container failure liveness probe',
      'application startup error missing environment variable configmap',
    ],
  },
  {
    pattern: /\b(redis|maxmemory|eviction storm|oom command not allowed)\b/gi,
    enrichmentTerms: [
      'Redis memory pressure eviction storm allkeys-lru maxmemory exceeded',
      'cache saturation memory fragmentation cluster node failover',
    ],
  },
  {
    pattern: /\b(kafka|consumer lag|rebalance storm|under replicated)\b/gi,
    enrichmentTerms: [
      'Kafka consumer group lag partition assignment rebalance storm',
      'broker disk pressure slow consumer offset commit timeout',
    ],
  },
  {
    pattern: /\b(certificate expired|ssl handshake failed|tls error)\b/gi,
    enrichmentTerms: [
      'TLS SSL certificate expiration cert-manager renew x509 handshake failure',
      'secret tls certificate renewal ingress ssl verification failed',
    ],
  },
];

/**
 * Expands an SRE query with targeted diagnostic concepts when cryptic codes are detected.
 */
export function expandSREQuery(rawQuery: string): string {
  if (!rawQuery || rawQuery.length < 3) return rawQuery;

  const addedTerms: string[] = [];
  for (const rule of EXPANSION_RULES) {
    rule.pattern.lastIndex = 0;
    if (rule.pattern.test(rawQuery)) {
      addedTerms.push(...rule.enrichmentTerms);
    }
  }

  if (addedTerms.length === 0) {
    return rawQuery;
  }

  // Combine original query with enriched SRE diagnostic context
  return `${rawQuery}\nContextual SRE Concepts: ${addedTerms.join(' ')}`;
}

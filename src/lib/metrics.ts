import { Counter, Histogram, Gauge, register } from 'prom-client';

/**
 * HTTP Request Metrics
 */
export const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.1, 0.5, 1, 2, 5, 10],
});

export const httpRequestsTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status'],
});

/**
 * Triage Metrics
 */
export const triageSuccess = new Counter({
  name: 'triage_success_total',
  help: 'Total successful triages',
  labelNames: ['severity', 'confidence_level'],
});

export const triageFailure = new Counter({
  name: 'triage_failure_total',
  help: 'Total failed triages',
  labelNames: ['error_type', 'service'],
});

export const triageDuration = new Histogram({
  name: 'triage_duration_seconds',
  help: 'Triage processing duration in seconds',
  labelNames: ['severity'],
  buckets: [0.5, 1, 2, 5, 10, 30],
});

/**
 * Vector Database Metrics
 */
export const vectorDbLatency = new Histogram({
  name: 'vector_db_latency_seconds',
  help: 'Vector DB query latency in seconds',
  labelNames: ['query_type'],
  buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5],
});

export const vectorDbErrors = new Counter({
  name: 'vector_db_errors_total',
  help: 'Total vector DB errors',
  labelNames: ['error_type'],
});

/**
 * Agent Metrics
 */
export const agentToolExecutions = new Counter({
  name: 'agent_tool_executions_total',
  help: 'Total tool executions by agent',
  labelNames: ['tool_name', 'status'],
});

export const agentIterations = new Gauge({
  name: 'agent_iterations_current',
  help: 'Current agent iteration count',
  labelNames: ['agent_id'],
});

export const agentApprovals = new Counter({
  name: 'agent_approvals_total',
  help: 'Total approval requests from agent',
  labelNames: ['tool_name', 'approved'],
});

/**
 * LLM Metrics
 */
export const llmTokensUsed = new Counter({
  name: 'llm_tokens_used_total',
  help: 'Total tokens used by LLM',
  labelNames: ['model', 'token_type'],
});

export const llmLatency = new Histogram({
  name: 'llm_latency_seconds',
  help: 'LLM response latency in seconds',
  labelNames: ['model'],
  buckets: [0.5, 1, 2, 5, 10, 30],
});

export const llmErrors = new Counter({
  name: 'llm_errors_total',
  help: 'Total LLM API errors',
  labelNames: ['error_type', 'model'],
});

/**
 * ServiceNow Integration Metrics
 */
export const serviceNowApiCalls = new Counter({
  name: 'servicenow_api_calls_total',
  help: 'Total ServiceNow API calls',
  labelNames: ['endpoint', 'status'],
});

export const serviceNowLatency = new Histogram({
  name: 'servicenow_latency_seconds',
  help: 'ServiceNow API latency in seconds',
  labelNames: ['endpoint'],
  buckets: [0.1, 0.5, 1, 2, 5],
});

export const serviceNowErrors = new Counter({
  name: 'servicenow_errors_total',
  help: 'Total ServiceNow API errors',
  labelNames: ['error_code', 'endpoint'],
});

/**
 * Circuit Breaker Metrics
 */
export const circuitBreakerState = new Gauge({
  name: 'circuit_breaker_state',
  help: 'Circuit breaker state (0=CLOSED, 1=OPEN, 2=HALF_OPEN)',
  labelNames: ['service'],
});

export const circuitBreakerTrips = new Counter({
  name: 'circuit_breaker_trips_total',
  help: 'Total circuit breaker trips',
  labelNames: ['service'],
});

/**
 * Cache Metrics
 */
export const cacheHits = new Counter({
  name: 'cache_hits_total',
  help: 'Total cache hits',
  labelNames: ['cache_type'],
});

export const cacheMisses = new Counter({
  name: 'cache_misses_total',
  help: 'Total cache misses',
  labelNames: ['cache_type'],
});

export const cacheSize = new Gauge({
  name: 'cache_size_bytes',
  help: 'Current cache size in bytes',
  labelNames: ['cache_type'],
});

/**
 * Application Health Metrics
 */
export const appUptime = new Gauge({
  name: 'app_uptime_seconds',
  help: 'Application uptime in seconds',
});

export const appMemoryUsage = new Gauge({
  name: 'app_memory_usage_bytes',
  help: 'Application memory usage in bytes',
  labelNames: ['type'], // 'heap' or 'external'
});

/**
 * Metrics endpoint handler
 */
export async function getMetrics() {
  return await register.metrics();
}

/**
 * Get metrics content type
 */
export function getMetricsContentType() {
  return register.contentType;
}

/**
 * Records outcome metrics for a single triage request.
 * Call once per request after the triage result is known.
 */
export function recordTriageMetrics(params: {
  severity?: string;
  confidenceLevel?: string;
  durationSeconds: number;
  success: boolean;
  errorType?: string;
}): void {
  const { severity = 'unknown', confidenceLevel = 'unknown', durationSeconds, success, errorType } = params;

  if (success) {
    triageSuccess.inc({ severity, confidence_level: confidenceLevel });
  } else {
    triageFailure.inc({ error_type: errorType || 'unknown', service: 'triage' });
  }
  triageDuration.observe({ severity }, durationSeconds);
}

/**
 * Timer utility for histogram metrics
 */
export function startTimer(histogram: Histogram) {
  const start = Date.now();
  return (labels?: Record<string, string | number>) => {
    const duration = (Date.now() - start) / 1000; // Convert to seconds
    if (labels) {
      histogram.observe(labels, duration);
    } else {
      histogram.observe(duration);
    }
  };
}

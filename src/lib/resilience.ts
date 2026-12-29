/**
 * Resilience & Circuit Breaker Engine for Agent AARK
 * Provides exponential backoff with jitter, retry mechanisms,
 * and circuit-breaking state protection for external APIs.
 */

export interface RetryOptions {
  maxRetries?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  backoffFactor?: number;
  retryableStatuses?: number[];
}

export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export interface CircuitBreakerConfig {
  failureThreshold?: number; // Failures before opening circuit
  resetTimeoutMs?: number;   // Time to wait before half-open attempt
  serviceName: string;
}

export class CircuitBreaker {
  private state: CircuitState = 'CLOSED';
  private failureCount = 0;
  private lastFailureTime = 0;
  private readonly failureThreshold: number;
  private readonly resetTimeoutMs: number;
  public readonly serviceName: string;

  constructor(config: CircuitBreakerConfig) {
    this.serviceName = config.serviceName;
    this.failureThreshold = config.failureThreshold || 5;
    this.resetTimeoutMs = config.resetTimeoutMs || 30000; // 30s
  }

  public getState(): CircuitState {
    if (this.state === 'OPEN') {
      const now = Date.now();
      if (now - this.lastFailureTime > this.resetTimeoutMs) {
        this.state = 'HALF_OPEN';
      }
    }
    return this.state;
  }

  public recordSuccess(): void {
    this.failureCount = 0;
    this.state = 'CLOSED';
  }

  public recordFailure(): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();
    if (this.failureCount >= this.failureThreshold) {
      this.state = 'OPEN';
      console.warn(`[CircuitBreaker] Circuit OPENED for ${this.serviceName}. Failure count: ${this.failureCount}`);
    }
  }

  public async execute<T>(fn: () => Promise<T>, fallback?: () => Promise<T>): Promise<T> {
    const currentState = this.getState();
    if (currentState === 'OPEN') {
      if (fallback) {
        return fallback();
      }
      throw new Error(`[CircuitBreaker] Circuit is OPEN for ${this.serviceName}. Request blocked.`);
    }

    try {
      const result = await fn();
      this.recordSuccess();
      return result;
    } catch (err) {
      this.recordFailure();
      if (fallback) {
        return fallback();
      }
      throw err;
    }
  }
}

// Global Circuit Breakers for core dependencies
export const serviceNowCircuitBreaker = new CircuitBreaker({ serviceName: 'ServiceNow_API', failureThreshold: 4, resetTimeoutMs: 20000 });
export const nvidiaCircuitBreaker = new CircuitBreaker({ serviceName: 'NVIDIA_Nemotron_API', failureThreshold: 3, resetTimeoutMs: 15000 });
export const supabaseCircuitBreaker = new CircuitBreaker({ serviceName: 'Supabase_pgvector', failureThreshold: 3, resetTimeoutMs: 15000 });

/**
 * Executes an async function with exponential backoff and randomized full jitter.
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxRetries = 3,
    initialDelayMs = 300,
    maxDelayMs = 4000,
    backoffFactor = 2,
    retryableStatuses = [408, 429, 500, 502, 503, 504],
  } = options;

  let attempt = 0;
  let delay = initialDelayMs;

  while (attempt <= maxRetries) {
    try {
      return await fn();
    } catch (error: any) {
      attempt++;
      if (attempt > maxRetries) {
        throw error;
      }

      // Check HTTP status if present
      const status = error?.status || error?.statusCode || error?.response?.status;
      if (status && !retryableStatuses.includes(status)) {
        throw error; // Non-retryable (e.g. 400 Bad Request, 401 Unauthorized)
      }

      // Full Jitter formula: sleep = rand(0, min(maxDelay, delay * backoffFactor^attempt))
      const jitterDelay = Math.floor(Math.random() * Math.min(maxDelayMs, delay * Math.pow(backoffFactor, attempt - 1)));
      await new Promise((resolve) => setTimeout(resolve, jitterDelay));
    }
  }

  throw new Error(`Exceeded max retries (${maxRetries})`);
}

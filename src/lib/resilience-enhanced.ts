import { getLogger } from './logger';

const logger = getLogger('resilience');

/**
 * Circuit breaker states
 */
export enum CircuitState {
  CLOSED = 'CLOSED',      // Normal operation
  OPEN = 'OPEN',          // Failing, reject requests
  HALF_OPEN = 'HALF_OPEN' // Testing if recovered
}

/**
 * Circuit breaker configuration
 */
export interface CircuitBreakerConfig {
  failureThreshold?: number;      // Failures before opening (default: 5)
  successThreshold?: number;      // Successes before closing (default: 2)
  timeout?: number;               // Time before attempting recovery in ms (default: 60000)
  resetTimeout?: number;          // Exponential backoff multiplier (default: 2)
  maxResetTimeout?: number;       // Maximum backoff time in ms (default: 600000 = 10min)
}

/**
 * Retry configuration
 */
export interface RetryConfig {
  maxAttempts?: number;           // Maximum retry attempts (default: 3)
  initialDelayMs?: number;        // Initial backoff delay in ms (default: 100)
  maxDelayMs?: number;            // Maximum backoff delay in ms (default: 30000)
  backoffMultiplier?: number;     // Exponential backoff multiplier (default: 2)
  jitterFactor?: number;          // Add randomness to backoff (default: 0.1)
  retryableStatusCodes?: number[]; // HTTP status codes to retry (default: [408, 429, 500, 502, 503, 504])
}

/**
 * Circuit breaker implementation
 */
export class CircuitBreaker {
  private state: CircuitState = CircuitState.CLOSED;
  private failureCount = 0;
  private successCount = 0;
  private lastFailureTime = 0;
  private resetTimeout: number;
  private currentResetTimeout: number;
  
  constructor(
    private name: string,
    private config: CircuitBreakerConfig = {}
  ) {
    this.resetTimeout = config.timeout || 60000;
    this.currentResetTimeout = this.resetTimeout;
  }

  /**
   * Check if request should be allowed
   */
  canExecute(): boolean {
    if (this.state === CircuitState.CLOSED) {
      return true;
    }

    if (this.state === CircuitState.OPEN) {
      const timeSinceLastFailure = Date.now() - this.lastFailureTime;
      if (timeSinceLastFailure >= this.currentResetTimeout) {
        logger.info({
          msg: 'Circuit breaker transitioning to HALF_OPEN',
          service: this.name,
          timeSinceLastFailure
        });
        this.state = CircuitState.HALF_OPEN;
        this.successCount = 0;
        return true;
      }
      return false;
    }

    return this.state === CircuitState.HALF_OPEN;
  }

  /**
   * Record successful operation
   */
  recordSuccess(): void {
    this.failureCount = 0;

    if (this.state === CircuitState.HALF_OPEN) {
      this.successCount++;
      const threshold = this.config.successThreshold || 2;
      
      if (this.successCount >= threshold) {
        logger.info({
          msg: 'Circuit breaker recovered, transitioning to CLOSED',
          service: this.name,
          successCount: this.successCount
        });
        this.state = CircuitState.CLOSED;
        this.currentResetTimeout = this.resetTimeout;
        this.successCount = 0;
      }
    }
  }

  /**
   * Record failed operation
   */
  recordFailure(): void {
    this.lastFailureTime = Date.now();
    this.failureCount++;
    const threshold = this.config.failureThreshold || 5;

    if (this.failureCount >= threshold && this.state === CircuitState.CLOSED) {
      logger.warn({
        msg: 'Circuit breaker opened due to failures',
        service: this.name,
        failureCount: this.failureCount,
        threshold
      });
      this.state = CircuitState.OPEN;
      this.currentResetTimeout = Math.min(
        this.currentResetTimeout * (this.config.resetTimeout || 2),
        this.config.maxResetTimeout || 600000
      );
    }

    if (this.state === CircuitState.HALF_OPEN) {
      logger.warn({
        msg: 'Circuit breaker re-opened, recovery failed',
        service: this.name
      });
      this.state = CircuitState.OPEN;
    }
  }

  getState(): CircuitState {
    return this.state;
  }
}

/**
 * Global circuit breaker registry
 */
const circuitBreakers = new Map<string, CircuitBreaker>();

export function getCircuitBreaker(
  name: string,
  config: CircuitBreakerConfig = {}
): CircuitBreaker {
  if (!circuitBreakers.has(name)) {
    circuitBreakers.set(name, new CircuitBreaker(name, config));
  }
  return circuitBreakers.get(name)!;
}

/**
 * Calculate exponential backoff with jitter
 */
function calculateBackoff(
  attempt: number,
  config: RetryConfig
): number {
  const initialDelay = config.initialDelayMs || 100;
  const maxDelay = config.maxDelayMs || 30000;
  const multiplier = config.backoffMultiplier || 2;
  const jitterFactor = config.jitterFactor || 0.1;

  const exponentialDelay = Math.min(
    initialDelay * Math.pow(multiplier, attempt - 1),
    maxDelay
  );

  const jitter = exponentialDelay * jitterFactor * Math.random();
  return exponentialDelay + jitter;
}

/**
 * Determine if status code is retryable
 */
function isRetryableStatus(
  statusCode: number,
  config: RetryConfig
): boolean {
  const retryableCodes = config.retryableStatusCodes || [
    408, 429, 500, 502, 503, 504
  ];
  return retryableCodes.includes(statusCode);
}

/**
 * Retry logic with exponential backoff
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  operationName: string,
  config: RetryConfig = {}
): Promise<T> {
  const maxAttempts = config.maxAttempts || 3;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      logger.debug({
        msg: 'Attempting operation',
        operation: operationName,
        attempt,
        maxAttempts
      });

      const result = await fn();
      
      if (attempt > 1) {
        logger.info({
          msg: 'Operation succeeded after retries',
          operation: operationName,
          attempt
        });
      }
      
      return result;
    } catch (error) {
      lastError = error as Error;
      
      const shouldRetry = attempt < maxAttempts;
      const statusCode = (error as any)?.statusCode;
      const isRetryable = statusCode ? isRetryableStatus(statusCode, config) : true;

      if (shouldRetry && isRetryable) {
        const backoffMs = calculateBackoff(attempt, config);
        
        logger.warn({
          msg: 'Operation failed, retrying with backoff',
          operation: operationName,
          attempt,
          maxAttempts,
          backoffMs,
          error: lastError.message,
          statusCode
        });

        await new Promise(resolve => setTimeout(resolve, backoffMs));
      } else {
        logger.error({
          msg: 'Operation failed, exhausted retries',
          operation: operationName,
          attempt,
          maxAttempts,
          isRetryable,
          error: lastError.message,
          statusCode
        });

        throw lastError;
      }
    }
  }

  throw lastError || new Error(`${operationName} failed after ${maxAttempts} attempts`);
}

/**
 * Combined retry + circuit breaker wrapper
 */
export async function withResilience<T>(
  fn: () => Promise<T>,
  operationName: string,
  circuitBreakerName?: string,
  retryConfig?: RetryConfig,
  cbConfig?: CircuitBreakerConfig
): Promise<T> {
  const circuitBreaker = circuitBreakerName
    ? getCircuitBreaker(circuitBreakerName, cbConfig)
    : null;

  if (circuitBreaker && !circuitBreaker.canExecute()) {
    const state = circuitBreaker.getState();
    logger.error({
      msg: 'Circuit breaker is open, rejecting request',
      operation: operationName,
      circuitBreaker: circuitBreakerName,
      state
    });
    throw new Error(
      `Circuit breaker open for ${circuitBreakerName} (state: ${state})`
    );
  }

  try {
    const result = await withRetry(fn, operationName, retryConfig);
    circuitBreaker?.recordSuccess();
    return result;
  } catch (error) {
    circuitBreaker?.recordFailure();
    throw error;
  }
}

/**
 * Timeout wrapper
 */
export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  operationName: string
): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(
        () => reject(new Error(`${operationName} timed out after ${timeoutMs}ms`)),
        timeoutMs
      )
    )
  ]);
}

/**
 * Bulkhead pattern: limit concurrent operations
 */
export class Bulkhead {
  private activeCount = 0;
  private waitingQueue: Array<(value?: unknown) => void> = [];

  constructor(
    private name: string,
    private maxConcurrent: number = 10
  ) {}

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    while (this.activeCount >= this.maxConcurrent) {
      await new Promise(resolve => this.waitingQueue.push(resolve));
    }

    this.activeCount++;

    try {
      logger.debug({
        msg: 'Bulkhead executing',
        bulkhead: this.name,
        activeCount: this.activeCount,
        maxConcurrent: this.maxConcurrent
      });

      return await fn();
    } finally {
      this.activeCount--;
      const next = this.waitingQueue.shift();
      if (next) next();
    }
  }

  getMetrics() {
    return {
      activeCount: this.activeCount,
      maxConcurrent: this.maxConcurrent,
      queueLength: this.waitingQueue.length
    };
  }
}

/**
 * Global bulkhead registry
 */
const bulkheads = new Map<string, Bulkhead>();

export function getBulkhead(
  name: string,
  maxConcurrent: number = 10
): Bulkhead {
  if (!bulkheads.has(name)) {
    bulkheads.set(name, new Bulkhead(name, maxConcurrent));
  }
  return bulkheads.get(name)!;
}

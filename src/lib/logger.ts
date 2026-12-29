import pino from 'pino';
import { v4 as uuidv4 } from 'uuid';

const isDev = process.env.NODE_ENV === 'development';

// Base logger configuration
export const baseLogger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: isDev
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          singleLine: false,
        },
      }
    : undefined,
  formatters: {
    level: (label) => {
      return { level: label.toUpperCase() };
    },
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});

export interface LogContext {
  requestId: string;
  userId?: string;
  incidentId?: string;
  sessionId?: string;
  method?: string;
  path?: string;
  [key: string]: any;
}

// Thread-local context storage (simulated with a map keyed by request ID)
let requestContextMap: Map<string, LogContext> = new Map();

export function createRequestLogger(context: Partial<LogContext>): typeof baseLogger {
  const requestId = context.requestId || uuidv4();
  const logContext: LogContext = {
    requestId,
    ...context,
  };

  requestContextMap.set(requestId, logContext);

  // Auto-cleanup after 1 hour
  setTimeout(() => {
    requestContextMap.delete(requestId);
  }, 60 * 60 * 1000);

  return baseLogger.child(logContext);
}

export function getLogger(requestId?: string): typeof baseLogger {
  if (requestId && requestContextMap.has(requestId)) {
    const ctx = requestContextMap.get(requestId)!;
    return baseLogger.child(ctx);
  }
  return baseLogger;
}

export function clearRequestContext(requestId: string): void {
  requestContextMap.delete(requestId);
}

export async function withContext<T>(
  context: Partial<LogContext>,
  fn: () => Promise<T>
): Promise<T> {
  const requestId = context.requestId || uuidv4();
  const logger = createRequestLogger({ ...context, requestId });

  try {
    logger.info('Context started');
    return await fn();
  } catch (error) {
    logger.error({ error: error instanceof Error ? error.message : String(error) }, 'Context error');
    throw error;
  } finally {
    clearRequestContext(requestId);
    logger.info('Context ended');
  }
}

// Export configured logger
export default baseLogger;

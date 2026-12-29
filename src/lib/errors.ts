import { NextResponse } from 'next/server';
import { getLogger } from './logger';

/**
 * Custom application error class with context
 */
export class AppError extends Error {
  constructor(
    public code: string,
    public message: string,
    public statusCode: number = 500,
    public context?: Record<string, any>
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON() {
    return {
      error: {
        code: this.code,
        message: this.message,
        ...(this.context && { context: this.context }),
      },
    };
  }
}

/**
 * Validation error (400)
 */
export class ValidationError extends AppError {
  constructor(message: string, context?: Record<string, any>) {
    super('VALIDATION_ERROR', message, 400, context);
  }
}

/**
 * Authentication error (401)
 */
export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required', context?: Record<string, any>) {
    super('AUTHENTICATION_ERROR', message, 401, context);
  }
}

/**
 * Authorization error (403)
 */
export class AuthorizationError extends AppError {
  constructor(message: string = 'Access denied', context?: Record<string, any>) {
    super('AUTHORIZATION_ERROR', message, 403, context);
  }
}

/**
 * Not found error (404)
 */
export class NotFoundError extends AppError {
  constructor(resource: string, context?: Record<string, any>) {
    super('NOT_FOUND', `${resource} not found`, 404, context);
  }
}

/**
 * Conflict error (409)
 */
export class ConflictError extends AppError {
  constructor(message: string, context?: Record<string, any>) {
    super('CONFLICT', message, 409, context);
  }
}

/**
 * Rate limit error (429)
 */
export class RateLimitError extends AppError {
  constructor(message: string = 'Too many requests', context?: Record<string, any>) {
    super('RATE_LIMIT_EXCEEDED', message, 429, context);
  }
}

/**
 * Service unavailable error (503)
 */
export class ServiceUnavailableError extends AppError {
  constructor(serviceName: string, context?: Record<string, any>) {
    super('SERVICE_UNAVAILABLE', `${serviceName} is temporarily unavailable`, 503, context);
  }
}

/**
 * Timeout error (504)
 */
export class TimeoutError extends AppError {
  constructor(serviceName: string, timeoutMs: number, context?: Record<string, any>) {
    super(
      'REQUEST_TIMEOUT',
      `Request to ${serviceName} timed out after ${timeoutMs}ms`,
      504,
      context
    );
  }
}

/**
 * Internal server error (500)
 */
export class InternalServerError extends AppError {
  constructor(message: string = 'Internal server error', context?: Record<string, any>) {
    super('INTERNAL_SERVER_ERROR', message, 500, context);
  }
}

/**
 * Global error handler for Next.js API routes
 */
export function handleError(error: unknown) {
  const logger = getLogger();

  if (error instanceof AppError) {
    logger.warn(
      {
        code: error.code,
        statusCode: error.statusCode,
        context: error.context,
      },
      error.message
    );

    return NextResponse.json(error.toJSON(), { status: error.statusCode });
  }

  if (error instanceof SyntaxError) {
    logger.warn({ error: error.message }, 'Syntax error in request');
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_REQUEST',
          message: 'Invalid request format',
        },
      },
      { status: 400 }
    );
  }

  // Unknown error
  logger.error(
    {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    },
    'Unexpected error'
  );

  return NextResponse.json(
    {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Internal server error',
      },
    },
    { status: 500 }
  );
}

/**
 * Decorator for API route error handling
 */
export function withErrorHandling(
  handler: (request: any) => Promise<NextResponse>
) {
  return async (request: any) => {
    try {
      return await handler(request);
    } catch (error) {
      return handleError(error);
    }
  };
}

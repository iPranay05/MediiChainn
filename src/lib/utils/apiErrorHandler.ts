// API Error Handling Middleware - Centralized error handling for API routes
import { NextResponse } from 'next/server';
import { logger } from './logger';

export class APIError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public code?: string,
    public details?: any
  ) {
    super(message);
    this.name = 'APIError';
  }
}

export interface ErrorResponse {
  error: {
    message: string;
    code?: string;
    statusCode: number;
    details?: any;
    requestId?: string;
    timestamp: string;
  };
}

/**
 * Handle API errors and return appropriate response
 */
export function handleAPIError(
  error: unknown,
  requestId?: string
): NextResponse<ErrorResponse> {
  const timestamp = new Date().toISOString();

  // Handle known API errors
  if (error instanceof APIError) {
    logger.error(
      `API Error: ${error.message}`,
      error,
      {
        statusCode: error.statusCode,
        code: error.code,
        details: error.details,
      },
      { requestId }
    );

    return NextResponse.json(
      {
        error: {
          message: error.message,
          code: error.code,
          statusCode: error.statusCode,
          details: error.details,
          requestId,
          timestamp,
        },
      },
      { status: error.statusCode }
    );
  }

  // Handle standard errors
  if (error instanceof Error) {
    logger.error(
      `Unhandled Error: ${error.message}`,
      error,
      {},
      { requestId }
    );

    // Don't expose internal error details in production
    const message = process.env.NODE_ENV === 'production'
      ? 'An internal server error occurred'
      : error.message;

    return NextResponse.json(
      {
        error: {
          message,
          statusCode: 500,
          requestId,
          timestamp,
        },
      },
      { status: 500 }
    );
  }

  // Handle unknown errors
  logger.error(
    'Unknown error occurred',
    new Error(String(error)),
    { originalError: error },
    { requestId }
  );

  return NextResponse.json(
    {
      error: {
        message: 'An unexpected error occurred',
        statusCode: 500,
        requestId,
        timestamp,
      },
    },
    { status: 500 }
  );
}

/**
 * Async error handler wrapper for API routes
 */
export function asyncHandler<T extends any[], R>(
  fn: (...args: T) => Promise<R>
): (...args: T) => Promise<R> {
  return async (...args: T): Promise<R> => {
    try {
      return await fn(...args);
    } catch (error) {
      throw error; // Re-throw to be caught by handleAPIError
    }
  };
}

/**
 * Validation error
 */
export class ValidationError extends APIError {
  constructor(message: string, details?: any) {
    super(400, message, 'VALIDATION_ERROR', details);
    this.name = 'ValidationError';
  }
}

/**
 * Authentication error
 */
export class AuthenticationError extends APIError {
  constructor(message: string = 'Authentication required') {
    super(401, message, 'AUTHENTICATION_ERROR');
    this.name = 'AuthenticationError';
  }
}

/**
 * Authorization error
 */
export class AuthorizationError extends APIError {
  constructor(message: string = 'Insufficient permissions') {
    super(403, message, 'AUTHORIZATION_ERROR');
    this.name = 'AuthorizationError';
  }
}

/**
 * Not found error
 */
export class NotFoundError extends APIError {
  constructor(resource: string) {
    super(404, `${resource} not found`, 'NOT_FOUND');
    this.name = 'NotFoundError';
  }
}

/**
 * Rate limit error
 */
export class RateLimitError extends APIError {
  constructor(retryAfter?: number) {
    super(
      429,
      'Too many requests. Please try again later.',
      'RATE_LIMIT_EXCEEDED',
      { retryAfter }
    );
    this.name = 'RateLimitError';
  }
}

/**
 * External service error
 */
export class ExternalServiceError extends APIError {
  constructor(service: string, message?: string) {
    super(
      502,
      message || `External service ${service} is unavailable`,
      'EXTERNAL_SERVICE_ERROR',
      { service }
    );
    this.name = 'ExternalServiceError';
  }
}

/**
 * Timeout error
 */
export class TimeoutError extends APIError {
  constructor(operation: string) {
    super(
      504,
      `Operation ${operation} timed out`,
      'TIMEOUT_ERROR',
      { operation }
    );
    this.name = 'TimeoutError';
  }
}

/**
 * User-friendly error messages
 */
export const ERROR_MESSAGES = {
  INTERNAL_ERROR: 'An internal error occurred. Please try again later.',
  VALIDATION_ERROR: 'The provided data is invalid. Please check your input.',
  AUTHENTICATION_ERROR: 'Please log in to access this resource.',
  AUTHORIZATION_ERROR: 'You do not have permission to access this resource.',
  NOT_FOUND: 'The requested resource was not found.',
  RATE_LIMIT: 'Too many requests. Please slow down and try again later.',
  EXTERNAL_SERVICE: 'An external service is temporarily unavailable. Please try again later.',
  TIMEOUT: 'The operation took too long to complete. Please try again.',
  NETWORK_ERROR: 'A network error occurred. Please check your connection.',
  INVALID_INPUT: 'Invalid input provided. Please check your data.',
  DATABASE_ERROR: 'A database error occurred. Please try again later.',
  AI_SERVICE_ERROR: 'The AI service is temporarily unavailable. Please try again later.',
  PREDICTION_ERROR: 'Failed to generate prediction. Please try again later.',
  NOTIFICATION_ERROR: 'Failed to send notification. Please try again later.',
};

/**
 * Get user-friendly error message
 */
export function getUserFriendlyMessage(error: unknown): string {
  if (error instanceof APIError) {
    return error.message;
  }

  if (error instanceof Error) {
    // Map common error patterns to user-friendly messages
    if (error.message.includes('network')) {
      return ERROR_MESSAGES.NETWORK_ERROR;
    }
    if (error.message.includes('timeout')) {
      return ERROR_MESSAGES.TIMEOUT;
    }
    if (error.message.includes('database')) {
      return ERROR_MESSAGES.DATABASE_ERROR;
    }
    if (error.message.includes('validation')) {
      return ERROR_MESSAGES.VALIDATION_ERROR;
    }
  }

  return ERROR_MESSAGES.INTERNAL_ERROR;
}

/**
 * Retry with exponential backoff
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  initialDelay: number = 1000
): Promise<T> {
  let lastError: Error;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      
      if (attempt < maxRetries - 1) {
        const delay = initialDelay * Math.pow(2, attempt);
        logger.warn(
          `Retry attempt ${attempt + 1}/${maxRetries} after ${delay}ms`,
          { error: lastError.message }
        );
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError!;
}

/**
 * Timeout wrapper for async operations
 */
export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  operation: string
): Promise<T> {
  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => {
      reject(new TimeoutError(operation));
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]);
}

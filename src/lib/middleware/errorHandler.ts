import { NextResponse } from 'next/server';

/**
 * Custom API Error class
 */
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

/**
 * Error response format
 */
interface ErrorResponse {
  error: {
    message: string;
    code?: string;
    statusCode: number;
    details?: any;
    timestamp: string;
  };
}

/**
 * Format error for API response
 */
export function formatErrorResponse(error: unknown): ErrorResponse {
  const timestamp = new Date().toISOString();

  // Handle APIError
  if (error instanceof APIError) {
    return {
      error: {
        message: error.message,
        code: error.code,
        statusCode: error.statusCode,
        details: error.details,
        timestamp,
      },
    };
  }

  // Handle standard Error
  if (error instanceof Error) {
    return {
      error: {
        message: error.message,
        statusCode: 500,
        timestamp,
      },
    };
  }

  // Handle unknown errors
  return {
    error: {
      message: 'An unexpected error occurred',
      statusCode: 500,
      timestamp,
    },
  };
}

/**
 * API Error Handler wrapper for route handlers
 */
export function withErrorHandler<T extends any[], R>(
  handler: (...args: T) => Promise<R>
) {
  return async (...args: T): Promise<R | NextResponse> => {
    try {
      return await handler(...args);
    } catch (error) {
      console.error('API Error:', error);
      
      const errorResponse = formatErrorResponse(error);
      const statusCode = errorResponse.error.statusCode;

      return NextResponse.json(errorResponse, { status: statusCode });
    }
  };
}

/**
 * Common error creators
 */
export const Errors = {
  badRequest: (message: string, details?: any) =>
    new APIError(400, message, 'BAD_REQUEST', details),
  
  unauthorized: (message: string = 'Unauthorized') =>
    new APIError(401, message, 'UNAUTHORIZED'),
  
  forbidden: (message: string = 'Forbidden') =>
    new APIError(403, message, 'FORBIDDEN'),
  
  notFound: (resource: string = 'Resource') =>
    new APIError(404, `${resource} not found`, 'NOT_FOUND'),
  
  conflict: (message: string) =>
    new APIError(409, message, 'CONFLICT'),
  
  validationError: (message: string, details?: any) =>
    new APIError(422, message, 'VALIDATION_ERROR', details),
  
  internalError: (message: string = 'Internal server error') =>
    new APIError(500, message, 'INTERNAL_ERROR'),
  
  serviceUnavailable: (service: string) =>
    new APIError(503, `${service} is currently unavailable`, 'SERVICE_UNAVAILABLE'),
  
  rateLimitExceeded: (message: string = 'Rate limit exceeded') =>
    new APIError(429, message, 'RATE_LIMIT_EXCEEDED'),
};

/**
 * User-friendly error messages
 */
export function getUserFriendlyMessage(error: unknown): string {
  if (error instanceof APIError) {
    switch (error.code) {
      case 'UNAUTHORIZED':
        return 'Please log in to continue';
      case 'FORBIDDEN':
        return 'You do not have permission to perform this action';
      case 'NOT_FOUND':
        return 'The requested resource was not found';
      case 'VALIDATION_ERROR':
        return 'Please check your input and try again';
      case 'SERVICE_UNAVAILABLE':
        return 'This service is temporarily unavailable. Please try again later';
      case 'RATE_LIMIT_EXCEEDED':
        return 'Too many requests. Please wait a moment and try again';
      default:
        return error.message;
    }
  }

  return 'Something went wrong. Please try again';
}

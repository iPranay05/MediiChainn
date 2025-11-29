import { NextRequest, NextResponse } from 'next/server';
import { logger } from '../utils/logger';
import { monitoring } from '../utils/monitoring';
import { withErrorHandler } from './errorHandler';

/**
 * API Middleware for logging and monitoring
 */
export function withAPIMiddleware<T extends any[]>(
  handler: (...args: T) => Promise<NextResponse>
) {
  return withErrorHandler(async (...args: T): Promise<NextResponse> => {
    const request = args[0] as NextRequest;
    const startTime = Date.now();
    
    // Generate request ID
    const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Extract metadata
    const method = request.method;
    const path = request.nextUrl.pathname;
    
    // Log request
    logger.logApiRequest(method, path, 0, 0, { requestId });
    
    try {
      // Execute handler
      const response = await handler(...args);
      
      // Calculate duration
      const duration = Date.now() - startTime;
      const statusCode = response.status;
      
      // Log response
      logger.logApiResponse(method, path, statusCode, duration, { requestId });
      
      // Record metrics
      monitoring.recordAPIResponseTime(method, path, statusCode, duration);
      
      // Add request ID to response headers
      response.headers.set('X-Request-ID', requestId);
      
      return response;
    } catch (error) {
      // Calculate duration
      const duration = Date.now() - startTime;
      
      // Log error
      logger.error(
        `API Error: ${method} ${path}`,
        error instanceof Error ? error : new Error(String(error)),
        { method, path, duration },
        { requestId }
      );
      
      // Record error metric
      monitoring.recordAPIResponseTime(method, path, 500, duration);
      
      throw error;
    }
  });
}

/**
 * Rate limiting middleware
 */
interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

export function withRateLimit(config: RateLimitConfig) {
  return function <T extends any[]>(
    handler: (...args: T) => Promise<NextResponse>
  ) {
    return async (...args: T): Promise<NextResponse> => {
      const request = args[0] as NextRequest;
      
      // Get client identifier (IP or user ID)
      const clientId = request.headers.get('x-forwarded-for') || 
                       request.headers.get('x-real-ip') || 
                       'unknown';
      
      const now = Date.now();
      const limitData = rateLimitStore.get(clientId);
      
      if (limitData) {
        if (now < limitData.resetTime) {
          // Within rate limit window
          if (limitData.count >= config.maxRequests) {
            // Rate limit exceeded
            logger.warn(
              'Rate limit exceeded',
              { clientId, count: limitData.count, maxRequests: config.maxRequests }
            );
            
            return NextResponse.json(
              {
                error: {
                  message: 'Rate limit exceeded',
                  code: 'RATE_LIMIT_EXCEEDED',
                  statusCode: 429,
                  retryAfter: Math.ceil((limitData.resetTime - now) / 1000),
                },
              },
              { 
                status: 429,
                headers: {
                  'X-RateLimit-Limit': config.maxRequests.toString(),
                  'X-RateLimit-Remaining': '0',
                  'X-RateLimit-Reset': limitData.resetTime.toString(),
                  'Retry-After': Math.ceil((limitData.resetTime - now) / 1000).toString(),
                },
              }
            );
          }
          
          // Increment count
          limitData.count++;
        } else {
          // Reset window
          rateLimitStore.set(clientId, {
            count: 1,
            resetTime: now + config.windowMs,
          });
        }
      } else {
        // First request
        rateLimitStore.set(clientId, {
          count: 1,
          resetTime: now + config.windowMs,
        });
      }
      
      // Execute handler
      const response = await handler(...args);
      
      // Add rate limit headers
      const currentLimit = rateLimitStore.get(clientId)!;
      response.headers.set('X-RateLimit-Limit', config.maxRequests.toString());
      response.headers.set('X-RateLimit-Remaining', (config.maxRequests - currentLimit.count).toString());
      response.headers.set('X-RateLimit-Reset', currentLimit.resetTime.toString());
      
      return response;
    };
  };
}

/**
 * Input validation middleware
 */
export function withValidation<T extends any[]>(
  validator: (request: NextRequest) => Promise<void> | void
) {
  return function (
    handler: (...args: T) => Promise<NextResponse>
  ) {
    return async (...args: T): Promise<NextResponse> => {
      const request = args[0] as NextRequest;
      
      try {
        await validator(request);
      } catch (error) {
        logger.warn(
          'Validation failed',
          { error: error instanceof Error ? error.message : String(error) }
        );
        
        return NextResponse.json(
          {
            error: {
              message: error instanceof Error ? error.message : 'Validation failed',
              code: 'VALIDATION_ERROR',
              statusCode: 422,
            },
          },
          { status: 422 }
        );
      }
      
      return handler(...args);
    };
  };
}

/**
 * Authentication middleware
 */
export function withAuth<T extends any[]>(
  handler: (...args: T) => Promise<NextResponse>
) {
  return async (...args: T): Promise<NextResponse> => {
    const request = args[0] as NextRequest;
    
    // Check for authentication token
    const authHeader = request.headers.get('authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      logger.warn('Unauthorized request', { path: request.nextUrl.pathname });
      
      return NextResponse.json(
        {
          error: {
            message: 'Unauthorized',
            code: 'UNAUTHORIZED',
            statusCode: 401,
          },
        },
        { status: 401 }
      );
    }
    
    // TODO: Validate token
    // const token = authHeader.substring(7);
    // const user = await validateToken(token);
    
    return handler(...args);
  };
}

/**
 * Compose multiple middleware functions
 */
export function compose<T extends any[]>(
  ...middlewares: Array<(handler: (...args: T) => Promise<NextResponse>) => (...args: T) => Promise<NextResponse>>
) {
  return function (handler: (...args: T) => Promise<NextResponse>) {
    return middlewares.reduceRight(
      (acc, middleware) => middleware(acc),
      handler
    );
  };
}

// Clean up rate limit store periodically
if (typeof window === 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [key, value] of rateLimitStore.entries()) {
      if (now > value.resetTime) {
        rateLimitStore.delete(key);
      }
    }
  }, 60 * 1000); // Clean up every minute
}

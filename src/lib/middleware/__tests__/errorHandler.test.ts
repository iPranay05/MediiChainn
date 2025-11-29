import { APIError, Errors, formatErrorResponse, getUserFriendlyMessage } from '../errorHandler';

describe('Error Handler', () => {
  describe('APIError', () => {
    it('should create APIError with all properties', () => {
      const error = new APIError(404, 'Not found', 'NOT_FOUND', { resource: 'user' });
      
      expect(error.statusCode).toBe(404);
      expect(error.message).toBe('Not found');
      expect(error.code).toBe('NOT_FOUND');
      expect(error.details).toEqual({ resource: 'user' });
      expect(error.name).toBe('APIError');
    });
  });

  describe('formatErrorResponse', () => {
    it('should format APIError correctly', () => {
      const error = new APIError(400, 'Bad request', 'BAD_REQUEST', { field: 'email' });
      const response = formatErrorResponse(error);

      expect(response.error.statusCode).toBe(400);
      expect(response.error.message).toBe('Bad request');
      expect(response.error.code).toBe('BAD_REQUEST');
      expect(response.error.details).toEqual({ field: 'email' });
      expect(response.error.timestamp).toBeDefined();
    });

    it('should format standard Error correctly', () => {
      const error = new Error('Something went wrong');
      const response = formatErrorResponse(error);

      expect(response.error.statusCode).toBe(500);
      expect(response.error.message).toBe('Something went wrong');
      expect(response.error.code).toBeUndefined();
      expect(response.error.timestamp).toBeDefined();
    });

    it('should handle unknown errors', () => {
      const response = formatErrorResponse('unknown error');

      expect(response.error.statusCode).toBe(500);
      expect(response.error.message).toBe('An unexpected error occurred');
      expect(response.error.timestamp).toBeDefined();
    });
  });

  describe('Errors creators', () => {
    it('should create bad request error', () => {
      const error = Errors.badRequest('Invalid input', { field: 'email' });
      
      expect(error.statusCode).toBe(400);
      expect(error.message).toBe('Invalid input');
      expect(error.code).toBe('BAD_REQUEST');
      expect(error.details).toEqual({ field: 'email' });
    });

    it('should create unauthorized error', () => {
      const error = Errors.unauthorized();
      
      expect(error.statusCode).toBe(401);
      expect(error.code).toBe('UNAUTHORIZED');
    });

    it('should create not found error', () => {
      const error = Errors.notFound('User');
      
      expect(error.statusCode).toBe(404);
      expect(error.message).toBe('User not found');
      expect(error.code).toBe('NOT_FOUND');
    });

    it('should create validation error', () => {
      const error = Errors.validationError('Validation failed', { errors: ['field1', 'field2'] });
      
      expect(error.statusCode).toBe(422);
      expect(error.code).toBe('VALIDATION_ERROR');
      expect(error.details).toEqual({ errors: ['field1', 'field2'] });
    });

    it('should create service unavailable error', () => {
      const error = Errors.serviceUnavailable('Weather API');
      
      expect(error.statusCode).toBe(503);
      expect(error.message).toBe('Weather API is currently unavailable');
      expect(error.code).toBe('SERVICE_UNAVAILABLE');
    });

    it('should create rate limit error', () => {
      const error = Errors.rateLimitExceeded();
      
      expect(error.statusCode).toBe(429);
      expect(error.code).toBe('RATE_LIMIT_EXCEEDED');
    });
  });

  describe('getUserFriendlyMessage', () => {
    it('should return friendly message for unauthorized error', () => {
      const error = Errors.unauthorized();
      const message = getUserFriendlyMessage(error);
      
      expect(message).toBe('Please log in to continue');
    });

    it('should return friendly message for not found error', () => {
      const error = Errors.notFound('Resource');
      const message = getUserFriendlyMessage(error);
      
      expect(message).toBe('The requested resource was not found');
    });

    it('should return friendly message for validation error', () => {
      const error = Errors.validationError('Invalid data');
      const message = getUserFriendlyMessage(error);
      
      expect(message).toBe('Please check your input and try again');
    });

    it('should return friendly message for service unavailable', () => {
      const error = Errors.serviceUnavailable('API');
      const message = getUserFriendlyMessage(error);
      
      expect(message).toBe('This service is temporarily unavailable. Please try again later');
    });

    it('should return friendly message for rate limit', () => {
      const error = Errors.rateLimitExceeded();
      const message = getUserFriendlyMessage(error);
      
      expect(message).toBe('Too many requests. Please wait a moment and try again');
    });

    it('should return generic message for unknown errors', () => {
      const error = new Error('Unknown');
      const message = getUserFriendlyMessage(error);
      
      expect(message).toBe('Something went wrong. Please try again');
    });
  });

  describe('Error handling scenarios', () => {
    it('should handle API failure', () => {
      const error = Errors.serviceUnavailable('Weather API');
      const response = formatErrorResponse(error);
      
      expect(response.error.statusCode).toBe(503);
      expect(response.error.code).toBe('SERVICE_UNAVAILABLE');
    });

    it('should handle network timeout', () => {
      const error = new Error('Network timeout');
      const response = formatErrorResponse(error);
      
      expect(response.error.statusCode).toBe(500);
      expect(response.error.message).toBe('Network timeout');
    });

    it('should handle invalid data', () => {
      const error = Errors.validationError('Invalid prediction data', {
        errors: ['confidence must be between 0 and 1']
      });
      const response = formatErrorResponse(error);
      
      expect(response.error.statusCode).toBe(422);
      expect(response.error.code).toBe('VALIDATION_ERROR');
      expect(response.error.details.errors).toContain('confidence must be between 0 and 1');
    });
  });
});

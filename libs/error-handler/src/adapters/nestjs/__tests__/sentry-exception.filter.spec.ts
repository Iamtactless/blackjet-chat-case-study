import { ArgumentsHost, BadRequestException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CustomException } from '../../../types';
import { SentryExceptionFilter } from '../sentry-exception.filter';

// Mock SentryClient
vi.mock('../../../core/sentry-client', () => ({
  SentryClient: {
    getInstance: vi.fn().mockReturnValue({
      getConfig: vi.fn().mockReturnValue(null),
      captureException: vi.fn().mockReturnValue('mock-event-id'),
    }),
  },
}));

describe('SentryExceptionFilter', () => {
  let filter: SentryExceptionFilter;
  let mockHost: ArgumentsHost;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let jsonMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    filter = new SentryExceptionFilter();

    jsonMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ json: jsonMock });

    mockRequest = {
      url: '/test',
      path: '/test',
      method: 'POST',
      hostname: 'localhost',
      get: vi.fn(),
      headers: {},
      query: {},
      params: {},
    };

    mockResponse = {
      status: statusMock,
    };

    mockHost = {
      switchToHttp: vi.fn().mockReturnValue({
        getRequest: vi.fn().mockReturnValue(mockRequest),
        getResponse: vi.fn().mockReturnValue(mockResponse),
      }),
      getType: vi.fn().mockReturnValue('http'),
    } as unknown as ArgumentsHost;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('ZodValidationException handling', () => {
    it('should extract and format Zod validation errors from errors array', () => {
      const zodValidationException = new BadRequestException({
        statusCode: 400,
        message: 'Validation failed',
        errors: [
          {
            code: 'too_small',
            minimum: 8,
            type: 'string',
            inclusive: true,
            message: 'String must contain at least 8 character(s)',
            path: ['password'],
          },
          {
            code: 'invalid_type',
            expected: 'string',
            received: 'number',
            message: 'Expected string, received number',
            path: ['email'],
          },
        ],
      });

      filter.catch(zodValidationException, mockHost);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          statusCode: 400,
          message: 'Validation failed for fields: password, email',
          error: expect.objectContaining({
            code: 'ZodValidationError',
            details: [
              {
                code: 'too_small',
                minimum: 8,
                type: 'string',
                inclusive: true,
                message: 'String must contain at least 8 character(s)',
                path: ['password'],
              },
              {
                code: 'invalid_type',
                expected: 'string',
                received: 'number',
                message: 'Expected string, received number',
                path: ['email'],
              },
            ],
          }),
          metadata: expect.objectContaining({
            timestamp: expect.any(String),
            path: '/test',
            eventId: 'mock-event-id',
          }),
        }),
      );
    });

    it('should handle empty errors array gracefully', () => {
      const zodValidationException = new BadRequestException({
        statusCode: 400,
        message: 'Validation failed',
        errors: [],
      });

      filter.catch(zodValidationException, mockHost);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          statusCode: 400,
          message: 'Validation failed',
          error: expect.objectContaining({
            code: 'ZodValidationError',
            details: [],
          }),
        }),
      );
    });

    it('should handle validation errors with message arrays (class-validator)', () => {
      const validationException = new BadRequestException({
        statusCode: 400,
        message: ['email must be an email', 'password must be longer than 8 characters'],
        error: 'Bad Request',
      });

      filter.catch(validationException, mockHost);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          statusCode: 400,
          message: 'Validation failed: 2 error(s) found',
          error: expect.objectContaining({
            code: 'ZodValidationError',
            details: [
              {
                message: 'email must be an email',
                field: 'email',
                index: 0,
              },
              {
                message: 'password must be longer than 8 characters',
                field: 'password',
                index: 1,
              },
            ],
          }),
        }),
      );
    });

    it('should not include details field when no validation errors are present', () => {
      const simpleException = new BadRequestException('Simple error message');

      filter.catch(simpleException, mockHost);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          statusCode: 400,
          message: 'Simple error message',
          error: {
            code: 'ValidationError',
            // details field should not be present
          },
        }),
      );

      // Verify details is not included
      const callArg = jsonMock.mock.calls[0][0];
      expect(callArg.error.details).toBeUndefined();
    });

    it('should handle complex Zod validation errors with all properties', () => {
      const zodValidationException = new BadRequestException({
        statusCode: 400,
        message: 'Validation failed',
        errors: [
          {
            code: 'too_small',
            minimum: 10,
            maximum: 100,
            type: 'number',
            inclusive: true,
            exact: false,
            multipleOf: 5,
            message: 'Number must be at least 10',
            path: ['age'],
          },
        ],
      });

      filter.catch(zodValidationException, mockHost);

      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            details: [
              {
                code: 'too_small',
                minimum: 10,
                maximum: 100,
                type: 'number',
                inclusive: true,
                exact: false,
                multipleOf: 5,
                message: 'Number must be at least 10',
                path: ['age'],
              },
            ],
          }),
        }),
      );
    });
  });

  describe('Custom exception handling', () => {
    // Mock S3Exception-like custom exception
    class S3Exception extends Error implements CustomException {
      constructor(
        message: string,
        public readonly code: string,
        public readonly statusCode: number = 500,
        public readonly details?: Record<string, unknown>,
      ) {
        super(message);
        this.name = 'S3Exception';
      }
    }

    // Mock QueueException-like custom exception
    class QueueException extends Error implements CustomException {
      constructor(
        public readonly code: string,
        public readonly statusCode: number = 500,
        public readonly details?: Record<string, unknown>,
      ) {
        super(`Queue error: ${code}`);
        this.name = 'QueueException';
      }
    }

    it('should extract details from S3Exception', () => {
      const s3Exception = new S3Exception('File not found', 'FILE_NOT_FOUND', 404, {
        fileId: '123456',
        bucket: 'test-bucket',
      });

      filter.catch(s3Exception, mockHost);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          statusCode: 404,
          message: 'File not found',
          error: expect.objectContaining({
            code: 'FILE_NOT_FOUND',
            details: {
              fileId: '123456',
              bucket: 'test-bucket',
            },
          }),
          metadata: expect.objectContaining({
            timestamp: expect.any(String),
            path: '/test',
            eventId: 'mock-event-id',
          }),
        }),
      );
    });

    it('should extract details from QueueException', () => {
      const queueException = new QueueException('QUEUE_CONNECTION_FAILED', 503, {
        queueName: 'email-queue',
        retryCount: 3,
        lastError: 'Connection timeout',
      });

      filter.catch(queueException, mockHost);

      expect(statusMock).toHaveBeenCalledWith(503);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          statusCode: 503,
          message: 'Queue error: QUEUE_CONNECTION_FAILED',
          error: expect.objectContaining({
            code: 'QUEUE_CONNECTION_FAILED',
            details: {
              queueName: 'email-queue',
              retryCount: 3,
              lastError: 'Connection timeout',
            },
          }),
        }),
      );
    });

    it('should handle custom exception without details', () => {
      class SimpleCustomException extends Error {
        constructor(message: string, public readonly code: string) {
          super(message);
          this.name = 'SimpleCustomException';
        }
      }

      const simpleException = new SimpleCustomException('Simple error message', 'SIMPLE_ERROR');

      filter.catch(simpleException, mockHost);

      expect(statusMock).toHaveBeenCalledWith(500); // Default status
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          statusCode: 500,
          message: 'Simple error message',
          error: expect.objectContaining({
            code: 'SIMPLE_ERROR',
            // No details field
          }),
        }),
      );

      // Verify details is not included
      const callArg = jsonMock.mock.calls[0][0];
      expect(callArg.error.details).toBeUndefined();
    });

    it('should handle custom exception with statusCode but no details', () => {
      class StatusOnlyException extends Error {
        constructor(message: string, public readonly statusCode: number) {
          super(message);
          this.name = 'StatusOnlyException';
        }
      }

      const statusException = new StatusOnlyException('Status only error', 403);

      filter.catch(statusException, mockHost);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          statusCode: 403,
          message: 'Status only error',
          error: expect.objectContaining({
            code: 'StatusOnlyException', // Falls back to name when no code
          }),
        }),
      );
    });

    it('should handle regular Error without custom properties', () => {
      const regularError = new Error('Regular error message');
      regularError.name = 'RegularError';

      filter.catch(regularError, mockHost);

      expect(statusMock).toHaveBeenCalledWith(500); // Default status
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          statusCode: 500,
          message: 'Regular error message',
          error: expect.objectContaining({
            code: 'RegularError',
          }),
        }),
      );

      // Verify details is not included
      const callArg = jsonMock.mock.calls[0][0];
      expect(callArg.error.details).toBeUndefined();
    });
  });
});

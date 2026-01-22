import { APPROVED_ERROR_CONSTANTS } from '@blackjet/common';
import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ConflictException,
  ExceptionFilter,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { get } from 'lodash';

import { ERROR_HANDLER_CONFIG } from '../..';
import { SentryClient } from '../../core/sentry-client';
import type { ErrorContext, ErrorHandlerConfig } from '../../interfaces/error-handler.interface';
import type {
  ApiErrorResponse,
  ArgumentsHostWithHandler,
  ErrorInfo,
  HttpExceptionResponse,
  RequestWithUser,
  ValidationErrorDetail,
  ZodValidationExceptionClass,
  ZodValidationExceptionType,
} from '../../types';
import {
  getProperty,
  hasProperty,
  isArray,
  isCustomException,
  isError,
  isObject,
  isString,
} from '../../types';
import {
  createHttpContextFromNestJS,
  extractRequestId,
  extractUserFromRequest,
} from '../../utils/http-context';
import {
  isZodValidationException,
  loadZodValidationException,
} from '../../utils/optional-dependencies';

/**
 * Global exception filter for NestJS that captures exceptions to Sentry
 */
@Catch()
export class SentryExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(SentryExceptionFilter.name);
  private readonly client: SentryClient;
  private readonly ZodValidationExceptionClass: ZodValidationExceptionClass | null;
  private allowedErrorCodes: string[] = Object.values(APPROVED_ERROR_CONSTANTS).map(m => m.code);

  constructor(@Inject(ERROR_HANDLER_CONFIG) private readonly config: ErrorHandlerConfig) {
    this.client = SentryClient.getInstance();
    this.allowedErrorCodes = this.config.allowedErrorCodes || this.allowedErrorCodes;
    this.ZodValidationExceptionClass = loadZodValidationException();
  }

  /**
   * Catch and handle exceptions
   */
  catch(exception: Error | HttpException | unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    // Determine the error details
    const { status, message, error, code, details, data } = this.extractErrorInfo(exception);

    // Create error context
    const errorContext = this.createErrorContext(request, host, status);

    // Capture to Sentry
    const eventId = this.captureToSentry(error, errorContext, status);

    // Log locally
    this.logger.error(`Error ${status}: ${message}`, {
      eventId,
      path: request.url,
      method: request.method,
      error: error instanceof Error ? error.stack : error,
    });

    // Send response
    this.sendErrorResponse(response, status, message, code, details, data, eventId, request.url);
  }

  /**
   * Extract error information
   */
  private extractErrorInfo(exception: Error | HttpException | unknown): ErrorInfo {
    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let error: Error | unknown = exception;
    let code = 'InternalServerError';
    let details: ValidationErrorDetail[] | Record<string, unknown> | undefined = undefined;
    let data: unknown = undefined;

    // Handle ZodValidationException specifically for rich error details
    if (isZodValidationException(exception, this.ZodValidationExceptionClass)) {
      status = HttpStatus.BAD_REQUEST;
      const zodException = exception as ZodValidationExceptionType;
      const zodError = zodException.getZodError();

      // Create detailed error information from Zod errors
      details = zodError.errors.map(err => ({
        path: err.path,
        code: err.code,
        message: err.message,
        ...(err.expected !== undefined && { expected: err.expected }),
        ...(err.received !== undefined && { received: err.received }),
        ...(err.minimum !== undefined && { minimum: err.minimum }),
        ...(err.maximum !== undefined && { maximum: err.maximum }),
        ...(err.type !== undefined && { type: err.type }),
      }));

      // Generate a user-friendly message
      message = zodError.errors.map(err => err.message).join('\n');

      code = 'ZodValidationError';
      error = exception;
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      const response = exception.getResponse();

      // Extract message and details from response
      if (isString(response)) {
        message = response;
      } else if (isObject(response)) {
        const res = response as HttpExceptionResponse;

        // Handle validation errors with message arrays (from class-validator)
        const messageProperty = getProperty<string | string[]>(res, 'message');

        if (isArray<string>(messageProperty)) {
          // Preserve ALL validation messages as details
          details = messageProperty.map((msg, index): ValidationErrorDetail => {
            if (isString(msg)) {
              // Try to parse field information from the message if it follows common patterns
              // e.g., "email must be an email" -> field: email
              const fieldMatch = msg.match(/^(\w+)\s+/);
              return {
                message: msg,
                ...(fieldMatch && { field: fieldMatch[1] }),
                index,
              };
            }
            // If msg is not a string, try to extract meaningful information
            if (isObject(msg)) {
              return {
                message: getProperty<string>(msg, 'message') || JSON.stringify(msg),
                field: getProperty<string>(msg, 'field'),
                index,
              };
            }
            return { message: String(msg), index };
          });

          // Create a comprehensive message
          if (messageProperty.length === 1) {
            message = messageProperty[0];
          } else {
            message = `Validation failed: ${messageProperty.length} error(s) found`;
          }
        } else if (isString(messageProperty)) {
          message = messageProperty;
        } else {
          const errorProperty = getProperty<string>(res, 'error');
          if (isString(errorProperty)) {
            message = errorProperty;
          }
        }

        // Extract data from response if present
        const dataProperty = getProperty<unknown>(res, 'data');
        if (dataProperty !== undefined) {
          data = dataProperty;
        }

        // Check if there are additional error details in the response
        // ZodValidationException from nestjs-zod includes an 'errors' array
        const errorsProperty = getProperty<unknown>(res, 'errors');
        const detailsProperty = getProperty<unknown>(res, 'details');

        if (!details) {
          // Check if it's a ZodValidationException with errors array
          if (isArray(errorsProperty)) {
            // This is likely from ZodValidationPipe - format the errors properly
            details = errorsProperty.map((err): ValidationErrorDetail => {
              if (isObject(err)) {
                const detail: ValidationErrorDetail = {
                  message: getProperty<string>(err, 'message') || 'Validation error',
                };

                // Add optional properties only if they exist
                const path = getProperty<(string | number)[]>(err, 'path');
                if (path) detail.path = path;

                const code = getProperty<string>(err, 'code');
                if (code) detail.code = code;

                const expected = getProperty<unknown>(err, 'expected');
                if (expected !== undefined) detail.expected = expected;

                const received = getProperty<unknown>(err, 'received');
                if (received !== undefined) detail.received = received;

                const minimum = getProperty<number>(err, 'minimum');
                if (minimum !== undefined) detail.minimum = minimum;

                const maximum = getProperty<number>(err, 'maximum');
                if (maximum !== undefined) detail.maximum = maximum;

                const inclusive = getProperty<boolean>(err, 'inclusive');
                if (inclusive !== undefined) detail.inclusive = inclusive;

                const exact = getProperty<boolean>(err, 'exact');
                if (exact !== undefined) detail.exact = exact;

                const multipleOf = getProperty<number>(err, 'multipleOf');
                if (multipleOf !== undefined) detail.multipleOf = multipleOf;

                const type = getProperty<string>(err, 'type');
                if (type) detail.type = type;

                return detail;
              }
              return { message: String(err) };
            });

            // Update the message if it's generic
            if (message === 'Validation failed' && details.length > 0) {
              message = details.map(d => d.message).join('\n');
            }
          } else if (errorsProperty && isObject(errorsProperty)) {
            details = errorsProperty;
          } else if (detailsProperty && isObject(detailsProperty)) {
            details = detailsProperty;
          }
        }
      }

      // Determine error code based on exception type
      const responseError = get(exception, 'response.error');
      if (typeof responseError === 'string') {
        code = responseError;
      } else if (exception instanceof NotFoundException) {
        code = 'ResourceNotFound';
      } else if (exception instanceof UnauthorizedException) {
        code = 'Unauthorized';
      } else if (exception instanceof ForbiddenException) {
        code = 'Forbidden';
      } else if (exception instanceof BadRequestException) {
        // Check if this is actually a ZodValidationException wrapped in BadRequestException
        if (exception.constructor.name === 'ZodValidationException' || details) {
          code = 'ZodValidationError';
        } else {
          code = 'ValidationError';
        }
      } else if (exception instanceof ConflictException) {
        code = 'Conflict';
      } else {
        // Use exception name as fallback
        code = exception.constructor.name || 'HttpException';
      }

      // Get the underlying error if available
      error = exception.cause || exception;
    } else if (exception instanceof Error) {
      message = exception.message || message;
      error = exception;

      // Check if this is a custom exception with additional properties
      if (isCustomException(exception)) {
        // Extract custom code if present
        if (exception.code) {
          code = exception.code;
        } else {
          code = exception.name || 'Error';
        }

        // Extract custom statusCode if present
        if (exception.statusCode && typeof exception.statusCode === 'number') {
          status = exception.statusCode;
        }

        // Extract custom details if present
        if (exception.details && isObject(exception.details)) {
          details = exception.details;
        }

        // Extract custom data if present
        if (exception.data !== undefined) {
          data = exception.data;
        }
      } else {
        code = exception.name || 'Error';
      }
    } else if (typeof exception === 'string') {
      message = exception;
      error = new Error(exception);
      code = 'Error';
    }

    return { status, message, error, code, details, data };
  }

  /**
   * Create error context from request
   */
  private createErrorContext(request: Request, host: ArgumentsHost, status: number): ErrorContext {
    const httpContext = createHttpContextFromNestJS(host);
    const requestId = extractRequestId(request);
    const user = extractUserFromRequest(request as RequestWithUser);

    const context: ErrorContext = {
      extra: {
        request: httpContext,
        statusCode: status,
      },
      tags: {
        method: request.method,
        path: request.path,
        statusCode: String(status),
        host: request.hostname,
      },
    };

    if (requestId) {
      context.requestId = requestId;
      if (context.tags) {
        context.tags.requestId = requestId;
      }
    }

    if (user) {
      context.user = {
        id: String(user.id),
        email: user.email,
        username: user.username,
      };
    }

    // Add controller and handler info if available
    const contextType = host.getType();
    if (contextType === 'http') {
      // Note: getHandler() and getClass() are removed in newer NestJS versions
      // You can get handler info from execution context in interceptors instead
      try {
        const hostWithHandler = host as unknown as ArgumentsHostWithHandler;
        const handler = hostWithHandler.getHandler?.();
        const controllerClass = hostWithHandler.getClass?.();

        if (handler && isObject(handler) && hasProperty(handler, 'name')) {
          const handlerName = getProperty<string>(handler, 'name');
          if (handlerName && context.tags) {
            context.tags.handler = handlerName;
          }
        }

        if (controllerClass && isObject(controllerClass) && hasProperty(controllerClass, 'name')) {
          const controllerName = getProperty<string>(controllerClass, 'name');
          if (controllerName && context.tags) {
            context.tags.controller = controllerName;
          }
        }
      } catch {
        // Methods not available in this version
      }
    }

    return context;
  }

  /**
   * Capture exception to Sentry
   */
  private captureToSentry(error: Error | unknown, context: ErrorContext, status: number): string {
    // Don't capture client errors (4xx) unless configured
    if (status >= 400 && status < 500) {
      const shouldCapture =
        this.config?.ignoreErrors?.every(pattern => {
          if (isString(pattern)) {
            return !(isError(error) && error.message.includes(pattern));
          }
          return !(isError(error) && pattern.test(error.message));
        }) ?? true;

      if (!shouldCapture) {
        return '';
      }
    }

    try {
      return this.client.captureException(error, context);
    } catch (sentryError) {
      this.logger.error('Failed to capture exception to Sentry', sentryError);
      return '';
    }
  }

  /**
   * Send error response
   */
  private sendErrorResponse(
    response: Response,
    status: number,
    message: string,
    code: string,
    details: ValidationErrorDetail[] | Record<string, unknown> | undefined,
    data: unknown,
    eventId: string,
    path: string,
  ): void {
    const isKnownCode = this.allowedErrorCodes.includes(code);
    const responseStatus = isKnownCode ? status : HttpStatus.INTERNAL_SERVER_ERROR;
    const responseMessage = isKnownCode
      ? message
      : APPROVED_ERROR_CONSTANTS.INTERNAL_SERVER_ERROR.message;
    const responseCode = isKnownCode ? code : APPROVED_ERROR_CONSTANTS.INTERNAL_SERVER_ERROR.code;

    const errorResponse: ApiErrorResponse = {
      success: false,
      statusCode: responseStatus,
      message: responseMessage,
      ...(data !== undefined && { data }), // Only include data if it has a value
      error: {
        code: responseCode,
        ...(details !== undefined && { details }), // Only include details if it has a value
      },
      metadata: {
        timestamp: new Date().toISOString(),
        path,
      },
    };

    // Include event ID for tracking (important for Sentry)
    if (eventId && errorResponse.metadata) {
      errorResponse.metadata.eventId = eventId;
    }

    response.status(responseStatus).json(errorResponse);
  }
}

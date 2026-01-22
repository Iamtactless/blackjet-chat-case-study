import { Catch, ArgumentsHost, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import type { Socket } from 'socket.io';

import type { ErrorContext } from '../../interfaces/error-handler.interface';
import { ErrorSeverity } from '../../interfaces/error-handler.interface';
import { SentryClient } from '../../core/sentry-client';
import { extractUserFromSocket, createWebSocketErrorContext } from '../../utils/websocket-context';

/**
 * WebSocket exception filter for NestJS that captures exceptions to Sentry
 */
@Catch()
export class SentryWebSocketFilter implements ExceptionFilter {
  private readonly logger = new Logger(SentryWebSocketFilter.name);
  private readonly client: SentryClient;

  constructor() {
    this.client = SentryClient.getInstance();
  }

  /**
   * Catch and handle WebSocket exceptions
   */
  catch(exception: Error | WsException | HttpException | unknown, host: ArgumentsHost): void {
    // Only handle WebSocket contexts
    if (host.getType() !== 'ws') {
      throw exception;
    }

    const wsContext = host.switchToWs();
    const client = wsContext.getClient<Socket>();
    const eventPattern = wsContext.getPattern();
    const data = wsContext.getData();

    // Extract error information
    const { errorCode, errorMessage, originalError } = this.extractErrorInfo(exception);

    // Create error context for Sentry
    const errorContext = this.createErrorContext(client, eventPattern, data, errorCode);

    // Capture to Sentry
    const eventId = this.captureToSentry(originalError, errorContext, errorCode);

    // Log locally
    this.logger.error(`WebSocket error in ${eventPattern} event`, {
      eventId,
      socketId: client.id,
      eventPattern,
      errorCode,
      errorMessage,
      error: originalError instanceof Error ? originalError.stack : originalError,
    });

    // Send error response to client
    this.sendErrorResponse(client, eventPattern, errorCode, errorMessage, eventId);
  }

  /**
   * Extract error information from exception
   */
  private extractErrorInfo(exception: Error | WsException | HttpException | unknown): {
    errorCode: string;
    errorMessage: string;
    originalError: Error | unknown;
  } {
    let errorCode = 'INTERNAL_ERROR';
    let errorMessage = 'Internal server error';
    let originalError: Error | unknown = exception;

    if (exception instanceof WsException) {
      const error = exception.getError();
      if (typeof error === 'string') {
        errorMessage = error;
        errorCode = 'WEBSOCKET_ERROR';
      } else if (typeof error === 'object' && error !== null) {
        const errorObj = error as Record<string, unknown>;
        errorMessage = (errorObj.message as string) || errorMessage;
        errorCode = (errorObj.code as string) || 'WEBSOCKET_ERROR';
      }
      originalError = exception;
    } else if (exception instanceof HttpException) {
      errorMessage = exception.message;
      errorCode = 'HTTP_EXCEPTION';
      originalError = exception;
    } else if (exception instanceof Error) {
      errorMessage = exception.message;
      errorCode = this.inferErrorCode(exception.message);
      originalError = exception;
    } else if (typeof exception === 'string') {
      errorMessage = exception;
      errorCode = 'STRING_ERROR';
      originalError = new Error(exception);
    }

    return { errorCode, errorMessage, originalError };
  }

  /**
   * Infer error code from error message
   */
  private inferErrorCode(message: string): string {
    const lowercaseMessage = message.toLowerCase();

    if (lowercaseMessage.includes('not found')) {
      return 'NOT_FOUND';
    } else if (
      lowercaseMessage.includes('unauthorized') ||
      lowercaseMessage.includes('authentication')
    ) {
      return 'UNAUTHORIZED';
    } else if (lowercaseMessage.includes('forbidden') || lowercaseMessage.includes('permission')) {
      return 'FORBIDDEN';
    } else if (lowercaseMessage.includes('validation') || lowercaseMessage.includes('invalid')) {
      return 'VALIDATION_ERROR';
    } else if (lowercaseMessage.includes('timeout')) {
      return 'TIMEOUT_ERROR';
    } else if (lowercaseMessage.includes('database')) {
      return 'DATABASE_ERROR';
    } else if (lowercaseMessage.includes('redis')) {
      return 'REDIS_ERROR';
    }

    return 'UNHANDLED_ERROR';
  }

  /**
   * Create error context for Sentry
   */
  private createErrorContext(
    client: Socket,
    eventPattern: string,
    data: unknown,
    errorCode: string,
  ): ErrorContext {
    const wsContext = createWebSocketErrorContext(client, eventPattern, data);
    const user = extractUserFromSocket(client);

    const context: ErrorContext = {
      extra: {
        websocket: wsContext,
        errorCode,
      },
      tags: {
        type: 'websocket',
        eventPattern,
        namespace: client.nsp?.name || '/',
        errorCode,
        socketId: client.id,
      },
      level: this.getErrorLevel(errorCode),
    };

    // Add user context if available
    if (user) {
      context.user = user;
    }

    // Add fingerprint for better grouping
    context.fingerprint = ['websocket', eventPattern, errorCode];

    return context;
  }

  /**
   * Determine error level based on error code
   */
  private getErrorLevel(errorCode: string): ErrorSeverity {
    // Client errors are warnings
    if (['VALIDATION_ERROR', 'NOT_FOUND', 'UNAUTHORIZED', 'FORBIDDEN'].includes(errorCode)) {
      return ErrorSeverity.WARNING;
    }

    // Server errors are errors
    if (
      ['INTERNAL_ERROR', 'DATABASE_ERROR', 'REDIS_ERROR', 'UNHANDLED_ERROR'].includes(errorCode)
    ) {
      return ErrorSeverity.ERROR;
    }

    // Default to error
    return ErrorSeverity.ERROR;
  }

  /**
   * Capture exception to Sentry
   */
  private captureToSentry(
    error: Error | unknown,
    context: ErrorContext,
    errorCode: string,
  ): string {
    // Skip capturing certain client errors
    const skipCodes = [
      'VALIDATION_ERROR',
      'NOT_FOUND',
      'SESSION_NOT_FOUND',
      'USER_NOT_FOUND',
      'MESSAGE_NOT_FOUND',
      'INVALID_MESSAGE_TYPE',
    ];

    if (skipCodes.includes(errorCode)) {
      this.logger.debug(`Skipping Sentry capture for error code: ${errorCode}`);
      return '';
    }

    try {
      return this.client.captureException(error, context);
    } catch (sentryError) {
      this.logger.error('Failed to capture WebSocket exception to Sentry', sentryError);
      return '';
    }
  }

  /**
   * Send error response to WebSocket client
   */
  private sendErrorResponse(
    client: Socket,
    eventPattern: string,
    errorCode: string,
    errorMessage: string,
    eventId: string,
  ): void {
    // Emit error response for specific event
    client.emit(`${eventPattern}_error`, {
      success: false,
      error: {
        code: errorCode,
        message: errorMessage,
        timestamp: new Date().toISOString(),
        eventId: eventId || undefined,
      },
    });

    // Also emit generic error event
    client.emit('error', {
      event: eventPattern,
      error: {
        code: errorCode,
        message: errorMessage,
        timestamp: new Date().toISOString(),
        eventId: eventId || undefined,
      },
    });
  }
}

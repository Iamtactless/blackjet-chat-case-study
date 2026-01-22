import {
  ErrorHandlerService,
  ErrorSeverity,
  safeSerialize,
} from '@blackjet/error-handler';
import { Logger } from '@blackjet/logger';
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Optional,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { WsException } from '@nestjs/websockets';

import {
  WEBSOCKET_ERROR_CODES,
  WebSocketErrorEvent,
} from '~/modules/chat/domain/constants/error.constants';
import { ERROR_MESSAGE } from '~/modules/chat/domain/constants/message.constants';
import { AuthenticatedSocket } from '~/shared/infrastructure/socket-state/socket-state.adapter';

@Catch()
export class WebSocketExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(WebSocketExceptionFilter.name);

  constructor(
    private readonly eventEmitter: EventEmitter2,
    @Optional()
    private readonly errorHandlerService: ErrorHandlerService,
  ) {
    if (!this.errorHandlerService) {
      this.logger.warn('Sentry error handler is not available');
    }
  }

  catch(exception: unknown, host: ArgumentsHost) {
    const client = host.switchToWs().getClient<AuthenticatedSocket>();
    const eventPattern = host.switchToWs().getPattern();
    const data = host.switchToWs().getData();

    let errorMessage = ERROR_MESSAGE.INTERNAL_SERVER_ERROR;
    let errorCode = WEBSOCKET_ERROR_CODES.INTERNAL_SERVER_ERROR;
    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let validationErrors:
      | Array<{ path: string; message: string; code?: string }>
      | undefined;

    if (exception instanceof WsException) {
      const error = exception.getError();

      if (typeof error === 'object' && error !== null) {
        errorMessage = error['message'] || errorMessage;
        errorCode = error['code'] || WEBSOCKET_ERROR_CODES.WEBSOCKET_ERROR;

        // Extract validation errors if present
        if (error['errors'] && Array.isArray(error['errors'])) {
          validationErrors = error['errors'];
        }
      } else if (typeof error === 'string') {
        if (error.includes('authentication') || error.includes('expired')) {
          errorCode = WEBSOCKET_ERROR_CODES.UNAUTHORIZED;
        }
        errorMessage = error;
      }

      statusCode =
        errorCode === WEBSOCKET_ERROR_CODES.VALIDATION_ERROR
          ? HttpStatus.UNPROCESSABLE_ENTITY
          : HttpStatus.BAD_REQUEST;
    } else if (exception instanceof HttpException) {
      errorMessage = exception.message;
      errorCode = WEBSOCKET_ERROR_CODES.HTTP_EXCEPTION;
      statusCode = exception.getStatus();
    } else if (exception instanceof Error) {
      errorMessage = exception.message;
      errorCode = WEBSOCKET_ERROR_CODES.UNHANDLED_ERROR;

      // Check for specific error types
      if (errorMessage.includes('not found')) {
        errorCode = WEBSOCKET_ERROR_CODES.NOT_FOUND;
        statusCode = HttpStatus.NOT_FOUND;
      } else if (
        errorMessage.includes('unauthorized') ||
        errorMessage.includes('authentication')
      ) {
        errorCode = WEBSOCKET_ERROR_CODES.UNAUTHORIZED;
        statusCode = HttpStatus.UNAUTHORIZED;
      } else if (
        errorMessage.includes('forbidden') ||
        errorMessage.includes('permission')
      ) {
        errorCode = WEBSOCKET_ERROR_CODES.FORBIDDEN;
        statusCode = HttpStatus.FORBIDDEN;
      } else if (
        errorMessage.includes('validation') ||
        errorMessage.includes('invalid')
      ) {
        errorCode = WEBSOCKET_ERROR_CODES.VALIDATION_ERROR;
        statusCode = HttpStatus.UNPROCESSABLE_ENTITY;
      } else if (
        errorMessage.includes('upload') ||
        errorMessage.includes('file') ||
        errorMessage.includes('storage')
      ) {
        errorCode = WEBSOCKET_ERROR_CODES.UPLOAD_FILE_FAILED;
        statusCode = HttpStatus.BAD_REQUEST;
      } else if (
        errorMessage.includes('credentials') ||
        errorMessage.includes('AWS') ||
        errorMessage.includes('S3')
      ) {
        // Handle AWS/storage service errors
        errorCode = WEBSOCKET_ERROR_CODES.UPLOAD_FILE_FAILED;
        errorMessage =
          'Storage service is temporarily unavailable. Please try again later.';
        statusCode = HttpStatus.SERVICE_UNAVAILABLE;
      }
    }

    // Check if this is a critical error that should disconnect the client
    const shouldDisconnect = this.shouldDisconnectClient(errorCode, statusCode);

    // Log the error with validation details
    this.logger.error(`WebSocket exception in ${eventPattern} event`, {
      eventPattern,
      clientId: client.id,
      error: exception instanceof Error ? exception.stack : String(exception),
      errorMessage,
      errorCode,
      statusCode,
      shouldDisconnect,
      validationErrors,
      payload: data,
    });

    // Capture to Sentry if it's a critical error
    let sentryEventId: string | undefined;
    if (this.shouldCaptureToSentry(errorCode) && this.errorHandlerService) {
      try {
        sentryEventId = this.errorHandlerService.captureException(exception, {
          level:
            statusCode >= HttpStatus.INTERNAL_SERVER_ERROR
              ? ErrorSeverity.ERROR
              : ErrorSeverity.WARNING,
          extra: {
            websocket: {
              eventPattern,
              socketId: client.id,
              namespace: client.nsp?.name || '/',
              data: safeSerialize(data),
              rooms: Array.from(client.rooms || []),
            },
            errorCode,
            statusCode,
            validationErrors,
            shouldDisconnect,
          },
          tags: {
            type: 'websocket',
            eventPattern,
            namespace: client.nsp?.name || '/',
            errorCode,
            socketId: client.id,
          },
          fingerprint: ['websocket', eventPattern, errorCode],
        });

        if (sentryEventId) {
          this.logger.info(`Captured WebSocket error to Sentry`, {
            sentryEventId,
            errorCode,
            eventPattern,
          });
        }
      } catch (sentryError) {
        this.logger.error(
          'Failed to capture WebSocket exception to Sentry',
          sentryError,
        );
      }
    }

    // Emit error event for centralized handling
    this.emitErrorEvent({
      eventPattern,
      client,
      data,
      exception,
      errorCode,
      errorMessage,
      statusCode,
      validationErrors,
    });

    // Build error response
    const errorResponse: {
      success: false;
      error: {
        code: string;
        message: string;
        timestamp: string;
        eventId?: string;
        errors?: Array<{ path: string; message: string; code?: string }>;
        shouldReconnect?: boolean;
      };
    } = {
      success: false,
      error: {
        code: errorCode,
        message: errorMessage,
        timestamp: new Date().toISOString(),
        eventId: sentryEventId,
      },
    };

    // Include validation errors if present
    if (validationErrors && validationErrors.length > 0) {
      errorResponse.error.errors = validationErrors;
    }

    // If disconnecting, tell client to reconnect (or not, based on error type)
    if (shouldDisconnect) {
      // For auth errors, don't suggest reconnecting automatically
      errorResponse.error.shouldReconnect =
        errorCode !== WEBSOCKET_ERROR_CODES.UNAUTHORIZED &&
        errorCode !== WEBSOCKET_ERROR_CODES.FORBIDDEN;
    }

    // Send error response to client BEFORE potentially disconnecting
    // Event-specific error
    client.emit(`${eventPattern}_error`, errorResponse);

    // Emit a custom error event instead of 'error' to avoid Socket.IO's special handling
    // The 'error' event name has special meaning in Socket.IO and can cause disconnection
    client.emit('exception', {
      event: eventPattern,
      ...errorResponse.error,
    });

    // Only disconnect for critical auth/authorization errors
    if (shouldDisconnect) {
      this.logger.warn(
        `Disconnecting client ${client.id} due to ${errorCode}`,
        {
          errorCode,
          statusCode,
          userId: client.data?.user?.id,
        },
      );

      // Give client time to receive the error message before disconnecting
      setTimeout(() => {
        client.disconnect(true);
      }, 100);
    }
  }

  private shouldDisconnectClient(
    errorCode: string,
    statusCode: number,
  ): boolean {
    const disconnectCodes = [
      WEBSOCKET_ERROR_CODES.UNAUTHORIZED,
      WEBSOCKET_ERROR_CODES.FORBIDDEN,
    ];

    const disconnectStatuses = [HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN];

    return (
      disconnectCodes.includes(errorCode) ||
      disconnectStatuses.includes(statusCode)
    );
  }

  private shouldCaptureToSentry(errorCode: string): boolean {
    // Don't capture expected client errors
    const ignoredCodes: string[] = [
      WEBSOCKET_ERROR_CODES.VALIDATION_ERROR,
      WEBSOCKET_ERROR_CODES.NOT_FOUND,
    ];

    if (ignoredCodes.includes(errorCode)) {
      return false;
    }

    // Capture server errors and auth errors
    return true;
  }

  private emitErrorEvent(context: {
    eventPattern: string;
    client: AuthenticatedSocket;
    data: unknown;
    exception: unknown;
    errorCode: string;
    errorMessage: string;
    statusCode: number;
    validationErrors?: Array<{ path: string; message: string; code?: string }>;
  }): void {
    try {
      // Extract user information from client
      const clientData = context.client.data || {};
      const userType: WebSocketErrorEvent['userType'] = clientData?.user?.type;
      const userId = clientData?.user?.id;

      // Extract session information
      const rooms = Array.from(context.client.rooms || []);
      const sessionRoom = rooms.find((room) => room.startsWith('session:'));
      const sessionId = sessionRoom?.replace('session:', '');

      // Determine error event type
      let eventType = WEBSOCKET_ERROR_CODES.WEBSOCKET_ERROR;
      if (context.errorCode === WEBSOCKET_ERROR_CODES.VALIDATION_ERROR) {
        eventType = WEBSOCKET_ERROR_CODES.VALIDATION_ERROR;
      } else if (
        context.errorCode === WEBSOCKET_ERROR_CODES.UNAUTHORIZED ||
        context.errorCode === WEBSOCKET_ERROR_CODES.FORBIDDEN
      ) {
        eventType = WEBSOCKET_ERROR_CODES.PERMISSION_ERROR;
      } else if (context.errorCode === WEBSOCKET_ERROR_CODES.DATABASE_ERROR) {
        eventType = WEBSOCKET_ERROR_CODES.DATABASE_ERROR;
      } else if (
        context.statusCode === (HttpStatus.TOO_MANY_REQUESTS as number)
      ) {
        eventType = WEBSOCKET_ERROR_CODES.RATE_LIMIT_EXCEEDED;
      } else if (
        context.statusCode === (HttpStatus.REQUEST_TIMEOUT as number)
      ) {
        eventType = WEBSOCKET_ERROR_CODES.TIMEOUT_ERROR;
      } else if (
        context.errorCode === WEBSOCKET_ERROR_CODES.INTERNAL_SERVER_ERROR ||
        context.errorCode === WEBSOCKET_ERROR_CODES.UNHANDLED_ERROR
      ) {
        eventType = WEBSOCKET_ERROR_CODES.INTERNAL_SERVER_ERROR;
      }

      // Create error event
      const errorEvent: WebSocketErrorEvent = {
        eventName: context.eventPattern,
        errorCode: context.errorCode,
        errorMessage: context.errorMessage,
        userType,
        userId,
        sessionId,
        socketId: context.client.id,
        namespace: context.client.nsp?.name || 'unknown',
        payload: context.data,
        error: context.exception,
        timestamp: new Date(),
        statusCode: context.statusCode,
        metadata: {
          rooms: rooms,
          handshakeHeaders: this.extractRelevantHeaders(context.client),
          validationErrors: context.validationErrors,
        },
      };

      // Emit the error event
      this.eventEmitter.emit(
        `${eventType}.${context.eventPattern}`,
        errorEvent,
      );

      this.logger.debug('Error event emitted', {
        eventType,
        eventPattern: context.eventPattern,
        errorCode: context.errorCode,
      });
    } catch (error) {
      // Don't throw to avoid disrupting error handling
      this.logger.error('Failed to emit error event', error);
    }
  }

  private extractRelevantHeaders(
    client: AuthenticatedSocket,
  ): Record<string, string> {
    const headers = client.handshake?.headers || {};
    const relevant: Record<string, string> = {};

    const allowedHeaders = [
      'user-agent',
      'origin',
      'referer',
      'accept-language',
      'x-forwarded-for',
      'x-real-ip',
    ];

    for (const header of allowedHeaders) {
      if (headers[header]) {
        relevant[header] = String(headers[header]);
      }
    }

    return relevant;
  }
}

import { Injectable, NestInterceptor, ExecutionContext, CallHandler, Logger } from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import type { Request } from 'express';
import type { Socket } from 'socket.io';
import type * as Sentry from '@sentry/node';

import { SentryClient } from '../../core/sentry-client';
import { extractRequestId, extractUserFromRequest } from '../../utils/http-context';
import { extractUserFromSocket, safeSerialize } from '../../utils/websocket-context';

/**
 * NestJS interceptor for Sentry integration
 * Adds breadcrumbs and performance monitoring
 */
@Injectable()
export class SentryInterceptor implements NestInterceptor {
  private readonly logger = new Logger(SentryInterceptor.name);
  private readonly client: SentryClient;

  constructor() {
    this.client = SentryClient.getInstance();
  }

  /**
   * Intercept requests
   */
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const contextType = context.getType();

    if (contextType === 'http') {
      return this.interceptHttp(context, next);
    } else if (contextType === 'ws') {
      return this.interceptWebSocket(context, next);
    }

    return next.handle();
  }

  /**
   * Intercept HTTP requests
   */
  private interceptHttp(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const startTime = Date.now();

    // Start transaction for performance monitoring
    const transactionName = `${request.method} ${request.route?.path || request.path}`;
    const transaction = this.client.startTransaction(transactionName, 'http.server');

    // Add request breadcrumb
    this.addRequestBreadcrumb(request);

    // Set user context if available
    const user = extractUserFromRequest(request);
    if (user) {
      this.client.setUser({
        id: user.id,
        email: user.email,
        username: user.username,
      });
    }

    // Set request ID as tag
    const requestId = extractRequestId(request);
    if (requestId) {
      this.client.setTags({ requestId });
    }

    return next.handle().pipe(
      tap(() => {
        // Add response breadcrumb on success
        const duration = Date.now() - startTime;
        this.addResponseBreadcrumb(request, 200, duration);

        // Finish transaction
        transaction.setStatus('ok');
        transaction.finish();
      }),
      catchError(error => {
        // Add error breadcrumb
        const duration = Date.now() - startTime;
        const status = error?.status || error?.statusCode || 500;
        this.addResponseBreadcrumb(request, status, duration);

        // Set transaction status
        transaction.setStatus('internal_error');
        transaction.setTag('error', 'true');
        transaction.setData('error.message', error?.message || 'Unknown error');
        transaction.finish();

        // Re-throw the error to be handled by the exception filter
        return throwError(() => error);
      }),
    );
  }

  /**
   * Intercept WebSocket events
   */
  private interceptWebSocket(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const wsContext = context.switchToWs();
    const client = wsContext.getClient<Socket>();
    const eventPattern = wsContext.getPattern();
    const data = wsContext.getData();
    const startTime = Date.now();

    // Start transaction for performance monitoring
    const transactionName = `WS ${eventPattern}`;
    const transaction = this.client.startTransaction(transactionName, 'websocket');

    // Add WebSocket event breadcrumb
    this.addWebSocketBreadcrumb(client, eventPattern, data);

    // Set user context if available
    const user = extractUserFromSocket(client);
    if (user) {
      this.client.setUser({
        id: user.id,
        email: user.email,
        username: user.username,
      });
    }

    // Set socket ID as tag
    this.client.setTags({
      socketId: client.id,
      namespace: client.nsp?.name || '/',
    });

    return next.handle().pipe(
      tap(() => {
        // Add success breadcrumb
        const duration = Date.now() - startTime;
        this.addWebSocketResponseBreadcrumb(client, eventPattern, 'success', duration);

        // Finish transaction
        transaction.setStatus('ok');
        transaction.finish();
      }),
      catchError(error => {
        // Add error breadcrumb
        const duration = Date.now() - startTime;
        this.addWebSocketResponseBreadcrumb(client, eventPattern, 'error', duration);

        // Set transaction status
        transaction.setStatus('internal_error');
        transaction.setTag('error', 'true');
        transaction.setData('error.message', error?.message || 'Unknown error');
        transaction.setData('error.code', error?.code || 'UNKNOWN');
        transaction.finish();

        // Re-throw the error to be handled by the exception filter
        return throwError(() => error);
      }),
    );
  }

  /**
   * Add request breadcrumb
   */
  private addRequestBreadcrumb(request: Request): void {
    try {
      this.client.addBreadcrumb({
        category: 'http.request',
        message: `${request.method} ${request.url}`,
        level: 'info' as const,
        type: 'http',
        data: {
          method: request.method,
          url: request.url,
          headers: this.sanitizeHeaders(request.headers),
          query: request.query,
          ip: request.ip,
        },
      });
    } catch (error) {
      this.logger.warn('Failed to add request breadcrumb', error);
    }
  }

  /**
   * Add response breadcrumb
   */
  private addResponseBreadcrumb(request: Request, status: number, duration: number): void {
    try {
      const level = status >= 400 ? 'error' : 'info';

      this.client.addBreadcrumb({
        category: 'http.response',
        message: `${request.method} ${request.url} [${status}] ${duration}ms`,
        level: level as Sentry.SeverityLevel,
        type: 'http',
        data: {
          method: request.method,
          url: request.url,
          statusCode: status,
          duration,
        },
      });
    } catch (error) {
      this.logger.warn('Failed to add response breadcrumb', error);
    }
  }

  /**
   * Sanitize headers for breadcrumb
   */
  private sanitizeHeaders(headers: Record<string, unknown>): Record<string, unknown> {
    const sanitized: Record<string, unknown> = {};
    const sensitiveHeaders = ['authorization', 'cookie', 'x-api-key', 'x-auth-token'];

    for (const [key, value] of Object.entries(headers)) {
      const lowerKey = key.toLowerCase();
      if (sensitiveHeaders.includes(lowerKey)) {
        sanitized[key] = '[REDACTED]';
      } else {
        sanitized[key] = value;
      }
    }

    return sanitized;
  }

  /**
   * Add WebSocket event breadcrumb
   */
  private addWebSocketBreadcrumb(client: Socket, eventPattern: string, data: unknown): void {
    try {
      this.client.addBreadcrumb({
        category: 'websocket.event',
        message: `WS ${eventPattern}`,
        level: 'info' as const,
        type: 'websocket',
        data: {
          eventPattern,
          socketId: client.id,
          namespace: client.nsp?.name || '/',
          rooms: Array.from(client.rooms || []),
          payload: safeSerialize(data),
          clientAddress: client.handshake?.address,
        },
      });
    } catch (error) {
      this.logger.warn('Failed to add WebSocket event breadcrumb', error);
    }
  }

  /**
   * Add WebSocket response breadcrumb
   */
  private addWebSocketResponseBreadcrumb(
    client: Socket,
    eventPattern: string,
    status: 'success' | 'error',
    duration: number,
  ): void {
    try {
      const level = status === 'error' ? 'error' : 'info';

      this.client.addBreadcrumb({
        category: 'websocket.response',
        message: `WS ${eventPattern} [${status}] ${duration}ms`,
        level: level as Sentry.SeverityLevel,
        type: 'websocket',
        data: {
          eventPattern,
          socketId: client.id,
          status,
          duration,
        },
      });
    } catch (error) {
      this.logger.warn('Failed to add WebSocket response breadcrumb', error);
    }
  }
}

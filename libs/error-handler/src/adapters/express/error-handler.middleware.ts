import type { Request, Response, NextFunction, RequestHandler, ErrorRequestHandler } from 'express';
import * as Sentry from '@sentry/node';

import type {
  ErrorHandlerConfig,
  ExpressErrorHandlerOptions,
  ErrorContext,
} from '../../interfaces/error-handler.interface';
import { SentryClient } from '../../core/sentry-client';
import {
  createHttpContext,
  extractRequestId,
  extractUserFromRequest,
} from '../../utils/http-context';

/**
 * Initialize Sentry for Express
 */
export function initializeSentry(app: unknown, config: ErrorHandlerConfig): void {
  const client = SentryClient.getInstance();

  if (!client.isInitialized()) {
    client.initialize(config);
  }

  // Setup Express error handler
  Sentry.setupExpressErrorHandler(app as Parameters<typeof Sentry.setupExpressErrorHandler>[0]);
}

/**
 * Express request tracking middleware
 */
export function createRequestMiddleware(options?: ExpressErrorHandlerOptions): RequestHandler {
  const client = SentryClient.getInstance();

  return (req: Request, res: Response, next: NextFunction): void => {
    // Skip ignored paths
    if (options?.ignorePaths) {
      const shouldIgnore = options.ignorePaths.some(pattern => {
        if (typeof pattern === 'string') {
          return req.path === pattern;
        }
        return pattern.test(req.path);
      });

      if (shouldIgnore) {
        return next();
      }
    }

    // Skip ignored methods
    if (options?.ignoreMethods?.includes(req.method)) {
      return next();
    }

    // Extract request ID
    const requestId = options?.requestIdHeader
      ? req.get(options.requestIdHeader) || generateRequestId()
      : extractRequestId(req) || generateRequestId();

    // Store request ID
    (req as Request & { id: string }).id = requestId;

    // Set request ID header in response
    res.setHeader('x-request-id', requestId);

    // Start transaction
    const transaction = client.startTransaction(
      `${req.method} ${req.route?.path || req.path}`,
      'http.server',
    );

    // Add transaction to request for later use
    (req as Request & { transaction: unknown }).transaction = transaction;

    // Set user context if available
    const user = extractUserFromRequest(req);
    if (user) {
      client.setUser({
        id: user.id,
        email: user.email,
        username: user.username,
      });
    }

    // Set tags
    client.setTags({
      requestId,
      method: req.method,
      path: req.path,
      host: req.hostname,
    });

    // Add request breadcrumb
    client.addBreadcrumb({
      category: 'http.request',
      message: `${req.method} ${req.url}`,
      level: 'info',
      type: 'http',
      data: {
        method: req.method,
        url: req.url,
        headers: sanitizeHeaders(req.headers),
        query: req.query,
        ip: req.ip,
      },
    });

    // Track response
    const originalSend = res.send;
    const originalJson = res.json;
    const startTime = Date.now();

    const finishTransaction = () => {
      const duration = Date.now() - startTime;

      // Add response breadcrumb
      client.addBreadcrumb({
        category: 'http.response',
        message: `${req.method} ${req.url} [${res.statusCode}] ${duration}ms`,
        level: res.statusCode >= 400 ? 'error' : 'info',
        type: 'http',
        data: {
          method: req.method,
          url: req.url,
          statusCode: res.statusCode,
          duration,
        },
      });

      // Finish transaction
      transaction.setStatus(res.statusCode < 400 ? 'ok' : 'internal_error');
      transaction.setData('http.response.status_code', res.statusCode);
      transaction.finish();
    };

    res.send = function (data: unknown): Response {
      finishTransaction();
      return originalSend.call(this, data);
    };

    res.json = function (data: unknown): Response {
      finishTransaction();
      return originalJson.call(this, data);
    };

    next();
  };
}

/**
 * Express error handler middleware
 */
export function createErrorMiddleware(options?: ExpressErrorHandlerOptions): ErrorRequestHandler {
  const client = SentryClient.getInstance();

  return (error: Error | unknown, req: Request, res: Response, next: NextFunction): void => {
    // Skip if headers already sent
    if (res.headersSent) {
      return next(error);
    }

    // Skip ignored paths
    if (options?.ignorePaths) {
      const shouldIgnore = options.ignorePaths.some(pattern => {
        if (typeof pattern === 'string') {
          return req.path === pattern;
        }
        return pattern.test(req.path);
      });

      if (shouldIgnore) {
        return next(error);
      }
    }

    // Create error context
    const errorContext = createErrorContext(req, options);

    // Capture to Sentry
    const eventId = client.captureException(error, errorContext);

    // Log error
    console.error(`Error captured: ${eventId}`, {
      path: req.url,
      method: req.method,
      error: error instanceof Error ? error.message : error,
    });

    // Finish transaction if exists
    const transaction = (req as Request & { transaction?: unknown }).transaction;
    if (transaction && typeof transaction === 'object' && 'finish' in transaction) {
      if ('setStatus' in transaction && typeof transaction.setStatus === 'function') {
        transaction.setStatus('internal_error');
      }
      if (typeof transaction.finish === 'function') {
        transaction.finish();
      }
    }

    // Send error response
    sendErrorResponse(error, req, res, eventId, options);
  };
}

/**
 * Create async error wrapper
 */
export function asyncErrorWrapper(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Create error context from request
 */
function createErrorContext(req: Request, options?: ExpressErrorHandlerOptions): ErrorContext {
  const httpContext = createHttpContext(req);
  const requestId = (req as Request & { id?: string }).id || extractRequestId(req);
  const user = extractUserFromRequest(req);

  const context: ErrorContext = {
    extra: {
      request: httpContext,
    },
    tags: {
      method: req.method,
      path: req.path,
      host: req.hostname,
    },
  };

  if (requestId) {
    context.requestId = requestId;
    context.tags!.requestId = requestId;
  }

  if (user) {
    context.user = {
      id: user.id,
      email: user.email,
      username: user.username,
    };
  }

  // Add body if configured
  if (options?.captureRequestBody && req.body) {
    context.extra!.requestBody = sanitizeBody(req.body);
  }

  return context;
}

/**
 * Send error response
 */
function sendErrorResponse(
  error: Error | unknown,
  req: Request,
  res: Response,
  eventId: string,
  options?: ExpressErrorHandlerOptions,
): void {
  const status = getErrorStatus(error);
  const message = getErrorMessage(error);

  // Use custom formatter if provided
  if (options?.errorResponseFormatter) {
    const formatted = options.errorResponseFormatter(
      error instanceof Error ? error : new Error(String(error)),
      req,
    );
    res.status(status).json(formatted);
    return;
  }

  const errorResponse = {
    message,
    status,
    timestamp: new Date().toISOString(),
    eventId: eventId || undefined,
    details:
      options?.exposeErrorDetails && error instanceof Error
        ? {
            name: error.name,
            stack: process.env.NODE_ENV !== 'production' ? error.stack : undefined,
          }
        : undefined,
  };

  res.status(status).json({ error: errorResponse });
}

/**
 * Get error status code
 */
function getErrorStatus(error: unknown): number {
  if (error && typeof error === 'object') {
    const err = error as Record<string, unknown>;
    if ('status' in err && typeof err.status === 'number') {
      return err.status;
    }
    if ('statusCode' in err && typeof err.statusCode === 'number') {
      return err.statusCode;
    }
  }
  return 500;
}

/**
 * Get error message
 */
function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as Record<string, unknown>).message);
  }
  return 'Internal Server Error';
}

/**
 * Generate request ID
 */
function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Sanitize headers
 */
function sanitizeHeaders(headers: Record<string, unknown>): Record<string, unknown> {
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
 * Sanitize request body
 */
function sanitizeBody(body: unknown): unknown {
  if (!body || typeof body !== 'object') {
    return body;
  }

  const sensitiveFields = [
    'password',
    'token',
    'secret',
    'apiKey',
    'api_key',
    'access_token',
    'refresh_token',
  ];

  const sanitized = { ...body } as Record<string, unknown>;

  for (const field of sensitiveFields) {
    if (field in sanitized) {
      sanitized[field] = '[REDACTED]';
    }
  }

  return sanitized;
}

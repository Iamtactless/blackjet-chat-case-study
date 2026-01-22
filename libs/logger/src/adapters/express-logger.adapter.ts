import { generateUUID } from '@blackjet/uuid';
import { NextFunction, Request, Response } from 'express';

import { beginLogScope } from '../log-context';
import { Logger } from '../logger';

/**
 * Express middleware that sets up request logging context
 * @param serviceName Name of the service for logging
 * @returns Express middleware function
 */
export function expressRequestLogger(serviceName: string) {
  const logger = new Logger(serviceName);

  return (req: Request, res: Response, next: NextFunction) => {
    // Generate a unique request ID or use existing one from headers
    const requestId = (req.headers['x-request-id'] as string) || generateUUID();

    // Set request ID in response headers for tracing
    res.setHeader('x-request-id', requestId);

    // Get service container ID (e.g., pod name in Kubernetes)
    const containerId = process.env.HOSTNAME || 'local';

    // Extract useful context from the request
    const customContext = {
      method: req.method,
      url: req.originalUrl || req.url,
      ip: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent'],
    };

    // Log the request
    logger.http(`Request received: ${req.method} ${req.originalUrl || req.url}`, customContext);

    // Record response data
    const originalEnd = res.end;
    const originalWrite = res.write;
    let responseBody = '';

    // Only capture response body for non-binary responses when appropriate
    if (
      process.env.LOG_RESPONSE_BODY === 'true' &&
      res.getHeader('content-type')?.toString().includes('application/json')
    ) {
      res.write = function (chunk: unknown, ...args: unknown[]) {
        if (Buffer.isBuffer(chunk)) {
          responseBody += chunk.toString('utf8');
        } else if (typeof chunk === 'string') {
          responseBody += chunk;
        }
        return originalWrite.apply(res, args as unknown as Parameters<typeof originalWrite>);
      };
    }

    // Capture response metrics when the response finishes
    res.end = function (...args: unknown[]) {
      const result = originalEnd.apply(res, args as unknown as Parameters<typeof originalEnd>);

      const logContext: Record<string, unknown> = {
        method: req.method,
        url: req.originalUrl || req.url,
        statusCode: res.statusCode,
        statusMessage: res.statusMessage,
      };

      // Include response body if captured and not too large
      if (responseBody && responseBody.length < 10000) {
        try {
          logContext.response = JSON.parse(responseBody);
        } catch {
          // If not valid JSON, include as string if not too large
          if (responseBody.length < 1000) {
            logContext.response = responseBody;
          }
        }
      }

      logger.http(
        `Request completed: ${req.method} ${req.originalUrl || req.url} - ${res.statusCode}`,
        logContext,
      );

      return result;
    };

    // Run the next handler within the logging context
    return beginLogScope(requestId, containerId, customContext, () => next());
  };
}

/**
 * Express error middleware for logging errors
 * @param serviceName Name of the service for logging
 * @returns Express error middleware function
 */
export function expressErrorLogger(serviceName: string) {
  const logger = new Logger(serviceName);

  return (err: Error, req: Request, res: Response, next: NextFunction) => {
    logger.error(`Unhandled error: ${err.message}`, {
      error: err,
      method: req.method,
      url: req.originalUrl || req.url,
      ip: req.ip || req.socket.remoteAddress,
    });

    next(err);
  };
}

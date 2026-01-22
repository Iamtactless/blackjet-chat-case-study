import type { Request } from 'express';

import type { HttpContext } from '../interfaces/error-handler.interface';
import type { RequestUser } from '../types';
import { isObject, getProperty } from '../types';

/**
 * Create HTTP context from Express request
 */
export function createHttpContext(req: unknown): HttpContext {
  if (!req || typeof req !== 'object') {
    return {};
  }

  const request = req as Request;

  const context: HttpContext = {
    method: request.method,
    url: request.originalUrl || request.url,
    headers: sanitizeHeaders(request.headers),
    query: request.query,
    params: request.params,
    ip: getClientIp(request),
    userAgent: request.get('user-agent'),
    referer: request.get('referer'),
    protocol: request.protocol,
    hostname: request.hostname,
    path: request.path,
  };

  // Add status code if available (from response)
  if ('statusCode' in request) {
    context.statusCode = (request as unknown as { statusCode: number }).statusCode;
  }

  // Add body if it's safe to include
  if (request.body && shouldIncludeBody(request)) {
    context.body = sanitizeBody(request.body);
  }

  return context;
}

/**
 * Get client IP from request
 */
function getClientIp(req: Request): string {
  // Check for forwarded IP
  const forwarded = req.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }

  // Check for real IP
  const realIp = req.get('x-real-ip');
  if (realIp) {
    return realIp;
  }

  // Fall back to socket remote address
  return req.ip || req.socket?.remoteAddress || '';
}

/**
 * Sanitize headers for context
 */
function sanitizeHeaders(
  headers: Record<string, string | string[] | undefined>,
): Record<string, string | string[]> {
  const sanitized: Record<string, string | string[]> = {};
  const excludeHeaders = ['authorization', 'cookie', 'x-api-key', 'x-auth-token'];

  for (const [key, value] of Object.entries(headers)) {
    if (value === undefined) {
      continue;
    }

    const lowerKey = key.toLowerCase();
    if (excludeHeaders.includes(lowerKey)) {
      sanitized[key] = '[REDACTED]';
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

/**
 * Check if body should be included in context
 */
function shouldIncludeBody(req: Request): boolean {
  // Don't include body for file uploads
  const contentType = req.get('content-type');
  if (contentType?.includes('multipart/form-data')) {
    return false;
  }

  // Don't include large bodies
  const contentLength = parseInt(req.get('content-length') || '0', 10);
  if (contentLength > 10000) {
    // 10KB limit
    return false;
  }

  // Don't include bodies for specific paths
  const sensitivePathPatterns = [/\/auth\//, /\/login/, /\/password/, /\/token/];

  const path = req.path;
  if (sensitivePathPatterns.some(pattern => pattern.test(path))) {
    return false;
  }

  return true;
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
    'credit_card',
    'card_number',
    'cvv',
  ];

  const sanitized = { ...body } as Record<string, unknown>;

  for (const field of sensitiveFields) {
    if (field in sanitized) {
      sanitized[field] = '[REDACTED]';
    }

    // Also check for variations (camelCase, snake_case, etc.)
    const variations = [
      field,
      field.toLowerCase(),
      field.toUpperCase(),
      toCamelCase(field),
      toSnakeCase(field),
    ];

    for (const variation of variations) {
      if (variation in sanitized) {
        sanitized[variation] = '[REDACTED]';
      }
    }
  }

  return sanitized;
}

/**
 * Convert string to camelCase
 */
function toCamelCase(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

/**
 * Convert string to snake_case
 */
function toSnakeCase(str: string): string {
  return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
}

/**
 * Create HTTP context from NestJS execution context
 */
export function createHttpContextFromNestJS(context: unknown): HttpContext {
  if (!context || typeof context !== 'object') {
    return {};
  }

  // Check if it's an HTTP context
  if ('switchToHttp' in context && typeof context.switchToHttp === 'function') {
    const httpContext = (
      context as { switchToHttp: () => { getRequest: () => unknown } }
    ).switchToHttp();
    const request = httpContext.getRequest();
    return createHttpContext(request);
  }

  return {};
}

/**
 * Extract request ID from various sources
 */
export function extractRequestId(req: unknown): string | undefined {
  if (!req || typeof req !== 'object') {
    return undefined;
  }

  const request = req as Request & { id?: string; requestId?: string };

  // Check common request ID headers
  const requestIdHeaders = ['x-request-id', 'x-correlation-id', 'x-trace-id', 'request-id'];

  for (const header of requestIdHeaders) {
    const value = request.get?.(header);
    if (value) {
      return value;
    }
  }

  // Check request properties
  if (request.id) {
    return request.id;
  }

  if (request.requestId) {
    return request.requestId;
  }

  return undefined;
}

/**
 * Extract user info from request
 */
export function extractUserFromRequest(req: unknown): RequestUser | undefined {
  if (!isObject(req)) {
    return undefined;
  }

  // Check for user in request (common with passport)
  const user = getProperty<unknown>(req, 'user');
  if (user && isObject(user)) {
    const id =
      getProperty<string | number>(user, 'id') ||
      getProperty<string | number>(user, '_id') ||
      getProperty<string | number>(user, 'userId');

    if (id) {
      return {
        id,
        email: getProperty<string>(user, 'email'),
        username: getProperty<string>(user, 'username') || getProperty<string>(user, 'name'),
      };
    }
  }

  // Check for user in session
  const session = getProperty<unknown>(req, 'session');
  if (isObject(session)) {
    const sessionUser = getProperty<unknown>(session, 'user');
    if (isObject(sessionUser)) {
      const id =
        getProperty<string | number>(sessionUser, 'id') ||
        getProperty<string | number>(sessionUser, '_id') ||
        getProperty<string | number>(sessionUser, 'userId');

      if (id) {
        return {
          id,
          email: getProperty<string>(sessionUser, 'email'),
          username:
            getProperty<string>(sessionUser, 'username') ||
            getProperty<string>(sessionUser, 'name'),
        };
      }
    }
  }

  return undefined;
}

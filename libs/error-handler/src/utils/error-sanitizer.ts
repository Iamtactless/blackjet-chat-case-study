import { isObject, isString, cloneDeep } from 'lodash';

import type { SecurityConfig } from '../interfaces/error-handler.interface';

/**
 * Redacted value placeholder
 */
const REDACTED = '[REDACTED]';

/**
 * Sanitize error object to remove PII
 */
export function sanitizeError(error: unknown, config: SecurityConfig): unknown {
  if (!config.enablePiiFiltering) {
    return error;
  }

  const sanitized = cloneDeep(error);
  return sanitizeValue(sanitized, config, 0);
}

/**
 * Recursively sanitize a value
 */
function sanitizeValue(value: unknown, config: SecurityConfig, depth: number): unknown {
  // Check max depth
  if (depth > (config.maxDepth || 10)) {
    return '[MAX_DEPTH_EXCEEDED]';
  }

  // Handle null/undefined
  if (value === null || value === undefined) {
    return value;
  }

  // Handle strings
  if (isString(value)) {
    return sanitizeString(value, config);
  }

  // Handle arrays
  if (Array.isArray(value)) {
    return value.map(item => sanitizeValue(item, config, depth + 1));
  }

  // Handle objects
  if (isObject(value)) {
    return sanitizeObject(value as Record<string, unknown>, config, depth);
  }

  // Return primitive values as-is
  return value;
}

/**
 * Sanitize string value
 */
function sanitizeString(str: string, config: SecurityConfig): string {
  let sanitized = str;

  // Truncate if too long
  if (config.maxStringLength && sanitized.length > config.maxStringLength) {
    sanitized = sanitized.substring(0, config.maxStringLength) + '...[TRUNCATED]';
  }

  // Apply redaction patterns
  if (config.redactedPatterns) {
    config.redactedPatterns.forEach(pattern => {
      sanitized = sanitized.replace(pattern, REDACTED);
    });
  }

  // Sanitize SQL queries
  if (config.sanitizeSql && looksLikeSql(sanitized)) {
    sanitized = sanitizeSqlQuery(sanitized);
  }

  // Sanitize URLs
  if (config.sanitizeUrls && looksLikeUrl(sanitized)) {
    sanitized = sanitizeUrl(sanitized);
  }

  return sanitized;
}

/**
 * Sanitize object
 */
function sanitizeObject(
  obj: Record<string, unknown>,
  config: SecurityConfig,
  depth: number,
): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(obj)) {
    // Check if key should be redacted
    if (shouldRedactField(key, config.redactedFields)) {
      sanitized[key] = REDACTED;
      continue;
    }

    // Handle special cases
    if (key === 'stack' && isString(value)) {
      sanitized[key] = sanitizeStackTrace(value as string, config);
    } else if (key === 'headers' && isObject(value)) {
      sanitized[key] = sanitizeHeaders(value as Record<string, unknown>, config);
    } else if (key === 'body' && isObject(value)) {
      sanitized[key] = sanitizeBody(value as Record<string, unknown>, config, depth);
    } else if (key === 'query' && isObject(value)) {
      sanitized[key] = sanitizeQuery(value as Record<string, unknown>, config, depth);
    } else {
      sanitized[key] = sanitizeValue(value, config, depth + 1);
    }
  }

  return sanitized;
}

/**
 * Check if field should be redacted
 */
function shouldRedactField(fieldName: string, redactedFields?: string[]): boolean {
  if (!redactedFields) {
    return false;
  }

  const lowerFieldName = fieldName.toLowerCase();
  return redactedFields.some(field => {
    const lowerField = field.toLowerCase();
    return (
      lowerFieldName === lowerField ||
      lowerFieldName.includes(lowerField) ||
      (lowerField.includes('*') && new RegExp(lowerField.replace('*', '.*')).test(lowerFieldName))
    );
  });
}

/**
 * Sanitize headers
 */
function sanitizeHeaders(
  headers: Record<string, unknown>,
  config: SecurityConfig,
): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};
  const sensitiveHeaders = [
    'authorization',
    'cookie',
    'x-api-key',
    'x-auth-token',
    'x-csrf-token',
    'x-forwarded-for',
    'x-real-ip',
  ];

  for (const [key, value] of Object.entries(headers)) {
    const lowerKey = key.toLowerCase();
    if (sensitiveHeaders.includes(lowerKey) || shouldRedactField(key, config.redactedFields)) {
      sanitized[key] = REDACTED;
    } else if (isString(value)) {
      sanitized[key] = sanitizeString(value, config);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

/**
 * Sanitize request body
 */
function sanitizeBody(
  body: Record<string, unknown>,
  config: SecurityConfig,
  depth: number,
): Record<string, unknown> {
  return sanitizeObject(body, config, depth + 1);
}

/**
 * Sanitize query parameters
 */
function sanitizeQuery(
  query: Record<string, unknown>,
  config: SecurityConfig,
  depth: number,
): Record<string, unknown> {
  return sanitizeObject(query, config, depth + 1);
}

/**
 * Sanitize stack trace
 */
function sanitizeStackTrace(stack: string, config: SecurityConfig): string {
  // Remove file paths that might contain usernames
  let sanitized = stack.replace(/\/Users\/[^/]+/g, '/Users/[REDACTED]');
  sanitized = sanitized.replace(/\/home\/[^/]+/g, '/home/[REDACTED]');
  sanitized = sanitized.replace(/C:\\Users\\[^\\]+/g, 'C:\\Users\\[REDACTED]');

  // Apply general string sanitization
  return sanitizeString(sanitized, config);
}

/**
 * Check if string looks like SQL
 */
function looksLikeSql(str: string): boolean {
  const sqlKeywords = [
    'SELECT',
    'INSERT',
    'UPDATE',
    'DELETE',
    'FROM',
    'WHERE',
    'JOIN',
    'INNER',
    'LEFT',
    'RIGHT',
    'OUTER',
    'CREATE',
    'DROP',
    'ALTER',
    'TABLE',
    'DATABASE',
    'INDEX',
  ];

  const upperStr = str.toUpperCase();
  return sqlKeywords.some(keyword => upperStr.includes(keyword));
}

/**
 * Sanitize SQL query
 */
function sanitizeSqlQuery(sql: string): string {
  // Replace string literals
  let sanitized = sql.replace(/'[^']*'/g, "'[REDACTED]'");
  sanitized = sanitized.replace(/"[^"]*"/g, '"[REDACTED]"');

  // Replace numeric values that might be IDs
  sanitized = sanitized.replace(/\b\d{4,}\b/g, '[REDACTED_ID]');

  // Replace email-like patterns
  sanitized = sanitized.replace(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    '[REDACTED_EMAIL]',
  );

  return sanitized;
}

/**
 * Check if string looks like URL
 */
function looksLikeUrl(str: string): boolean {
  return /^https?:\/\//.test(str) || /^[a-z]+:\/\//.test(str);
}

/**
 * Sanitize URL
 */
function sanitizeUrl(url: string): string {
  try {
    const urlObj = new URL(url);

    // Redact username and password
    if (urlObj.username) {
      urlObj.username = REDACTED;
    }
    if (urlObj.password) {
      urlObj.password = REDACTED;
    }

    // Redact sensitive query parameters
    const sensitiveParams = [
      'token',
      'key',
      'secret',
      'password',
      'api_key',
      'access_token',
      'refresh_token',
      'auth',
      'session',
    ];

    const searchParams = new URLSearchParams(urlObj.search);
    searchParams.forEach((value, key) => {
      const lowerKey = key.toLowerCase();
      if (sensitiveParams.some(param => lowerKey.includes(param))) {
        searchParams.set(key, REDACTED);
      }
    });
    urlObj.search = searchParams.toString();

    return urlObj.toString();
  } catch {
    // If URL parsing fails, return original with basic sanitization
    return url.replace(
      /[?&](token|key|secret|password|api_key|access_token|refresh_token|auth|session)=[^&]*/gi,
      '$1=' + REDACTED,
    );
  }
}

/**
 * Create a safe error object for logging
 */
export function createSafeError(error: unknown, config: SecurityConfig): Error {
  let safeError: Error;

  if (error instanceof Error) {
    safeError = new Error(sanitizeString(error.message, config));
    safeError.name = error.name;
    if (error.stack) {
      safeError.stack = sanitizeStackTrace(error.stack, config);
    }
  } else if (isString(error)) {
    safeError = new Error(sanitizeString(error as string, config));
  } else {
    safeError = new Error(sanitizeString(String(error), config));
  }

  return safeError;
}

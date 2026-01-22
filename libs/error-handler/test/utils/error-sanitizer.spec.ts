import { describe, it, expect } from 'vitest';

import { sanitizeError, createSafeError } from '../../src/utils/error-sanitizer';
import type { SecurityConfig } from '../../src/interfaces/error-handler.interface';

describe('ErrorSanitizer', () => {
  const defaultSecurityConfig: SecurityConfig = {
    enablePiiFiltering: true,
    redactedFields: ['password', 'token', 'apiKey'],
    redactedPatterns: [
      /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g, // Credit card
      /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, // Email
    ],
    maxDepth: 10,
    maxStringLength: 1000,
    sanitizeSql: true,
    sanitizeUrls: true,
  };

  describe('sanitizeError', () => {
    it('should not sanitize if PII filtering is disabled', () => {
      const error = {
        message: 'Error with email@example.com',
        password: 'secret123',
      };

      const config = { ...defaultSecurityConfig, enablePiiFiltering: false };
      const sanitized = sanitizeError(error, config);

      expect(sanitized).toEqual(error);
    });

    it('should redact sensitive fields', () => {
      const error = {
        message: 'Login failed',
        password: 'secret123',
        token: 'jwt-token',
        apiKey: 'api-key-123',
        username: 'john',
      };

      const sanitized = sanitizeError(error, defaultSecurityConfig) as Record<string, unknown>;

      expect(sanitized.password).toBe('[REDACTED]');
      expect(sanitized.token).toBe('[REDACTED]');
      expect(sanitized.apiKey).toBe('[REDACTED]');
      expect(sanitized.username).toBe('john');
    });

    it('should redact patterns in strings', () => {
      const error = {
        message: 'Payment failed for card 4111-1111-1111-1111',
        email: 'Contact user@example.com for details',
      };

      const sanitized = sanitizeError(error, defaultSecurityConfig) as Record<string, unknown>;

      expect(sanitized.message).toBe('Payment failed for card [REDACTED]');
      expect(sanitized.email).toBe('Contact [REDACTED] for details');
    });

    it('should truncate long strings', () => {
      const longString = 'a'.repeat(2000);
      const error = { message: longString };

      const config = { ...defaultSecurityConfig, maxStringLength: 100 };
      const sanitized = sanitizeError(error, config) as Record<string, unknown>;

      expect((sanitized.message as string).length).toBeLessThanOrEqual(115); // 100 + '...[TRUNCATED]'
      expect(sanitized.message).toContain('[TRUNCATED]');
    });

    it('should handle max depth', () => {
      const deepObject: Record<string, unknown> = { level1: {} };
      let current = deepObject.level1 as Record<string, unknown>;

      for (let i = 2; i <= 15; i++) {
        current.next = {};
        current = current.next as Record<string, unknown>;
      }

      const config = { ...defaultSecurityConfig, maxDepth: 5 };
      const sanitized = sanitizeError(deepObject, config) as Record<string, unknown>;

      // Check that deep nesting is limited
      let depth = 0;
      let obj = sanitized;
      while (obj && typeof obj === 'object') {
        depth++;
        obj = (obj as Record<string, unknown>).level1 || (obj as Record<string, unknown>).next;
        if (depth > 6) break;
      }

      expect(depth).toBeLessThanOrEqual(6);
    });

    it('should sanitize SQL queries', () => {
      const error = {
        query: "SELECT * FROM users WHERE email = 'john@example.com' AND id = 12345",
      };

      const sanitized = sanitizeError(error, defaultSecurityConfig) as Record<string, unknown>;

      expect(sanitized.query).toContain('[REDACTED]');
      expect(sanitized.query).not.toContain('john@example.com');
      expect(sanitized.query).toContain('[REDACTED_ID]');
    });

    it('should sanitize URLs', () => {
      const error = {
        url: 'https://user:password@example.com/api?token=secret&key=123',
      };

      const sanitized = sanitizeError(error, defaultSecurityConfig) as Record<string, unknown>;
      const sanitizedUrl = sanitized.url as string;

      expect(sanitizedUrl).toContain('[REDACTED]');
      expect(sanitizedUrl).not.toContain('password');
      expect(sanitizedUrl).not.toContain('secret');
    });

    it('should sanitize headers', () => {
      const error = {
        headers: {
          authorization: 'Bearer token123',
          cookie: 'session=abc123',
          'x-api-key': 'api-key-value',
          'content-type': 'application/json',
        },
      };

      const sanitized = sanitizeError(error, defaultSecurityConfig) as Record<string, unknown>;
      const headers = sanitized.headers as Record<string, unknown>;

      expect(headers.authorization).toBe('[REDACTED]');
      expect(headers.cookie).toBe('[REDACTED]');
      expect(headers['x-api-key']).toBe('[REDACTED]');
      expect(headers['content-type']).toBe('application/json');
    });

    it('should sanitize stack traces', () => {
      const error = {
        stack: `Error: Test error
          at /Users/johndoe/project/file.js:10:5
          at /home/ubuntu/app/index.js:20:10
          at C:\\Users\\Admin\\Desktop\\app.js:30:15`,
      };

      const sanitized = sanitizeError(error, defaultSecurityConfig) as Record<string, unknown>;
      const stack = sanitized.stack as string;

      expect(stack).toContain('/Users/[REDACTED]');
      expect(stack).toContain('/home/[REDACTED]');
      expect(stack).toContain('C:\\Users\\[REDACTED]');
      expect(stack).not.toContain('johndoe');
      expect(stack).not.toContain('ubuntu');
      expect(stack).not.toContain('Admin');
    });

    it('should handle arrays', () => {
      const error = {
        items: [{ password: 'secret1' }, { password: 'secret2' }, { username: 'john' }],
      };

      const sanitized = sanitizeError(error, defaultSecurityConfig) as Record<string, unknown>;
      const items = sanitized.items as Array<Record<string, unknown>>;

      expect(items[0].password).toBe('[REDACTED]');
      expect(items[1].password).toBe('[REDACTED]');
      expect(items[2].username).toBe('john');
    });

    it('should handle null and undefined values', () => {
      const error = {
        nullValue: null,
        undefinedValue: undefined,
        password: null,
      };

      const sanitized = sanitizeError(error, defaultSecurityConfig) as Record<string, unknown>;

      expect(sanitized.nullValue).toBeNull();
      expect(sanitized.undefinedValue).toBeUndefined();
      expect(sanitized.password).toBe('[REDACTED]');
    });
  });

  describe('createSafeError', () => {
    it('should create safe error from Error instance', () => {
      const error = new Error('Error with email@example.com');
      error.stack = '/Users/johndoe/project/file.js:10:5';

      const safeError = createSafeError(error, defaultSecurityConfig);

      expect(safeError).toBeInstanceOf(Error);
      expect(safeError.message).toBe('Error with [REDACTED]');
      expect(safeError.stack).toContain('/Users/[REDACTED]');
    });

    it('should create safe error from string', () => {
      const error = 'Error with email test@example.com';

      const safeError = createSafeError(error, defaultSecurityConfig);

      expect(safeError).toBeInstanceOf(Error);
      expect(safeError.message).toBe('Error with email [REDACTED]');
    });

    it('should create safe error from unknown type', () => {
      const error = { custom: 'object' };

      const safeError = createSafeError(error, defaultSecurityConfig);

      expect(safeError).toBeInstanceOf(Error);
      expect(safeError.message).toBe('[object Object]');
    });
  });
});

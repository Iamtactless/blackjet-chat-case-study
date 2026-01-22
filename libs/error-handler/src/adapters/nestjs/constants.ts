/**
 * Injection token for error handler configuration
 */
export const ERROR_HANDLER_CONFIG = Symbol('ERROR_HANDLER_CONFIG');

/**
 * Injection token for error handler service
 */
export const ERROR_HANDLER_SERVICE = Symbol('ERROR_HANDLER_SERVICE');

/**
 * Metadata keys
 */
export const METADATA_KEYS = {
  SENTRY_SKIP: 'sentry:skip',
  SENTRY_CONTEXT: 'sentry:context',
  SENTRY_METADATA: 'sentry:metadata',
  SENTRY_TRACE: 'sentry:trace',
} as const;

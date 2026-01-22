import type * as Sentry from '@sentry/node';
import type { Request } from 'express';

/**
 * Error severity levels aligned with Sentry
 */
export enum ErrorSeverity {
  FATAL = 'fatal',
  ERROR = 'error',
  WARNING = 'warning',
  INFO = 'info',
  DEBUG = 'debug',
}

/**
 * Configuration options for the error handler
 */
export interface ErrorHandlerConfig {
  /** Sentry Data Source Name */
  dsn: string;
  /** Current environment (development, staging, production) */
  environment?: string;
  /** Release version */
  release?: string;
  /** Sample rate for error events (0-1) */
  sampleRate?: number;
  /** Sample rate for performance monitoring (0-1) */
  tracesSampleRate?: number;
  /** Enable debug mode */
  debug?: boolean;
  /** Server name */
  serverName?: string;
  /** List of URLs/patterns to ignore */
  ignoreErrors?: Array<string | RegExp>;
  /** List of transaction names to ignore */
  ignoreTransactions?: Array<string | RegExp>;
  /** Maximum breadcrumbs to capture */
  maxBreadcrumbs?: number;
  /** Attach stack trace to messages */
  attachStacktrace?: boolean;
  /** Before send hook for filtering events */
  beforeSend?: (event: ErrorEvent, hint: unknown) => ErrorEvent | null;
  /** Custom transport options */
  transportOptions?: {
    headers?: Record<string, string>;
  };
  /** Enable performance monitoring */
  enableTracing?: boolean;
  /** Enable automatic session tracking */
  autoSessionTracking?: boolean;
  /** Session tracking interval in ms */
  sessionTrackingIntervalMillis?: number;
  /** Integrations configuration */
  integrations?: SentryIntegrationConfig[];
  /** Custom tags to be sent with every event */
  initialTags?: Record<string, string>;
  /** Security options */
  security?: SecurityConfig;
  allowedErrorCodes?: string[];
}

/**
 * Security configuration for PII protection
 */
export interface SecurityConfig {
  /** Enable PII filtering */
  enablePiiFiltering?: boolean;
  /** Fields to redact from errors */
  redactedFields?: string[];
  /** Patterns to redact from error messages */
  redactedPatterns?: RegExp[];
  /** Maximum depth for object serialization */
  maxDepth?: number;
  /** Maximum string length in errors */
  maxStringLength?: number;
  /** Sanitize SQL queries */
  sanitizeSql?: boolean;
  /** Sanitize URLs */
  sanitizeUrls?: boolean;
}

/**
 * Sentry integration configuration
 */
export interface SentryIntegrationConfig {
  name: string;
  options?: Record<string, unknown>;
}

/**
 * Error context that will be sent with the error
 */
export interface ErrorContext {
  /** User information */
  user?: Sentry.User;
  /** Custom tags */
  tags?: Record<string, string>;
  /** Extra context data */
  extra?: Record<string, unknown>;
  /** Breadcrumbs trail */
  breadcrumbs?: Breadcrumb[];
  /** Request ID for tracing */
  requestId?: string;
  /** Session ID */
  sessionId?: string;
  /** Transaction name */
  transaction?: string;
  /** Fingerprint for grouping */
  fingerprint?: string[];
  /** Error level */
  level?: ErrorSeverity;
}

/**
 * Breadcrumb for tracking user actions
 */
export interface Breadcrumb {
  timestamp?: number;
  message?: string;
  category?: string;
  level?: Sentry.SeverityLevel;
  type?: string;
  data?: Record<string, unknown>;
}

/**
 * HTTP context from request
 */
export interface HttpContext {
  method?: string;
  url?: string;
  statusCode?: number;
  headers?: Record<string, string | string[]>;
  query?: Record<string, unknown>;
  params?: Record<string, unknown>;
  body?: unknown;
  ip?: string;
  userAgent?: string;
  referer?: string;
  protocol?: string;
  hostname?: string;
  path?: string;
}

/**
 * Error event structure
 */
export interface ErrorEvent {
  event_id?: string;
  message?: string;
  level?: Sentry.SeverityLevel;
  platform?: string;
  logger?: string;
  transaction?: string;
  server_name?: string;
  release?: string;
  dist?: string;
  environment?: string;
  fingerprint?: string[];
  exception?: {
    values?: Array<{
      type?: string;
      value?: string;
      stacktrace?: unknown;
      mechanism?: unknown;
    }>;
  };
  request?: HttpContext;
  user?: Sentry.User;
  tags?: Record<string, string>;
  extra?: Record<string, unknown>;
  breadcrumbs?: Breadcrumb[];
  contexts?: Record<string, unknown>;
}

/**
 * Main error handler interface
 */
export interface IErrorHandler {
  /**
   * Initialize the error handler
   */
  initialize(config: ErrorHandlerConfig): void;

  /**
   * Capture an exception
   */
  captureException(error: Error | unknown, context?: ErrorContext): string;

  /**
   * Capture a message
   */
  captureMessage(message: string, level?: ErrorSeverity, context?: ErrorContext): string;

  /**
   * Set user context
   */
  setUser(user: Sentry.User | null): void;

  /**
   * Set tags
   */
  setTags(tags: Record<string, string>): void;

  /**
   * Set extra context
   */
  setExtra(key: string, value: unknown): void;

  /**
   * Add breadcrumb
   */
  addBreadcrumb(breadcrumb: Breadcrumb): void;

  /**
   * Clear breadcrumbs
   */
  clearBreadcrumbs(): void;

  /**
   * Start a transaction for performance monitoring
   */
  startTransaction(name: string, op?: string): unknown;

  /**
   * Flush events to Sentry
   */
  flush(timeout?: number): Promise<boolean>;

  /**
   * Close the client
   */
  close(timeout?: number): Promise<boolean>;

  /**
   * Get the Sentry client
   */
  getClient(): unknown | undefined;

  /**
   * Get current hub (deprecated)
   * @deprecated Hub API is deprecated in v8, use getCurrentScope() instead
   */
  getHub(): null;

  /**
   * Get current scope
   */
  getCurrentScope(): Sentry.Scope;

  /**
   * With scope callback
   */
  withScope(callback: (scope: Sentry.Scope) => void): void;

  /**
   * Configure scope
   */
  configureScope(callback: (scope: Sentry.Scope) => void): void;
}

/**
 * Express error handler middleware options
 */
export interface ExpressErrorHandlerOptions {
  /** Whether to capture request body */
  captureRequestBody?: boolean;
  /** Whether to capture response body */
  captureResponseBody?: boolean;
  /** Maximum body size to capture */
  maxBodySize?: number;
  /** Request ID header name */
  requestIdHeader?: string;
  /** Whether to expose error details in response */
  exposeErrorDetails?: boolean;
  /** Custom error response formatter */
  errorResponseFormatter?: (error: Error, req: Request) => unknown;
  /** Paths to ignore */
  ignorePaths?: Array<string | RegExp>;
  /** Methods to ignore */
  ignoreMethods?: string[];
}

/**
 * NestJS error handler module options
 */
export interface NestErrorHandlerModuleOptions {
  /** Error handler configuration */
  config: ErrorHandlerConfig;
  /** Whether to use global filters */
  useGlobalFilters?: boolean;
  /** Whether to use global interceptors */
  useGlobalInterceptors?: boolean;
  /** Whether to use global WebSocket filters */
  useGlobalWebSocketFilters?: boolean;
  /** Custom exception filters */
  filters?: unknown[];
  /** Custom interceptors */
  interceptors?: unknown[];
  /** Custom WebSocket exception filters */
  webSocketFilters?: unknown[];
}

/**
 * Error metadata for enhanced context
 */
export interface ErrorMetadata {
  /** Module where error occurred */
  module?: string;
  /** Service where error occurred */
  service?: string;
  /** Method where error occurred */
  method?: string;
  /** Additional custom metadata */
  custom?: Record<string, unknown>;
}

/**
 * Performance transaction interface
 */
export interface ITransaction {
  /** Transaction name */
  name: string;
  /** Operation type */
  op?: string;
  /** Start timestamp */
  startTimestamp: number;
  /** End timestamp */
  endTimestamp?: number;
  /** Transaction tags */
  tags: Record<string, string>;
  /** Transaction data */
  data: Record<string, unknown>;
  /** Finish the transaction */
  finish(): void;
  /** Set transaction name */
  setName(name: string): void;
  /** Set transaction status */
  setStatus(status: string): void;
  /** Set transaction data */
  setData(key: string, value: unknown): void;
  /** Set transaction tag */
  setTag(key: string, value: string): void;
}

/**
 * Circuit breaker state for error handler
 */
export interface CircuitBreakerState {
  /** Current state */
  state: 'CLOSED' | 'OPEN' | 'HALF_OPEN';
  /** Failure count */
  failureCount: number;
  /** Success count */
  successCount: number;
  /** Last failure time */
  lastFailureTime?: Date;
  /** Next attempt time */
  nextAttemptTime?: Date;
}

/**
 * Rate limiter configuration
 */
export interface RateLimiterConfig {
  /** Maximum events per window */
  maxEvents: number;
  /** Time window in milliseconds */
  windowMs: number;
  /** Whether to drop events when limit exceeded */
  dropWhenLimited?: boolean;
}

/**
 * Framework type enum
 */
export enum FrameworkType {
  EXPRESS = 'express',
  NESTJS = 'nestjs',
  UNKNOWN = 'unknown',
}

/**
 * Error statistics for monitoring
 */
export interface ErrorStatistics {
  /** Total errors captured */
  totalErrors: number;
  /** Errors by severity */
  errorsBySeverity: Record<ErrorSeverity, number>;
  /** Errors by type */
  errorsByType: Record<string, number>;
  /** Last error timestamp */
  lastErrorTimestamp?: Date;
  /** Circuit breaker state */
  circuitBreakerState?: CircuitBreakerState;
}

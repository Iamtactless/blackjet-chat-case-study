import { merge } from 'lodash';

import type { ErrorHandlerConfig, SecurityConfig } from '../interfaces/error-handler.interface';

/**
 * Default security configuration
 */
const DEFAULT_SECURITY_CONFIG: SecurityConfig = {
  enablePiiFiltering: true,
  redactedFields: [
    'password',
    'passwd',
    'secret',
    'token',
    'apiKey',
    'api_key',
    'access_token',
    'refresh_token',
    'private_key',
    'credit_card',
    'card_number',
    'cvv',
    'ssn',
    'social_security',
    'pin',
    'auth',
    'authorization',
    'session',
    'cookie',
    'jwt',
    'bearer',
    'credential',
  ],
  redactedPatterns: [
    /\b(?:\d{4}[-\s]?){3}\d{4}\b/g, // Credit card numbers
    /\b\d{3}-\d{2}-\d{4}\b/g, // SSN
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, // Email addresses
    /\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g, // Phone numbers
  ],
  maxDepth: 10,
  maxStringLength: 1000,
  sanitizeSql: true,
  sanitizeUrls: true,
};

/**
 * Default error handler configuration
 */
const DEFAULT_CONFIG: Partial<ErrorHandlerConfig> = {
  environment: process.env.NODE_ENV || 'development',
  sampleRate: process.env.NODE_ENV === 'test' ? 0 : 1.0,
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
  debug: process.env.NODE_ENV !== 'production',
  maxBreadcrumbs: 100,
  attachStacktrace: true,
  enableTracing: true,
  autoSessionTracking: true,
  sessionTrackingIntervalMillis: 30000,
  ignoreErrors: [
    'ResizeObserver loop limit exceeded',
    'ResizeObserver loop completed with undelivered notifications',
    'Non-Error promise rejection captured',
    /^Invalid token/,
    /^Unauthorized/,
  ],
  ignoreTransactions: ['/health', '/healthz', '/metrics', '/favicon.ico', '/_next', '/static'],
  security: DEFAULT_SECURITY_CONFIG,
};

/**
 * Environment-specific configurations
 */
const ENVIRONMENT_CONFIGS: Record<string, Partial<ErrorHandlerConfig>> = {
  development: {
    debug: true,
    sampleRate: 1.0,
    tracesSampleRate: 1.0,
    attachStacktrace: true,
  },
  staging: {
    debug: false,
    sampleRate: 1.0,
    tracesSampleRate: 0.5,
    attachStacktrace: true,
  },
  production: {
    debug: false,
    sampleRate: 0.9,
    tracesSampleRate: 0.1,
    attachStacktrace: true,
  },
  test: {
    debug: false,
    sampleRate: 0,
    tracesSampleRate: 0,
    autoSessionTracking: false,
  },
};

/**
 * Configuration builder class
 */
export class ErrorHandlerConfigBuilder {
  private config: ErrorHandlerConfig;

  constructor(dsn: string) {
    if (!dsn) {
      throw new Error('Sentry DSN is required');
    }

    const environment = process.env.NODE_ENV || 'development';
    const environmentConfig = ENVIRONMENT_CONFIGS[environment] || {};

    this.config = merge({}, DEFAULT_CONFIG, environmentConfig, {
      dsn,
      environment,
      release: process.env.RELEASE || process.env.GIT_COMMIT || undefined,
      serverName: process.env.HOSTNAME || process.env.SERVER_NAME || undefined,
    }) as ErrorHandlerConfig;
  }

  /**
   * Set environment
   */
  withEnvironment(environment: string): this {
    this.config.environment = environment;
    const environmentConfig = ENVIRONMENT_CONFIGS[environment];
    if (environmentConfig) {
      this.config = merge(this.config, environmentConfig);
    }
    return this;
  }

  /**
   * Set release version
   */
  withRelease(release: string): this {
    this.config.release = release;
    return this;
  }

  /**
   * Set sample rate
   */
  withSampleRate(rate: number): this {
    if (rate < 0 || rate > 1) {
      throw new Error('Sample rate must be between 0 and 1');
    }
    this.config.sampleRate = rate;
    return this;
  }

  /**
   * Set traces sample rate
   */
  withTracesSampleRate(rate: number): this {
    if (rate < 0 || rate > 1) {
      throw new Error('Traces sample rate must be between 0 and 1');
    }
    this.config.tracesSampleRate = rate;
    return this;
  }

  /**
   * Enable or disable debug mode
   */
  withDebug(debug: boolean): this {
    this.config.debug = debug;
    return this;
  }

  /**
   * Set server name
   */
  withServerName(serverName: string): this {
    this.config.serverName = serverName;
    return this;
  }

  /**
   * Set allowed error codes
   */
  withAllowedErrorCodes(allowedErrorCodes: string[]): this {
    this.config.allowedErrorCodes = allowedErrorCodes;
    return this;
  }

  /**
   * Add ignored errors
   */
  withIgnoredErrors(errors: Array<string | RegExp>): this {
    this.config.ignoreErrors = [...(this.config.ignoreErrors || []), ...errors];
    return this;
  }

  /**
   * Add ignored transactions
   */
  withIgnoredTransactions(transactions: Array<string | RegExp>): this {
    this.config.ignoreTransactions = [...(this.config.ignoreTransactions || []), ...transactions];
    return this;
  }

  /**
   * Set maximum breadcrumbs
   */
  withMaxBreadcrumbs(max: number): this {
    this.config.maxBreadcrumbs = max;
    return this;
  }

  /**
   * Set initial tags
   */
  withInitialTags(tags: Record<string, string>): this {
    this.config.initialTags = tags;
    return this;
  }

  /**
   * Configure security options
   */
  withSecurity(security: Partial<SecurityConfig>): this {
    this.config.security = merge({}, this.config.security, security);
    return this;
  }

  /**
   * Set before send hook
   */
  withBeforeSend(beforeSend: ErrorHandlerConfig['beforeSend']): this {
    this.config.beforeSend = beforeSend;
    return this;
  }

  /**
   * Enable or disable tracing
   */
  withTracing(enabled: boolean): this {
    this.config.enableTracing = enabled;
    return this;
  }

  /**
   * Set transport options
   */
  withTransportOptions(options: ErrorHandlerConfig['transportOptions']): this {
    this.config.transportOptions = options;
    return this;
  }

  /**
   * Merge with custom configuration
   */
  withCustomConfig(config: Partial<ErrorHandlerConfig>): this {
    this.config = merge(this.config, config);
    return this;
  }

  /**
   * Build the configuration
   */
  build(): ErrorHandlerConfig {
    return this.validateConfig(this.config);
  }

  /**
   * Validate configuration
   */
  private validateConfig(config: ErrorHandlerConfig): ErrorHandlerConfig {
    if (!config.dsn) {
      throw new Error('Sentry DSN is required');
    }

    if (!this.isValidDsn(config.dsn)) {
      throw new Error('Invalid Sentry DSN format');
    }

    if (config.sampleRate !== undefined && (config.sampleRate < 0 || config.sampleRate > 1)) {
      throw new Error('Sample rate must be between 0 and 1');
    }

    if (
      config.tracesSampleRate !== undefined &&
      (config.tracesSampleRate < 0 || config.tracesSampleRate > 1)
    ) {
      throw new Error('Traces sample rate must be between 0 and 1');
    }

    if (config.maxBreadcrumbs !== undefined && config.maxBreadcrumbs < 0) {
      throw new Error('Max breadcrumbs must be a positive number');
    }

    return config;
  }

  /**
   * Validate DSN format
   */
  private isValidDsn(dsn: string): boolean {
    try {
      const url = new URL(dsn);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }
}

/**
 * Create configuration from environment variables
 */
export function createConfigFromEnv(): ErrorHandlerConfig {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) {
    throw new Error('SENTRY_DSN environment variable is required');
  }

  const builder = new ErrorHandlerConfigBuilder(dsn);

  if (process.env.SENTRY_ENVIRONMENT) {
    builder.withEnvironment(process.env.SENTRY_ENVIRONMENT);
  }

  if (process.env.SENTRY_RELEASE) {
    builder.withRelease(process.env.SENTRY_RELEASE);
  }

  if (process.env.SENTRY_SAMPLE_RATE) {
    builder.withSampleRate(parseFloat(process.env.SENTRY_SAMPLE_RATE));
  }

  if (process.env.SENTRY_TRACES_SAMPLE_RATE) {
    builder.withTracesSampleRate(parseFloat(process.env.SENTRY_TRACES_SAMPLE_RATE));
  }

  if (process.env.SENTRY_DEBUG === 'true') {
    builder.withDebug(true);
  }

  if (process.env.SENTRY_SERVER_NAME) {
    builder.withServerName(process.env.SENTRY_SERVER_NAME);
  }

  if (process.env.SENTRY_MAX_BREADCRUMBS) {
    builder.withMaxBreadcrumbs(parseInt(process.env.SENTRY_MAX_BREADCRUMBS, 10));
  }

  // Parse initial tags from environment
  const tagPrefix = 'SENTRY_TAG_';
  const tags: Record<string, string> = {};
  Object.keys(process.env).forEach(key => {
    if (key.startsWith(tagPrefix)) {
      const tagName = key.substring(tagPrefix.length).toLowerCase();
      tags[tagName] = process.env[key] as string;
    }
  });
  if (Object.keys(tags).length > 0) {
    builder.withInitialTags(tags);
  }

  return builder.build();
}

/**
 * Get default configuration
 */
export function getDefaultConfig(dsn: string): ErrorHandlerConfig {
  return new ErrorHandlerConfigBuilder(dsn).build();
}

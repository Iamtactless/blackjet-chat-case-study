import * as Sentry from '@sentry/node';
import type { Span } from '@sentry/node';

import type {
  Breadcrumb,
  ErrorContext,
  ErrorEvent,
  ErrorHandlerConfig,
  ErrorSeverity,
  IErrorHandler,
  ITransaction,
} from '../interfaces/error-handler.interface';
import { sanitizeError } from '../utils/error-sanitizer';
import { createHttpContext } from '../utils/http-context';

/**
 * Core Sentry client wrapper with strong typing
 */
export class SentryClient implements IErrorHandler {
  private static instance: SentryClient | null = null;
  private initialized = false;
  private config: ErrorHandlerConfig | null = null;

  /**
   * Private constructor for singleton pattern
   */
  private constructor() {}

  /**
   * Get singleton instance
   */
  public static getInstance(): SentryClient {
    if (!SentryClient.instance) {
      SentryClient.instance = new SentryClient();
    }
    return SentryClient.instance;
  }

  /**
   * Initialize Sentry SDK
   */
  public initialize(config: ErrorHandlerConfig): void {
    if (this.initialized) {
      console.warn('Sentry client is already initialized');
      return;
    }

    this.config = config;

    try {
      const integrations = this.buildIntegrations(config);

      Sentry.init({
        dsn: config.dsn,
        environment: config.environment,
        release: config.release,
        sampleRate: config.sampleRate,
        tracesSampleRate: config.tracesSampleRate,
        debug: config.debug,
        serverName: config.serverName,
        maxBreadcrumbs: config.maxBreadcrumbs,
        attachStacktrace: config.attachStacktrace,
        autoSessionTracking: config.autoSessionTracking,
        // @ts-expect-error - integrations are dynamically loaded and type-safe
        integrations,
        // @ts-expect-error - beforeSend hook is type-safe but uses unknown for flexibility
        beforeSend: this.createBeforeSendHook(config),
        ignoreErrors: config.ignoreErrors,
        ignoreTransactions: config.ignoreTransactions,
        transportOptions: config.transportOptions,
        initialScope: scope => {
          if (config.initialTags) {
            scope.setTags(config.initialTags);
          }
          return scope;
        },
      });

      this.initialized = true;
      console.log('Sentry client initialized successfully');
    } catch (error) {
      console.error('Failed to initialize Sentry client:', error);
      throw error;
    }
  }

  /**
   * Build integrations based on configuration
   */
  private buildIntegrations(config: ErrorHandlerConfig): unknown[] {
    const integrations: unknown[] = [...Sentry.getDefaultIntegrations({})];

    // Add profiling integration if tracing is enabled
    // Note: @sentry/profiling-node must be installed separately for profiling
    if (config.enableTracing && config.tracesSampleRate && config.tracesSampleRate > 0) {
      // Profiling integration is optional and requires @sentry/profiling-node
      // Users should manually add it if needed
      console.warn(
        'Profiling is enabled but requires manual setup. ' +
          'Install @sentry/profiling-node and configure it separately.',
      );
    }

    // Add custom integrations from config
    if (config.integrations) {
      config.integrations.forEach(integrationConfig => {
        // Try to find integration in the Sentry package
        const integrationName = integrationConfig.name.toLowerCase() + 'Integration';
        const integration = (Sentry as Record<string, unknown>)[integrationName];
        if (typeof integration === 'function') {
          integrations.push(integration(integrationConfig.options));
        } else {
          console.warn(`Integration ${integrationConfig.name} not found`);
        }
      });
    }

    return integrations;
  }

  /**
   * Create before send hook with security filtering
   */
  private createBeforeSendHook(config: ErrorHandlerConfig) {
    return (event: unknown, hint: unknown): unknown => {
      // Apply security filtering if enabled
      if (config.security?.enablePiiFiltering) {
        event = sanitizeError(event, config.security);
      }

      // Call custom before send hook if provided
      if (config.beforeSend) {
        return config.beforeSend(event as ErrorEvent, hint);
      }

      return event;
    };
  }

  /**
   * Capture an exception
   */
  public captureException(error: Error | unknown, context?: ErrorContext): string {
    this.ensureInitialized();

    const eventId = Sentry.withScope(scope => {
      this.applyContextToScope(scope, context);

      if (!(error instanceof Error)) {
        error = new Error(String(error));
      }

      return Sentry.captureException(error);
    });

    return eventId || '';
  }

  /**
   * Capture a message
   */
  public captureMessage(message: string, level?: ErrorSeverity, context?: ErrorContext): string {
    this.ensureInitialized();

    const sentryLevel = this.mapErrorSeverityToSentryLevel(level);

    const eventId = Sentry.withScope(scope => {
      this.applyContextToScope(scope, context);
      return Sentry.captureMessage(message, sentryLevel);
    });

    return eventId || '';
  }

  /**
   * Set user context
   */
  public setUser(user: Sentry.User | null): void {
    this.ensureInitialized();
    Sentry.setUser(user);
  }

  /**
   * Set tags
   */
  public setTags(tags: Record<string, string>): void {
    this.ensureInitialized();
    Sentry.setTags(tags);
  }

  /**
   * Set extra context
   */
  public setExtra(key: string, value: unknown): void {
    this.ensureInitialized();
    Sentry.setExtra(key, value);
  }

  /**
   * Add breadcrumb
   */
  public addBreadcrumb(breadcrumb: Breadcrumb): void {
    this.ensureInitialized();

    const sentryBreadcrumb: Sentry.Breadcrumb = {
      timestamp: breadcrumb.timestamp ? breadcrumb.timestamp / 1000 : Date.now() / 1000,
      message: breadcrumb.message,
      category: breadcrumb.category,
      level: breadcrumb.level as Sentry.SeverityLevel,
      type: breadcrumb.type,
      data: breadcrumb.data,
    };

    Sentry.addBreadcrumb(sentryBreadcrumb);
  }

  /**
   * Clear breadcrumbs
   */
  public clearBreadcrumbs(): void {
    this.ensureInitialized();
    const scope = Sentry.getCurrentScope();
    scope.clearBreadcrumbs();
  }

  /**
   * Start a transaction for performance monitoring
   */
  public startTransaction(name: string, op?: string): ITransaction {
    this.ensureInitialized();

    const span = Sentry.startInactiveSpan({
      name,
      op: op || 'transaction',
      forceTransaction: true,
    });

    return this.wrapSpan(span);
  }

  /**
   * Flush events to Sentry
   */
  public async flush(timeout?: number): Promise<boolean> {
    this.ensureInitialized();
    return Sentry.flush(timeout);
  }

  /**
   * Close the client
   */
  public async close(timeout?: number): Promise<boolean> {
    if (!this.initialized) {
      return true;
    }

    const result = await Sentry.close(timeout);
    this.initialized = false;
    SentryClient.instance = null;
    return result;
  }

  /**
   * Get the Sentry client
   */
  public getClient(): unknown | undefined {
    this.ensureInitialized();
    return Sentry.getClient();
  }

  /**
   * Get current hub (deprecated - returns null)
   * @deprecated Hub API is deprecated in v8, use getCurrentScope() instead
   */
  public getHub(): null {
    this.ensureInitialized();
    console.warn('getHub() is deprecated in Sentry v8. Use getCurrentScope() instead.');
    return null;
  }

  /**
   * Get current scope
   */
  public getCurrentScope(): Sentry.Scope {
    this.ensureInitialized();
    return Sentry.getCurrentScope();
  }

  /**
   * With scope callback
   */
  public withScope(callback: (scope: Sentry.Scope) => void): void {
    this.ensureInitialized();
    Sentry.withScope(callback);
  }

  /**
   * Configure scope
   */
  public configureScope(callback: (scope: Sentry.Scope) => void): void {
    this.ensureInitialized();
    const scope = Sentry.getCurrentScope();
    callback(scope);
  }

  /**
   * Apply context to scope
   */
  private applyContextToScope(scope: Sentry.Scope, context?: ErrorContext): void {
    if (!context) {
      return;
    }

    if (context.user) {
      scope.setUser(context.user);
    }

    if (context.tags) {
      scope.setTags(context.tags);
    }

    if (context.extra) {
      Object.entries(context.extra).forEach(([key, value]) => {
        scope.setExtra(key, value);
      });
    }

    if (context.breadcrumbs) {
      context.breadcrumbs.forEach(breadcrumb => {
        const sentryBreadcrumb: Sentry.Breadcrumb = {
          timestamp: breadcrumb.timestamp ? breadcrumb.timestamp / 1000 : Date.now() / 1000,
          message: breadcrumb.message,
          category: breadcrumb.category,
          level: breadcrumb.level as Sentry.SeverityLevel,
          type: breadcrumb.type,
          data: breadcrumb.data,
        };
        scope.addBreadcrumb(sentryBreadcrumb);
      });
    }

    if (context.requestId) {
      scope.setTag('request_id', context.requestId);
    }

    if (context.sessionId) {
      scope.setTag('session_id', context.sessionId);
    }

    if (context.transaction) {
      scope.setTransactionName(context.transaction);
    }

    if (context.fingerprint) {
      scope.setFingerprint(context.fingerprint);
    }

    if (context.level) {
      scope.setLevel(this.mapErrorSeverityToSentryLevel(context.level));
    }
  }

  /**
   * Map error severity to Sentry level
   */
  private mapErrorSeverityToSentryLevel(level?: ErrorSeverity): Sentry.SeverityLevel {
    switch (level) {
      case 'fatal':
        return 'fatal';
      case 'error':
        return 'error';
      case 'warning':
        return 'warning';
      case 'info':
        return 'info';
      case 'debug':
        return 'debug';
      default:
        return 'error';
    }
  }

  /**
   * Wrap Sentry span with our transaction interface
   */
  private wrapSpan(span: Span): ITransaction {
    const spanRecord = span as unknown as Record<string, unknown>;
    return {
      name: (spanRecord.description as string) || '',
      op: (spanRecord.op as string) || '',
      startTimestamp: (spanRecord.startTimestamp as number) || Date.now(),
      endTimestamp: spanRecord.endTimestamp as number | undefined,
      tags: {},
      data: {},
      finish: () => span.end(),
      setName: (name: string) => {
        if (typeof spanRecord.updateName === 'function') {
          (spanRecord.updateName as (name: string) => void)(name);
        } else if (typeof spanRecord.setName === 'function') {
          (spanRecord.setName as (name: string) => void)(name);
        }
      },
      setStatus: (status: string) => {
        // Set status on span attributes
        if (span.setAttributes) {
          span.setAttributes({ 'span.status': status });
        }
      },
      setData: (key: string, value: unknown) => {
        if (span.setAttribute) {
          span.setAttribute(key, value as string | number | boolean);
        }
      },
      setTag: (key: string, value: string) => {
        if (span.setAttribute) {
          span.setAttribute(key, value);
        }
      },
    };
  }

  /**
   * Ensure client is initialized
   */
  private ensureInitialized(): void {
    if (!this.initialized) {
      throw new Error('Sentry client is not initialized. Call initialize() first.');
    }
  }

  /**
   * Check if client is initialized
   */
  public isInitialized(): boolean {
    return this.initialized;
  }

  /**
   * Get configuration
   */
  public getConfig(): ErrorHandlerConfig | null {
    return this.config;
  }

  /**
   * Create error context from HTTP request
   */
  public createErrorContextFromRequest(req: unknown): ErrorContext {
    const httpContext = createHttpContext(req);

    return {
      extra: {
        request: httpContext,
      },
      tags: {
        method: httpContext.method || '',
        path: httpContext.path || '',
        statusCode: String(httpContext.statusCode || ''),
      },
    };
  }
}

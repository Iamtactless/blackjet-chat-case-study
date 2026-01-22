import { Inject, Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import type * as Sentry from '@sentry/node';

import type {
  ErrorContext,
  ErrorHandlerConfig,
  ErrorSeverity,
  Breadcrumb,
  ITransaction,
} from '../../interfaces/error-handler.interface';
import { SentryClient } from '../../core/sentry-client';

import { ERROR_HANDLER_CONFIG } from './constants';

/**
 * NestJS Error Handler Service
 */
@Injectable()
export class ErrorHandlerService implements OnModuleInit, OnModuleDestroy {
  private client: SentryClient;

  constructor(@Inject(ERROR_HANDLER_CONFIG) private readonly config: ErrorHandlerConfig) {
    this.client = SentryClient.getInstance();
  }

  /**
   * Initialize on module init
   */
  async onModuleInit(): Promise<void> {
    if (!this.client.isInitialized()) {
      this.client.initialize(this.config);
    }
  }

  /**
   * Cleanup on module destroy
   */
  async onModuleDestroy(): Promise<void> {
    await this.client.flush(2000);
  }

  /**
   * Capture an exception
   */
  captureException(error: Error | unknown, context?: ErrorContext): string {
    return this.client.captureException(error, context);
  }

  /**
   * Capture a message
   */
  captureMessage(message: string, level?: ErrorSeverity, context?: ErrorContext): string {
    return this.client.captureMessage(message, level, context);
  }

  /**
   * Set user context
   */
  setUser(user: Sentry.User | null): void {
    this.client.setUser(user);
  }

  /**
   * Set tags
   */
  setTags(tags: Record<string, string>): void {
    this.client.setTags(tags);
  }

  /**
   * Set extra context
   */
  setExtra(key: string, value: unknown): void {
    this.client.setExtra(key, value);
  }

  /**
   * Add breadcrumb
   */
  addBreadcrumb(breadcrumb: Breadcrumb): void {
    this.client.addBreadcrumb(breadcrumb);
  }

  /**
   * Clear breadcrumbs
   */
  clearBreadcrumbs(): void {
    this.client.clearBreadcrumbs();
  }

  /**
   * Start a transaction
   */
  startTransaction(name: string, op?: string): ITransaction {
    return this.client.startTransaction(name, op);
  }

  /**
   * With scope callback
   */
  withScope(callback: (scope: unknown) => void): void {
    this.client.withScope(callback);
  }

  /**
   * Configure scope
   */
  configureScope(callback: (scope: unknown) => void): void {
    this.client.configureScope(callback);
  }

  /**
   * Get the Sentry client
   */
  getClient(): SentryClient {
    return this.client;
  }

  /**
   * Flush events
   */
  async flush(timeout?: number): Promise<boolean> {
    return this.client.flush(timeout);
  }

  /**
   * Close the client
   */
  async close(timeout?: number): Promise<boolean> {
    return this.client.close(timeout);
  }
}

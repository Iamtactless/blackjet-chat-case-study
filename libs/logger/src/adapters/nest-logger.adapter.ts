import { LoggerService } from '@nestjs/common';
import { isString } from 'es-toolkit';

import { LoggerConfig } from '../config/logger-config';
import { LogContext, LogContextWithOptionalError } from '../interfaces/logger.interface';
import { Logger } from '../logger';

/**
 * NestJS adapter for the Logger
 * Implements NestJS LoggerService interface for seamless integration
 */
export class NestLogger implements LoggerService {
  private readonly logger: Logger;
  private readonly config = new LoggerConfig();

  /**
   * Creates a new NestJS logger adapter
   * @param service Name of the service using this logger
   */
  constructor(service: string) {
    this.logger = new Logger(service);
  }

  /**
   * Log a message with specified context
   * @param message Message to log
   * @param context Optional context information
   */
  log(message: string, context?: LogContext): void {
    this.logger.info(message, this.mapContext(context as LogContext));
  }

  /**
   * Log an error message with specified context
   * @param message Error message to log
   * @param trace Optional stack trace
   * @param context Optional context information
   */
  error(message: string, trace?: string, context?: LogContextWithOptionalError): void {
    this.logger.error(message, {
      ...this.mapContext(context as LogContextWithOptionalError),
      ...(trace && { error: { stack: trace } }),
    });
  }

  /**
   * Log a warning message with specified context
   * @param message Warning message to log
   * @param context Optional context information
   */
  warn(message: string, context?: LogContextWithOptionalError): void {
    this.logger.warn(message, this.mapContext(context as LogContextWithOptionalError));
  }

  /**
   * Log a debug message with specified context
   * @param message Debug message to log
   * @param context Optional context information
   */
  debug(message: string, context?: LogContext): void {
    this.logger.debug(message, this.mapContext(context as LogContext));
  }

  /**
   * Log a verbose message with specified context
   * @param message Verbose message to log
   * @param context Optional context information
   */
  verbose(message: string, context?: LogContext): void {
    this.logger.verbose(message, this.mapContext(context as LogContext));
  }

  /**
   * Get the underlying logger instance
   * @returns The core Logger instance
   */
  getInstance(): Logger {
    return this.logger;
  }

  /**
   * Mapping context
   */
  private mapContext(context: LogContext | LogContextWithOptionalError): Record<string, unknown> {
    if (this.config.isNest) {
      if (typeof context === 'object' && context !== null) {
        return context;
      } else {
        return { module: context };
      }
    }

    if (isString(context)) {
      return { message: context };
    }

    if (typeof context === 'object' && context !== null) {
      return context;
    }

    return {};
  }
}

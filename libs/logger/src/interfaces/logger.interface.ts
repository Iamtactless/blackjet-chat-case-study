/**
 * Log context interface for structured logging
 */
export type LogContext = Record<string, unknown>;

/**
 * Log context that may include an error
 */
export type LogContextWithOptionalError = LogContext & {
  error?: Error | unknown;
};

/**
 * Logger interface defining the core logging methods
 */
export interface ILogger {
  /**
   * Log a debug message
   * @param message The message to log
   * @param context Additional context to include
   */
  debug(message: string, context?: LogContext): void;

  /**
   * Log an informational message
   * @param message The message to log
   * @param context Additional context to include
   */
  info(message: string, context?: LogContext): void;

  /**
   * Log a warning message
   * @param message The message to log
   * @param context Additional context to include (may contain an error)
   */
  warn(message: string, context?: LogContextWithOptionalError): void;

  /**
   * Log an error message
   * @param message The message to log
   * @param context Additional context to include (may contain an error)
   */
  error(message: string, context?: LogContextWithOptionalError): void;

  /**
   * Log an HTTP request
   * @param message The message to log
   * @param context Additional context to include
   */
  http(message: string, context?: LogContext): void;

  /**
   * Log a verbose message
   * @param message The message to log
   * @param context Additional context to include
   */
  verbose(message: string, context?: LogContext): void;

  /**
   * Log a silly message (lowest priority)
   * @param message The message to log
   * @param context Additional context to include
   */
  silly(message: string, context?: LogContext): void;
}

/**
 * Interface for transport integrations like Sentry, Datadog, etc.
 */
export interface ILoggerTransport {
  /**
   * Log a message at a specific level
   * @param level The log level
   * @param message The message to log
   * @param meta Additional metadata to include
   */
  log(level: string, message: string, meta: Record<string, unknown>): void;
}

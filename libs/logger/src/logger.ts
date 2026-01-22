import * as Sentry from '@sentry/node';
import cliHighlight from 'cli-highlight';
import { pickBy } from 'es-toolkit';
import logform from 'logform';
import treeify from 'treeify';
import { createLogger, Logger as WinstonLogger, transports as winstonTransports } from 'winston';
import Transport from 'winston-transport';

import { LoggerConfig } from './config/logger-config';
import { LOG_LEVELS, LogLevel } from './constants';
import { ILogger, LogContext, LogContextWithOptionalError } from './interfaces/logger.interface';
import { getLogContext, REQUEST_START_TIME_KEY } from './log-context';
import colors from './utils/colors';
import { getLogFunction } from './utils/get-log-function';

// Winston symbols for level and message
const LEVEL = Symbol.for('level');
const MESSAGE = Symbol.for('message');

/**
 * Main Logger class that implements the ILogger interface
 */
export class Logger implements ILogger {
  private _rootLogger?: WinstonLogger;

  /**
   * Creates a new logger instance for a specific service
   * @param service The name of the service using this logger
   */
  constructor(readonly service: string) {
    this.createRootLogger();
  }

  /**
   * Creates the root Winston logger with appropriate configuration
   */
  private createRootLogger() {
    const config = new LoggerConfig();
    const {
      app,
      logging: { enabled, minLevel },
    } = config;

    if (this._rootLogger || !enabled) {
      return;
    }

    const format = this.getFormatConfig(minLevel);

    this._rootLogger = createLogger({
      levels: LOG_LEVELS,
      level: minLevel,
      defaultMeta: { app, service: this.service },
      transports: this.getTransporters(),
      format,
    });
  }

  /**
   * Gets the appropriate formatters based on environment and configuration
   * @param logLevel Minimum log level to include
   * @returns Configured logform format
   */
  private getFormatConfig(logLevel: string) {
    const config = new LoggerConfig();
    const {
      isTesting,
      isLocal,
      logging: { debugServices },
    } = config;

    // In development or test environments, use a more human-readable format
    if (isLocal || isTesting) {
      return this.getDevelopmentFormatter();
    }

    // In production, use JSON formatting
    return logform.format.combine(
      // Filter logs based on level and debug services
      logform.format(info => {
        const currentLevelNumber = LOG_LEVELS[info.level as keyof typeof LOG_LEVELS];
        const logLevelNumber = LOG_LEVELS[logLevel as keyof typeof LOG_LEVELS];

        if (
          currentLevelNumber <= logLevelNumber ||
          debugServices?.includes(info.service as string)
        ) {
          return info;
        }
        return false;
      })(),

      // Format error objects properly for JSON serialization
      logform.format(info => ({
        ...info,
        error: info.error && {
          message: info.error instanceof Error ? info.error.message : String(info.error),
          stack: info.error instanceof Error ? info.error.stack : undefined,
          ...(info.error instanceof Error && {
            name: info.error.name,
            // Include additional properties if they exist
            ...(typeof info.error === 'object'
              ? Object.getOwnPropertyNames(info.error)
                  .filter(prop => !['name', 'message', 'stack'].includes(prop))
                  .reduce(
                    (obj, prop) => ({
                      ...obj,
                      // eslint-disable-next-line @typescript-eslint/no-explicit-any
                      [prop]: (info.error as any)[prop],
                    }),
                    {},
                  )
              : {}),
          }),
        },
      }))(),

      // Add timestamp
      logform.format.timestamp({ format: 'HH:mm:ss.SSS' }),

      // Convert to JSON format
      logform.format.json(),
    );
  }

  /**
   * Gets developer-friendly formatter for local development
   * @returns Configured formatter for development
   */
  private getDevelopmentFormatter() {
    const config = new LoggerConfig();
    const {
      logging: {
        devConfig: { printMetadata, printStacktrace, includedServices, excludedServices },
      },
    } = config;

    return logform.format.combine(
      // Filter logs based on included/excluded services
      logform.format(info => {
        if (
          (includedServices.length > 0 && !includedServices.includes(info.service as string)) ||
          excludedServices?.includes(info.service as string)
        ) {
          return false;
        }
        return info;
      })(),

      // Format error objects
      logform.format(info => ({
        ...info,
        error: info.error && {
          message: info.error instanceof Error ? info.error.message : String(info.error),
          ...(printStacktrace && {
            stack: info.error instanceof Error ? info.error.stack : undefined,
          }),
          ...(info.error instanceof Error && typeof info.error === 'object'
            ? Object.getOwnPropertyNames(info.error)
                .filter(prop => !['name', 'message', 'stack'].includes(prop))
                .reduce(
                  (obj, prop) => ({
                    ...obj,
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    [prop]: (info.error as any)[prop],
                  }),
                  {},
                )
            : {}),
        },
      }))(),

      // Extract metadata for pretty printing
      logform.format.metadata({
        fillExcept: ['level', 'timestamp', 'service', 'message', 'error', 'query'],
      }),

      // Add colors for better readability
      logform.format.colorize({ all: true }),

      // Format the output
      logform.format.printf(info => {
        const messages = [
          `${info.timestamp} [${info.level}] [${info.service || 'blackjet'}]: ${info.message}`,
        ];

        // Highlight SQL queries
        if (info.query) {
          messages.push(cliHighlight(info.query as string, { language: 'sql' }));
        }

        // Format metadata as a tree structure if present
        const metadataToPrint = JSON.parse(
          JSON.stringify(
            pickBy(info.metadata as Record<string, unknown>, value => value !== undefined),
            (_key, value) => (typeof value === 'bigint' ? value.toString() : value),
          ),
        );

        if (Object.keys(metadataToPrint).length > 0 && printMetadata) {
          try {
            // Use treeify.asTree for CommonJS compatibility
            const treeOutput = treeify.asTree
              ? treeify.asTree(metadataToPrint, true, true)
              : JSON.stringify(metadataToPrint, null, 2);
            messages.push(treeOutput.slice(0, -1));
          } catch (error) {
            // Safely handle any errors in tree formatting
            console.error('Error formatting log metadata:', error);
          }
        }

        // Include error information if present
        if ((info.error as Error)?.stack) {
          messages.push(colors.gray((info.error as Error).stack ?? ''));
        } else if ((info.error as Error)?.message) {
          messages.push(colors.gray(`Error: ${(info.error as Error).message}`));
        }

        return `${messages.join('\n')}\n`;
      }),
    );
  }

  /**
   * Gets configured transports for the logger
   * @returns Array of winston transports
   */
  private getTransporters(): Transport[] {
    const config = new LoggerConfig();
    const transports: Transport[] = [
      new winstonTransports.Console({
        log(info, callback) {
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-ignore `emit` exists at runtime
          setImmediate(() => this.emit('logged', info));

          const logFunction = getLogFunction(info[LEVEL]);
          logFunction(info[MESSAGE]);

          callback?.();
        },
      }),
    ];

    // Add Sentry transport if configured
    if (config.sentry.enabled && config.sentry.dsn) {
      Sentry.init({
        dsn: config.sentry.dsn,
        tracesSampleRate: undefined,
        tracesSampler: undefined,
        environment: config.stage,
        // Enable logs to be sent to Sentry
        enableLogs: true,
      });

      const SentryWinstonTransport = Sentry.createSentryWinstonTransport(Transport);
      transports.push(new SentryWinstonTransport());
    }

    // Add DataDog transport if configured
    if (config.datadog.enabled && config.datadog.apiKey) {
      transports.push(
        new winstonTransports.Http({
          host: 'http-intake.logs.datadoghq.com',
          path: `/api/v2/logs?dd-api-key=${config.datadog.apiKey}&ddsource=nodejs&app=${config.app}&stage=${config.stage}`,
          ssl: true,
        }),
      );
    }

    // Other transports can be added here

    return transports;
  }

  /**
   * Log a message with the specified level and context
   * @param level The log level
   * @param message The message to log
   * @param context Additional context to include
   */
  private log(level: LogLevel, message: string, context: LogContextWithOptionalError = {}) {
    if (!this._rootLogger) {
      return;
    }

    const logContext = getLogContext();
    const { [REQUEST_START_TIME_KEY]: requestStartTime, ...remainder } = logContext;

    // Calculate elapsed time if request start time is available
    const elapsed = requestStartTime ? `${Date.now() - (requestStartTime as number)}ms` : undefined;

    const logData = {
      ...context,
      ...remainder,
      elapsed,
    };

    // Send to logger
    this._rootLogger.log(level, message, logData);
  }

  /**
   * Log a debug message
   * @param message The message to log
   * @param context Additional context to include
   */
  debug(message: string, context: LogContext = {}): void {
    this.log(LogLevel.DEBUG, message, context);
  }

  /**
   * Log an informational message
   * @param message The message to log
   * @param context Additional context to include
   */
  info(message: string, context: LogContext = {}): void {
    this.log(LogLevel.INFO, message, context);
  }

  /**
   * Log a warning message
   * @param message The message to log
   * @param context Additional context to include (may contain an error)
   */
  warn(message: string, context: LogContextWithOptionalError = {}): void {
    this.log(LogLevel.WARN, message, context);
  }

  /**
   * Log an error message
   * @param message The message to log
   * @param context Additional context to include (may contain an error)
   */
  error(message: string, context: LogContextWithOptionalError = {}): void {
    // TODO: Add integration with Sentry here
    this.log(LogLevel.ERROR, message, context);
  }

  /**
   * Log an HTTP request
   * @param message The message to log
   * @param context Additional context to include
   */
  http(message: string, context: LogContext = {}): void {
    this.log(LogLevel.HTTP, message, context);
  }

  /**
   * Log a verbose message
   * @param message The message to log
   * @param context Additional context to include
   */
  verbose(message: string, context: LogContext = {}): void {
    this.log(LogLevel.VERBOSE, message, context);
  }

  /**
   * Log a silly message (lowest priority)
   * @param message The message to log
   * @param context Additional context to include
   */
  silly(message: string, context: LogContext = {}): void {
    this.log(LogLevel.SILLY, message, context);
  }
}

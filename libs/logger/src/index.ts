// Core exports
export { LoggerConfig } from './config/logger-config';
export { LogLevel } from './constants';
export { Logger } from './logger';

// Context management
export {
  beginLogScope,
  clearLogContext,
  CONTAINER_ID_KEY,
  getLogContext,
  REQUEST_ID_KEY,
  REQUEST_START_TIME_KEY,
  setLogContext,
  withTemporaryContext,
} from './log-context';

// Interfaces
export type {
  ILogger,
  ILoggerTransport,
  LogContext,
  LogContextWithOptionalError,
} from './interfaces/logger.interface';

// Framework adapters
export { createDrizzleLogger } from './adapters/drizzle-logger.adapter';
export { expressErrorLogger, expressRequestLogger } from './adapters/express-logger.adapter';
export { NestLogger } from './adapters/nest-logger.adapter';
export { LoggerModule, type LoggerModuleOptions } from './adapters/nest-logger.module';
export { LoggingContextMiddleware } from './adapters/nest-logging-middleware';

// Monitoring transports
export { LokiTransport } from './transports/loki-transport';
export {
  BaseMonitoringTransport,
  DatadogTransport,
  SentryTransport,
} from './transports/monitoring-transports';

// Utility functions
export { getLogFunction } from './utils/get-log-function';
export { configureSentryForLogger } from './utils/sentry-helper';

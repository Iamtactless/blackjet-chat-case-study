import { Logger } from '../logger';
import { SentryTransport } from '../transports/monitoring-transports';

/**
 * Configures a logger to send errors to Sentry
 * @param logger The logger instance to configure
 * @param sentryClient The initialized Sentry client
 * @param environment The current environment
 */
export function configureSentryForLogger(
  logger: Logger,
  sentryClient: unknown,
  environment: string = process.env.NODE_ENV || 'development',
) {
  if (!sentryClient) {
    console.warn('Sentry client is not provided. Skipping Sentry configuration for logger.');
    return;
  }

  // Access the internal Winston logger (this is a bit of a hack but necessary for adding transports)
  // @ts-expect-error - Unknown property
  const winstonLogger = logger._rootLogger;

  if (!winstonLogger) {
    console.warn('Logger is not initialized properly. Skipping Sentry configuration.');
    return;
  }

  // Add Sentry transport to the logger
  winstonLogger.add(
    new SentryTransport({
      sentryClient,
      environment,
    }),
  );
}

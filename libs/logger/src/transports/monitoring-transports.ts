import TransportStream from 'winston-transport';

import { LogLevel } from '../constants';

/**
 * Base class for implementing external monitoring transports
 */
export abstract class BaseMonitoringTransport extends TransportStream {
  constructor(options: TransportStream.TransportStreamOptions = {}) {
    super(options);
  }

  abstract override log(info: Record<string, unknown>, callback: () => void): void;
}

/**
 * Sentry transport for error reporting
 */
export class SentryTransport extends BaseMonitoringTransport {
  private readonly sentryClient?: unknown;
  private readonly environment: string;

  constructor(
    options: TransportStream.TransportStreamOptions & {
      dsn?: string;
      environment?: string;
      sentryClient?: unknown;
    } = {},
  ) {
    super(options);

    this.environment = options.environment || process.env.NODE_ENV || 'development';
    this.sentryClient = options.sentryClient;
  }

  log(info: Record<string, unknown>, callback: () => void): void {
    // Only send errors and warnings to Sentry
    if (info.level !== LogLevel.ERROR && info.level !== LogLevel.WARN) {
      callback();
      return;
    }

    if (!this.sentryClient) {
      console.warn('Sentry client not initialized, error not sent');
      callback();
      return;
    }

    // Extract error object if it exists
    const error =
      info.error instanceof Error
        ? info.error
        : (info.error as Error)?.message
        ? new Error((info.error as Error).message)
        : new Error(typeof info.message === 'string' ? info.message : String(info.message));

    // Prepare additional context for Sentry
    const extraContext = { ...info };
    delete extraContext.error;
    delete extraContext.level;
    delete extraContext.message;

    // Capture the error with Sentry
    // @ts-expect-error - Sentry client type is not defined
    this.sentryClient.captureException(error, {
      level: info.level === LogLevel.ERROR ? 'error' : 'warning',
      extra: extraContext,
      tags: {
        service: info.service,
        environment: this.environment,
      },
    });

    callback();
  }
}

/**
 * Datadog transport for log aggregation
 */
export class DatadogTransport extends BaseMonitoringTransport {
  private readonly apiKey: string;
  private readonly serviceName: string;
  private readonly environment: string;

  constructor(
    options: TransportStream.TransportStreamOptions & {
      apiKey: string;
      serviceName?: string;
      environment?: string;
    },
  ) {
    super(options);

    this.apiKey = options.apiKey;
    this.serviceName = options.serviceName || 'blackjet-app';
    this.environment = options.environment || process.env.NODE_ENV || 'development';
  }

  log(info: Record<string, unknown>, callback: () => void): void {
    // Skip if no API key is provided
    if (!this.apiKey) {
      callback();
      return;
    }

    // Prepare payload for Datadog
    const payload: Record<string, unknown> = {
      message: info.message,
      level: info.level,
      service: info.service || this.serviceName,
      ddsource: 'nodejs',
      ddtags: `env:${this.environment}`,
      ...info,
    };

    // Format error objects properly
    if (info.error) {
      payload.error = {
        message: (info.error as Error).message,
        stack: (info.error as Error).stack,
        name: info.error instanceof Error ? info.error.name : 'Error',
      };
    }

    // Send log to Datadog using dynamic import for node-fetch
    import('node-fetch')
      .then(({ default: fetch }) => {
        fetch(`https://http-intake.logs.datadoghq.com/api/v2/logs?dd-api-key=${this.apiKey}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        }).catch(err => {
          console.error('Failed to send logs to Datadog:', err);
        });
      })
      .catch(err => {
        console.error('Failed to import node-fetch:', err);
      });

    callback();
  }
}

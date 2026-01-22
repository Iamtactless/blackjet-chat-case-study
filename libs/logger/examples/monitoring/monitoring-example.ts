/**
 * Example monitoring integrations with the @blackjet/logger library
 *
 * This example demonstrates how to:
 * 1. Configure Sentry for error tracking
 * 2. Set up Datadog for metrics and logs
 * 3. Configure Grafana Loki for log aggregation
 * 4. Create a custom Splunk transport
 */

import {
  configureSentryForLogger,
  DatadogTransport,
  Logger,
  LokiTransport,
} from '@blackjet/logger';
import * as Sentry from '@sentry/node';
import * as Transport from 'winston-transport';

// Create a base logger for our application
const logger = new Logger('MonitoringExample');

// Example: Configuring all monitoring systems
function setupMonitoring() {
  // Access the internal Winston logger (needed to add custom transports)
  const rootLogger = (logger as any)._rootLogger;
  if (!rootLogger) {
    console.error('Logger is not properly initialized');
    return;
  }

  // 1. Configure Sentry for error tracking
  if (process.env.SENTRY_DSN) {
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: process.env.NODE_ENV || 'development',
      release: process.env.APP_VERSION || '1.0.0',
      tracesSampleRate: 0.2, // Adjust based on traffic volume
    });

    // Add Sentry transport using our helper function
    configureSentryForLogger(logger, Sentry, process.env.NODE_ENV);

    logger.info('Sentry integration configured');
  }

  // 2. Configure Datadog for metrics and logs
  if (process.env.DATADOG_API_KEY) {
    rootLogger.add(
      new DatadogTransport({
        apiKey: process.env.DATADOG_API_KEY,
        serviceName: process.env.SERVICE_NAME || 'blackjet-app',
        environment: process.env.NODE_ENV || 'development',
      }),
    );

    logger.info('Datadog integration configured');
  }

  // 3. Configure Grafana Loki for log aggregation
  if (process.env.LOKI_URL) {
    rootLogger.add(
      new LokiTransport({
        url: process.env.LOKI_URL,
        labels: {
          app: process.env.APP_NAME || 'blackjet-app',
          environment: process.env.NODE_ENV || 'development',
          service: process.env.SERVICE_NAME || 'api',
        },
        auth:
          process.env.LOKI_USERNAME && process.env.LOKI_PASSWORD
            ? {
                username: process.env.LOKI_USERNAME,
                password: process.env.LOKI_PASSWORD,
              }
            : undefined,
        batchInterval: parseInt(process.env.LOKI_BATCH_INTERVAL || '5000', 10),
        maxBatchSize: parseInt(process.env.LOKI_MAX_BATCH_SIZE || '100', 10),
      }),
    );

    logger.info('Grafana Loki integration configured');
  }

  // 4. Custom Splunk transport (example implementation)
  if (process.env.SPLUNK_URL && process.env.SPLUNK_TOKEN) {
    // Custom Splunk transport implementation
    class SplunkTransport extends Transport {
      constructor(opts?: Transport.TransportStreamOptions) {
        super(opts);
      }

      log(info: any, callback: () => void) {
        // Create a Splunk-compatible payload
        const payload = {
          time: Date.now() / 1000, // Splunk uses epoch time in seconds
          host: process.env.HOSTNAME || 'localhost',
          source: process.env.SERVICE_NAME || 'blackjet-api',
          sourcetype: '_json',
          index: process.env.SPLUNK_INDEX || 'main',
          event: {
            level: info.level,
            message: info.message,
            service: info.service,
            ...info, // Include all other fields
          },
        };

        // Send to Splunk HEC (HTTP Event Collector)
        fetch(process.env.SPLUNK_URL as string, {
          method: 'POST',
          headers: {
            Authorization: `Splunk ${process.env.SPLUNK_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        }).catch(err => {
          console.error('Failed to send logs to Splunk:', err);
        });

        callback();
      }
    }

    // Add Splunk transport
    rootLogger.add(new SplunkTransport());

    logger.info('Splunk integration configured');
  }

  logger.info('All monitoring systems configured');
}

// Example: Generate some logs for testing
function generateSampleLogs() {
  logger.debug('This is a debug message with context', {
    userId: 123,
    action: 'test-debug',
  });

  logger.info('This is an info message with context', {
    userId: 123,
    action: 'test-info',
    timestamp: new Date().toISOString(),
  });

  logger.warn('This is a warning message with context', {
    userId: 123,
    action: 'test-warning',
    issue: 'Disk space running low',
  });

  try {
    // Simulate an error
    throw new Error('This is a simulated error for testing');
  } catch (error) {
    logger.error('This is an error message', {
      error,
      userId: 123,
      action: 'test-error',
    });
  }
}

// When running directly, set up monitoring and generate sample logs
if (require.main === module) {
  setupMonitoring();
  generateSampleLogs();

  // Allow time for async operations to complete
  setTimeout(() => {
    logger.info('Example completed');
    process.exit(0);
  }, 2000);
}

// Export for usage in other files
export { logger, setupMonitoring };

/**
 * Logger configuration to handle different environments and settings
 */
export class LoggerConfig {
  readonly app: string;
  readonly stage: string;
  readonly isLocal: boolean;
  readonly isTesting: boolean;
  readonly isNest: boolean;

  readonly logging: {
    enabled: boolean;
    minLevel: string;
    debugServices?: string[];
    devConfig: {
      printMetadata: boolean;
      printStacktrace: boolean;
      includedServices: string[];
      excludedServices: string[];
    };
  };

  readonly datadog: {
    enabled: boolean;
    apiKey?: string;
  };

  readonly sentry: {
    enabled: boolean;
    dsn?: string;
  };

  constructor() {
    this.app = process.env.APP_NAME || 'blackjet-app';
    this.stage = process.env.NODE_ENV || 'development';
    this.isLocal = this.stage === 'development' || this.stage === 'local';
    this.isTesting = this.stage === 'test';
    this.isNest = process.env.NEST === 'true';

    this.logging = {
      enabled: process.env.LOGGING_ENABLED !== 'false',
      minLevel: process.env.LOG_LEVEL || (this.isLocal ? 'debug' : 'http'),
      debugServices: process.env.DEBUG_SERVICES?.split(','),
      devConfig: {
        printMetadata: process.env.LOG_PRINT_METADATA !== 'false',
        printStacktrace: process.env.LOG_PRINT_STACKTRACE !== 'false',
        includedServices: process.env.LOG_INCLUDED_SERVICES?.split(',') || [],
        excludedServices: process.env.LOG_EXCLUDED_SERVICES?.split(',') || [],
      },
    };

    this.datadog = {
      enabled: process.env.DATADOG_ENABLED === 'true',
      apiKey: process.env.DATADOG_API_KEY,
    };

    this.sentry = {
      enabled: process.env.SENTRY_ENABLED === 'true',
      dsn: process.env.SENTRY_DSN,
    };
  }
}

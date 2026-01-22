import { DynamicModule, Module, Provider } from '@nestjs/common';

import { NestLogger } from './nest-logger.adapter';
import { LoggingContextMiddleware } from './nest-logging-middleware';

/**
 * Options for configuring the NestJS Logger Module
 */
export interface LoggerModuleOptions {
  /**
   * Default service name to use for logging
   */
  serviceName: string;

  /**
   * Whether to apply the logging middleware globally
   */
  useLoggingMiddleware?: boolean;

  /**
   * Whether to make the logger available globally
   */
  isGlobal?: boolean;
}

/**
 * NestJS module for integrating the logger library
 */
@Module({})
export class LoggerModule {
  /**
   * Configure the logger module with options
   * @param options Configuration options
   * @returns Configured module
   */
  static forRoot(options: LoggerModuleOptions): DynamicModule {
    const { serviceName, isGlobal = true } = options;

    const loggerProvider: Provider = {
      provide: 'LOGGER',
      useFactory: () => new NestLogger(serviceName),
    };

    const middlewareProvider: Provider = {
      provide: LoggingContextMiddleware,
      useFactory: () => new LoggingContextMiddleware(serviceName),
    };

    return {
      module: LoggerModule,
      global: isGlobal,
      providers: [loggerProvider, middlewareProvider],
      exports: [loggerProvider, middlewareProvider],
    };
  }
}

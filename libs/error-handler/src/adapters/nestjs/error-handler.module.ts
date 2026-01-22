import { DynamicModule, Global, Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';

import type {
  ErrorHandlerConfig,
  NestErrorHandlerModuleOptions,
} from '../../interfaces/error-handler.interface';

import { ErrorHandlerService } from './error-handler.service';
import { SentryExceptionFilter } from './sentry-exception.filter';
import { SentryWebSocketFilter } from './sentry-websocket.filter';
import { SentryInterceptor } from './sentry.interceptor';
import { ERROR_HANDLER_CONFIG } from './constants';

/**
 * NestJS Error Handler Module
 */
@Global()
@Module({})
export class ErrorHandlerModule {
  /**
   * Register module with configuration
   */
  static forRoot(options: NestErrorHandlerModuleOptions): DynamicModule {
    const providers: unknown[] = [
      {
        provide: ERROR_HANDLER_CONFIG,
        useValue: options.config,
      },
      ErrorHandlerService,
    ];

    // Add global filter if enabled
    if (options.useGlobalFilters !== false) {
      providers.push({
        provide: APP_FILTER,
        useClass: SentryExceptionFilter,
      });
    }

    // Add global interceptor if enabled
    if (options.useGlobalInterceptors !== false) {
      providers.push({
        provide: APP_INTERCEPTOR,
        useClass: SentryInterceptor,
      });
    }

    // Add custom filters
    if (options.filters) {
      providers.push(...options.filters);
    }

    // Add custom interceptors
    if (options.interceptors) {
      providers.push(...options.interceptors);
    }

    // Add WebSocket filters if enabled
    if (options.useGlobalWebSocketFilters !== false) {
      providers.push(SentryWebSocketFilter);
    }

    // Add custom WebSocket filters
    if (options.webSocketFilters) {
      providers.push(...options.webSocketFilters);
    }

    return {
      module: ErrorHandlerModule,
      providers,
      exports: [ErrorHandlerService, ERROR_HANDLER_CONFIG, SentryWebSocketFilter],
    } as DynamicModule;
  }

  /**
   * Register module asynchronously
   */
  static forRootAsync(options: {
    useFactory: (...args: unknown[]) => Promise<ErrorHandlerConfig> | ErrorHandlerConfig;
    inject?: unknown[];
  }): DynamicModule {
    const configProvider: unknown = {
      provide: ERROR_HANDLER_CONFIG,
      useFactory: options.useFactory,
      inject: options.inject || [],
    };

    return {
      module: ErrorHandlerModule,
      providers: [
        configProvider,
        ErrorHandlerService,
        {
          provide: APP_FILTER,
          useClass: SentryExceptionFilter,
        },
        {
          provide: APP_INTERCEPTOR,
          useClass: SentryInterceptor,
        },
        SentryWebSocketFilter,
      ] as unknown[],
      exports: [ErrorHandlerService, ERROR_HANDLER_CONFIG, SentryWebSocketFilter],
    } as DynamicModule;
  }
}

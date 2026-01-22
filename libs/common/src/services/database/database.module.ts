/**
 * DatabaseModule - Factory module for creating DatabaseService instances
 */

import { DynamicModule, Module, Provider } from '@nestjs/common';

import { ConfigService } from '../config/config.service';

import { DatabaseService } from './database.service';
import { DatabaseServiceOptions } from './database.types';

export interface DatabaseModuleOptions extends DatabaseServiceOptions {
  /**
   * Whether to make the DatabaseService available globally
   * @default false
   */
  isGlobal?: boolean;

  /**
   * Whether to inject ConfigService
   * Set to false if using direct configs
   * @default true
   */
  useConfigService?: boolean;
}

@Module({})
export class DatabaseModule {
  /**
   * Create a DatabaseModule with DatabaseService configured for the entire application
   *
   * @example
   * ```typescript
   * // In your app.module.ts
   * import { DatabaseModule } from '@blackjet/common';
   *
   * @Module({
   *   imports: [
   *     DatabaseModule.forRoot({
   *       databases: { main: true, payment: true },
   *       healthCheckOnInit: true,
   *       isGlobal: true,
   *     }),
   *   ],
   * })
   * export class AppModule {}
   * ```
   */
  static forRoot(options: DatabaseModuleOptions = {}): DynamicModule {
    const useConfigService = options.useConfigService !== false;

    const databaseServiceProvider: Provider = {
      provide: DatabaseService,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      useFactory: (configService?: ConfigService<any>) => {
        const serviceOptions: DatabaseServiceOptions = {
          databases: options.databases,
          serviceName: options.serviceName || 'DatabaseService',
          healthCheckOnInit: options.healthCheckOnInit,
          configSource: options.configSource || 'config',
          directConfigs: options.directConfigs,
          configKeys: options.configKeys,
        };

        return new DatabaseService(serviceOptions, configService);
      },
      inject: useConfigService ? [ConfigService] : [],
    };

    return {
      module: DatabaseModule,
      global: options.isGlobal ?? false,
      providers: [databaseServiceProvider],
      exports: [DatabaseService],
    };
  }

  /**
   * Create a DatabaseModule for feature modules with a custom token
   *
   * @example
   * ```typescript
   * // In your feature.module.ts
   * import { DatabaseModule } from '@blackjet/common';
   *
   * const FEATURE_DATABASE = 'FEATURE_DATABASE';
   *
   * @Module({
   *   imports: [
   *     DatabaseModule.forFeature({
   *       token: FEATURE_DATABASE,
   *       databases: { main: true, payment: false },
   *       serviceName: 'FeatureDatabase',
   *     }),
   *   ],
   * })
   * export class FeatureModule {
   *   constructor(
   *     @Inject(FEATURE_DATABASE) private db: DatabaseService,
   *   ) {}
   * }
   * ```
   */
  static forFeature(options: DatabaseModuleOptions & { token: string | symbol }): DynamicModule {
    const useConfigService = options.useConfigService !== false;

    const databaseServiceProvider: Provider = {
      provide: options.token,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      useFactory: (configService?: ConfigService<any>) => {
        const serviceOptions: DatabaseServiceOptions = {
          databases: options.databases,
          serviceName: options.serviceName || String(options.token),
          healthCheckOnInit: options.healthCheckOnInit,
          configSource: options.configSource || 'config',
          directConfigs: options.directConfigs,
          configKeys: options.configKeys,
        };

        return new DatabaseService(serviceOptions, configService);
      },
      inject: useConfigService ? [ConfigService] : [],
    };

    return {
      module: DatabaseModule,
      providers: [databaseServiceProvider],
      exports: [options.token],
    };
  }

  /**
   * Create a DatabaseModule with direct configuration (no ConfigService needed)
   *
   * @example
   * ```typescript
   * import { DatabaseModule } from '@blackjet/common';
   *
   * @Module({
   *   imports: [
   *     DatabaseModule.forRootDirect({
   *       directConfigs: {
   *         main: {
   *           url: 'postgresql://user:pass@localhost:5432/db',
   *           ssl: false,
   *         },
   *       },
   *       databases: { main: true, payment: false },
   *       isGlobal: true,
   *     }),
   *   ],
   * })
   * export class AppModule {}
   * ```
   */
  static forRootDirect(
    options: Omit<DatabaseModuleOptions, 'configSource'> & {
      directConfigs: DatabaseServiceOptions['directConfigs'];
    },
  ): DynamicModule {
    return DatabaseModule.forRoot({
      ...options,
      configSource: 'direct',
      useConfigService: false,
    });
  }
}

/**
 * Factory function to create a DatabaseService instance outside of NestJS
 *
 * @example
 * ```typescript
 * import { createDatabaseService, createConfigService } from '@blackjet/common';
 *
 * // With ConfigService
 * const configService = createConfigService({ configSchema });
 * const dbService = createDatabaseService({
 *   databases: { main: true, payment: true },
 * }, configService);
 *
 * // With direct configs
 * const dbService = createDatabaseService({
 *   configSource: 'direct',
 *   directConfigs: {
 *     main: { url: 'postgresql://...', ssl: false },
 *   },
 * });
 *
 * await dbService.onModuleInit(); // Connect
 * const db = dbService.mainDb;
 * // ... use database
 * await dbService.onModuleDestroy(); // Disconnect
 * ```
 */
export function createDatabaseService(
  options: DatabaseServiceOptions,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  configService?: ConfigService<any>,
): DatabaseService {
  return new DatabaseService(options, configService);
}

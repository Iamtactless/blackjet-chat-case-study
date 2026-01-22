import { DynamicModule, Module, Provider } from '@nestjs/common';
import { z } from 'zod';

import { ConfigService, ConfigServiceOptions } from './config.service';

export interface ConfigModuleOptions<T = unknown> {
  configSchema: z.Schema<T>;
  envFilePath?: string;
  alternativeEnvFiles?: string[];
  requiredVariables?: string[];
  serviceName?: string;
  isGlobal?: boolean;
}

@Module({})
export class ConfigModule {
  /**
   * Create a ConfigModule with a typed ConfigService
   *
   * @example
   * ```typescript
   * // In your app.module.ts
   * import { ConfigModule } from '@blackjet/common';
   * import { configSchema } from './config/config.schema';
   *
   * @Module({
   *   imports: [
   *     ConfigModule.forRoot({
   *       configSchema,
   *       requiredVariables: ['DATABASE_URL', 'JWT_SECRET'],
   *       alternativeEnvFiles: ['.env.local', '.env.production'],
   *       isGlobal: true,
   *     }),
   *   ],
   * })
   * export class AppModule {}
   * ```
   */
  static forRoot<T>(options: ConfigModuleOptions<T>): DynamicModule {
    const configServiceProvider: Provider = {
      provide: ConfigService,
      useFactory: () => {
        const serviceOptions: ConfigServiceOptions<T> = {
          configSchema: options.configSchema,
          ...(options.envFilePath !== undefined && { envFilePath: options.envFilePath }),
          ...(options.alternativeEnvFiles !== undefined && {
            alternativeEnvFiles: options.alternativeEnvFiles,
          }),
          ...(options.requiredVariables !== undefined && {
            requiredVariables: options.requiredVariables,
          }),
          ...(options.serviceName !== undefined && { serviceName: options.serviceName }),
        };
        return new ConfigService<T>(serviceOptions);
      },
    };

    return {
      module: ConfigModule,
      global: options.isGlobal ?? false,
      providers: [configServiceProvider],
      exports: [ConfigService],
    };
  }

  /**
   * Create a ConfigModule for feature modules with a custom token
   *
   * @example
   * ```typescript
   * // In your feature.module.ts
   * import { ConfigModule } from '@blackjet/common';
   * import { featureConfigSchema } from './config/feature-config.schema';
   *
   * const FEATURE_CONFIG = 'FEATURE_CONFIG';
   *
   * @Module({
   *   imports: [
   *     ConfigModule.forFeature({
   *       token: FEATURE_CONFIG,
   *       configSchema: featureConfigSchema,
   *     }),
   *   ],
   * })
   * export class FeatureModule {}
   * ```
   */
  static forFeature<T>(
    options: ConfigModuleOptions<T> & { token: string | symbol },
  ): DynamicModule {
    const configServiceProvider: Provider = {
      provide: options.token,
      useFactory: () => {
        const serviceOptions: ConfigServiceOptions<T> = {
          configSchema: options.configSchema,
          envFilePath: options.envFilePath,
          alternativeEnvFiles: options.alternativeEnvFiles,
          requiredVariables: options.requiredVariables,
          serviceName: options.serviceName || String(options.token),
        };
        return new ConfigService<T>(serviceOptions);
      },
    };

    return {
      module: ConfigModule,
      providers: [configServiceProvider],
      exports: [options.token],
    };
  }
}

/**
 * Factory function to create a ConfigService instance outside of NestJS
 *
 * @example
 * ```typescript
 * import { createConfigService } from '@blackjet/common';
 * import { z } from 'zod';
 *
 * const schema = z.object({
 *   PORT: z.string().default('3000'),
 *   DATABASE_URL: z.string(),
 * });
 *
 * const configService = createConfigService({
 *   configSchema: schema,
 *   requiredVariables: ['DATABASE_URL'],
 * });
 *
 * const port = configService.get('PORT');
 * ```
 */
export function createConfigService<T>(options: ConfigServiceOptions<T>): ConfigService<T> {
  return new ConfigService<T>(options);
}

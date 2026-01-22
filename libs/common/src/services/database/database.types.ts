/**
 * Type definitions for the generic DatabaseService
 */

import type {
  createDatabaseClient,
  ExternalDatabaseConfigs,
  MainSchema,
  PaymentSchema,
} from '@blackjet/database';

export interface DatabaseServiceOptions {
  /**
   * Which databases to connect to
   * @default { main: true, payment: false }
   */
  databases?: {
    main?: boolean;
    payment?: boolean;
  };

  /**
   * Custom logger name
   * @default 'DatabaseService'
   */
  serviceName?: string;

  /**
   * Whether to perform health check on initialization
   * @default true
   */
  healthCheckOnInit?: boolean;

  /**
   * Database configuration source
   * Can be 'config' to use injected ConfigService or direct configs
   * @default 'config'
   */
  configSource?: 'config' | 'direct';

  /**
   * Direct database configurations (when configSource is 'direct')
   */
  directConfigs?: ExternalDatabaseConfigs;

  /**
   * Config keys to use when reading from ConfigService
   * Allows customization of which env variables to read
   */
  configKeys?: {
    databaseUrl?: string;
    databaseSsl?: string;
    paymentDatabaseUrl?: string;
    paymentDatabaseSsl?: string;
  };
}

export interface DatabaseConfig {
  main?: {
    url: string;
    ssl: boolean;
  };
  payment?: {
    url: string;
    ssl: boolean;
  };
}

export type DatabaseClientType = ReturnType<typeof createDatabaseClient>;

export type MainDatabaseType = ReturnType<DatabaseClientType['main']['getDb']>;

export type PaymentDatabaseType = ReturnType<DatabaseClientType['payment']['getDb']>;

export type { MainSchema, PaymentSchema };

export interface IConfigService {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  get<K extends string>(key: K): any;
}

export const DEFAULT_CONFIG_KEYS = {
  databaseUrl: 'DATABASE_URL',
  databaseSsl: 'DATABASE_SSL',
  paymentDatabaseUrl: 'PAYMENT_DATABASE_URL',
  paymentDatabaseSsl: 'PAYMENT_DATABASE_SSL',
} as const;

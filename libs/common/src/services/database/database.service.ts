/**
 * Generic DatabaseService for @blackjet/common
 *
 * This service provides a reusable database connection management
 * that can be configured for different applications
 */

import {
  checkDatabaseHealth,
  createDatabaseClient,
  ExternalDatabaseConfigs,
  MainSchema,
  PaymentSchema,
} from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { OnModuleDestroy, OnModuleInit } from '@nestjs/common';

import {
  DatabaseClientType,
  DatabaseConfig,
  DatabaseServiceOptions,
  DEFAULT_CONFIG_KEYS,
  IConfigService,
  MainDatabaseType,
  PaymentDatabaseType,
} from './database.types';

export const DATABASE_SERVICE = Symbol('DATABASE_SERVICE');

/**
 * Generic Database Service that can be configured for different use cases
 */
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger: Logger;
  private readonly options: DatabaseServiceOptions;

  // Database connections
  public db!: DatabaseClientType;
  public mainDb?: MainDatabaseType;
  public paymentDb?: PaymentDatabaseType;

  // Schema exports
  public readonly schema = MainSchema;
  public readonly paymentSchema = PaymentSchema;

  // Track which databases are enabled
  private readonly enabledDatabases: {
    main: boolean;
    payment: boolean;
  };

  constructor(options: DatabaseServiceOptions, configService?: IConfigService) {
    // Set default options
    this.options = {
      databases: { main: true, payment: false },
      serviceName: 'DatabaseService',
      healthCheckOnInit: true,
      configSource: 'config',
      configKeys: DEFAULT_CONFIG_KEYS,
      ...options,
    };

    this.logger = new Logger(this.options.serviceName!);
    this.enabledDatabases = {
      main: this.options.databases?.main ?? true,
      payment: this.options.databases?.payment ?? false,
    };

    // Store config service if using config source
    if (this.options.configSource === 'config' && !configService) {
      throw new Error('ConfigService is required when configSource is "config"');
    }

    this.configService = configService;
  }

  private configService?: IConfigService;

  /**
   * Initialize database connections on module initialization
   */
  async onModuleInit() {
    await this.connect();
    this.logger.info('Database connections established', {
      main: this.enabledDatabases.main,
      payment: this.enabledDatabases.payment,
    });
  }

  /**
   * Clean up database connections on module destruction
   */
  async onModuleDestroy() {
    if (this.db) {
      await this.db.closeAll();
      this.logger.info('Database connections closed');
    }
  }

  /**
   * Connect to the configured databases
   */
  private async connect() {
    try {
      const databaseConfigs = this.getDatabaseConfigs();

      this.logger.debug('Creating database client with configuration', {
        mainEnabled: this.enabledDatabases.main,
        mainUrl: databaseConfigs.main?.url?.substring(0, 20) + '...',
        mainSsl: databaseConfigs.main?.ssl,
        paymentEnabled: this.enabledDatabases.payment,
        paymentUrl: databaseConfigs.payment?.url?.substring(0, 20) + '...',
        paymentSsl: databaseConfigs.payment?.ssl,
      });

      this.db = createDatabaseClient(databaseConfigs as ExternalDatabaseConfigs);

      // Set up main database if enabled
      if (this.enabledDatabases.main) {
        this.mainDb = this.db.main.getDb();

        if (this.options.healthCheckOnInit) {
          await checkDatabaseHealth(this.mainDb);
          this.logger.info('Connected to main database');
        }
      }

      // Set up payment database if enabled
      if (this.enabledDatabases.payment) {
        this.paymentDb = this.db.payment.getDb();

        if (this.options.healthCheckOnInit && this.paymentDb) {
          await checkDatabaseHealth(this.paymentDb);
          this.logger.info('Connected to payment database');
        }
      }
    } catch (error) {
      this.logger.error('Failed to connect to database', { error });
      throw error;
    }
  }

  /**
   * Get database configurations based on the configured source
   */
  private getDatabaseConfigs(): DatabaseConfig {
    if (this.options.configSource === 'direct') {
      // Use directly provided configs
      if (!this.options.directConfigs) {
        throw new Error('directConfigs is required when configSource is "direct"');
      }
      return this.options.directConfigs as DatabaseConfig;
    }

    // Use ConfigService to get configs
    if (!this.configService) {
      throw new Error('ConfigService is not available');
    }

    const keys = this.options.configKeys || DEFAULT_CONFIG_KEYS;
    const configs: DatabaseConfig = {};

    // Configure main database if enabled
    if (this.enabledDatabases.main) {
      configs.main = {
        url: this.configService.get(keys.databaseUrl!),
        ssl:
          this.configService.get(keys.databaseSsl!) === true ||
          this.configService.get(keys.databaseSsl!) === 'true',
      };
    }

    // Configure payment database if enabled
    if (this.enabledDatabases.payment) {
      configs.payment = {
        url: this.configService.get(keys.paymentDatabaseUrl!),
        ssl:
          this.configService.get(keys.paymentDatabaseSsl!) === true ||
          this.configService.get(keys.paymentDatabaseSsl!) === 'true',
      };
    }

    return configs;
  }

  /**
   * Get the main database connection
   * @throws Error if main database is not enabled
   */
  getMainDb(): MainDatabaseType {
    if (!this.mainDb) {
      throw new Error('Main database is not enabled or not connected');
    }
    return this.mainDb;
  }

  /**
   * Get the payment database connection
   * @throws Error if payment database is not enabled
   */
  getPaymentDb(): PaymentDatabaseType {
    if (!this.paymentDb) {
      throw new Error('Payment database is not enabled or not connected');
    }
    return this.paymentDb;
  }

  /**
   * Check if main database is connected and healthy
   */
  async isMainDbHealthy(): Promise<boolean> {
    if (!this.mainDb) {
      return false;
    }
    return checkDatabaseHealth(this.mainDb);
  }

  /**
   * Check if payment database is connected and healthy
   */
  async isPaymentDbHealthy(): Promise<boolean> {
    if (!this.paymentDb) {
      return false;
    }
    return checkDatabaseHealth(this.paymentDb);
  }

  /**
   * Reconnect to databases
   */
  async reconnect(): Promise<void> {
    this.logger.info('Reconnecting to databases...');

    // Close existing connections
    if (this.db) {
      await this.db.closeAll();
    }

    // Reconnect
    await this.connect();
  }
}

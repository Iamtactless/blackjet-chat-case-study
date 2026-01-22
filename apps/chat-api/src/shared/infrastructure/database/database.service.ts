import {
  checkDatabaseHealth,
  createDatabaseClient,
  MainSchema,
} from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import {
  Inject,
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';

import { ConfigService } from '~/shared/config/config.service';

/**
 * Service for database operations
 */
@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('DatabaseService');
  public db: ReturnType<typeof createDatabaseClient>;
  public mainDb: ReturnType<typeof this.db.main.getDb>;
  public readonly schema = MainSchema;
  private isShuttingDown = false;

  constructor(
    @Inject('ConfigService') private readonly configService: ConfigService,
  ) {}

  /**
   * Initialize database connections on module initialization
   */
  async onModuleInit() {
    await this.connectToMainDatabase();
    this.logger.info('Database connections established');
  }

  /**
   * Clean up database connections on module destruction
   */
  async onModuleDestroy() {
    this.isShuttingDown = true;

    const environment = this.configService.get('NODE_ENV');
    const isNotProduction = environment !== 'production';
    const shutdownMessage = isNotProduction
      ? 'Database connections closing (HMR)...'
      : 'Database connections closing...';

    this.logger.info(shutdownMessage);

    try {
      // Shorter wait time in development for faster HMR
      const waitTime = isNotProduction ? 200 : 1000;
      await new Promise((resolve) => setTimeout(resolve, waitTime));

      // Close all connections
      await this.db.closeAll();

      if (isNotProduction) {
        this.logger.info('Database connections closed (HMR)');
      } else {
        this.logger.info('Database connections closed');
      }
    } catch (error) {
      this.logger.error('Error closing database connections', { error });
      // Don't throw - we want shutdown to continue
    }
  }

  public isClosing(): boolean {
    return this.isShuttingDown;
  }

  /**
   * Connect to the main database
   */
  private async connectToMainDatabase() {
    try {
      // Create database client with external configuration
      const databaseConfigs = {
        main: {
          url: this.configService.get('DATABASE_URL'),
          ssl: this.configService.get('DATABASE_SSL'),
        },
        payment: {
          url: this.configService.get('PAYMENT_DATABASE_URL'),
          ssl: this.configService.get('PAYMENT_DATABASE_SSL'),
        },
      };

      this.logger.debug(
        'Creating database client with external configuration',
        {
          mainUrl: databaseConfigs.main.url?.substring(0, 20) + '...',
          mainSsl: databaseConfigs.main.ssl,
          paymentUrl: databaseConfigs.payment.url?.substring(0, 20) + '...',
          paymentSsl: databaseConfigs.payment.ssl,
        },
      );

      this.db = createDatabaseClient(databaseConfigs);
      this.mainDb = this.db.main.getDb();

      // Verify the connection
      await checkDatabaseHealth(this.mainDb);
      this.logger.info('Connected to main database');
    } catch (error) {
      this.logger.error('Failed to connect to main database', { error });
      throw error;
    }
  }
}

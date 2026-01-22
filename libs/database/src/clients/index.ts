import { ExternalDatabaseConfigs, setDatabaseConfigs } from '../config';

import { MainDatabaseClient, createMainDatabaseClient } from './main';
import { PaymentDatabaseClient, createPaymentDatabaseClient } from './payment';

export { MainDatabaseClient, PaymentDatabaseClient };

/**
 * Unified database client that provides access to all database clients
 */
export class DatabaseClient {
  private static instance: DatabaseClient;

  readonly main: MainDatabaseClient;
  readonly payment: PaymentDatabaseClient;

  /**
   * Private constructor to enforce singleton pattern
   */
  private constructor(configs?: ExternalDatabaseConfigs) {
    if (configs) {
      // Create clients with provided configurations
      this.main = createMainDatabaseClient(configs.main);
      this.payment = createPaymentDatabaseClient(configs.payment);
    } else {
      // Use legacy constructor (fallback for backward compatibility)
      this.main = createMainDatabaseClient();
      this.payment = createPaymentDatabaseClient();
    }
  }

  /**
   * Get singleton instance of DatabaseClient
   * @deprecated Use createDatabaseClient(configs) instead
   */
  public static getInstance(): DatabaseClient {
    if (!DatabaseClient.instance) {
      DatabaseClient.instance = new DatabaseClient();
    }
    return DatabaseClient.instance;
  }

  /**
   * Create a new instance with provided configurations
   */
  public static createWithConfig(configs: ExternalDatabaseConfigs): DatabaseClient {
    // Set global configs for backward compatibility
    setDatabaseConfigs(configs);

    // Always create a new instance when configs are provided
    return new DatabaseClient(configs);
  }

  /**
   * Close all database connections
   */
  public async closeAll(): Promise<void> {
    await Promise.all([this.main.close(), this.payment.close()]);
  }
}

/**
 * Create or get the unified database client instance
 * @param configs External database configurations (required for new usage)
 * @returns DatabaseClient instance
 */
export function createDatabaseClient(configs?: ExternalDatabaseConfigs): DatabaseClient {
  if (configs) {
    // Create a new instance with provided configurations
    return DatabaseClient.createWithConfig(configs);
  }

  // Legacy usage - use singleton (deprecated)
  console.warn(
    'Warning: createDatabaseClient() called without configuration. This is deprecated. ' +
      'Please provide database configurations: createDatabaseClient({ main: {...}, payment: {...} })',
  );
  return DatabaseClient.getInstance();
}

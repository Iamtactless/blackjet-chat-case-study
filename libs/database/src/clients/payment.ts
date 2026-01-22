import { createDatabasePool, createDrizzleClient, DatabaseConfig } from '../config';
import * as schema from '../schemas/payment';

import { BaseDatabaseClient } from './base';

/**
 * Client for the payment database
 */
export class PaymentDatabaseClient extends BaseDatabaseClient<typeof schema> {
  constructor(config?: DatabaseConfig) {
    super('payment', config);

    // If config is provided, use it directly; otherwise rely on parent's initialization
    if (config) {
      // Pool is already created in parent constructor
      this.db = createDrizzleClient('payment', this.pool, schema);
    } else {
      // Initialize the db with the schema to enable query capabilities (fallback)
      const pool = createDatabasePool('payment');
      this.pool = pool;
      this.db = createDrizzleClient('payment', pool, schema);
    }
  }

  /**
   * Example of a database-specific helper method
   * You can add custom methods specific to payment database operations
   */
  // async findTransactionById(id: string) {
  //   return this.db.query.transactions.findFirst({
  //     where: (transactions, { eq }) => eq(transactions.id, id),
  //   });
  // }

  // Add more payment database-specific methods as needed
}

/**
 * Factory function to create the payment database client
 */
export function createPaymentDatabaseClient(config?: DatabaseConfig): PaymentDatabaseClient {
  return new PaymentDatabaseClient(config);
}

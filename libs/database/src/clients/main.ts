import { createDatabasePool, createDrizzleClient, DatabaseConfig } from '../config';
import * as schema from '../schemas/main';

import { BaseDatabaseClient } from './base';

/**
 * Client for the main database
 */
export class MainDatabaseClient extends BaseDatabaseClient<typeof schema> {
  constructor(config?: DatabaseConfig) {
    super('main', config);

    // If config is provided, use it directly; otherwise rely on parent's initialization
    if (config) {
      // Pool is already created in parent constructor
      this.db = createDrizzleClient('main', this.pool, schema);
    } else {
      // Initialize the db with the schema to enable query capabilities (fallback)
      const pool = createDatabasePool('main');
      this.pool = pool;
      this.db = createDrizzleClient('main', pool, schema);
    }
  }

  /**
   * Example of a database-specific helper method
   * You can add custom methods specific to main database operations
   */
  // async findUserById(id: string) {
  //   return this.db.query.users.findFirst({
  //     where: (users, { eq }) => eq(users.id, id),
  //   });
  // }

  // Add more main database-specific methods as needed
}

/**
 * Factory function to create the main database client
 */
export function createMainDatabaseClient(config?: DatabaseConfig): MainDatabaseClient {
  return new MainDatabaseClient(config);
}

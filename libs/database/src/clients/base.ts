import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import { DatabaseConfig, DatabaseType, createDatabasePool, createDrizzleClient } from '../config';

/**
 * Abstract base class for database clients
 */
export abstract class BaseDatabaseClient<Schema extends Record<string, unknown>> {
  protected db: NodePgDatabase<Schema>;
  protected type: DatabaseType;
  protected pool: Pool;

  constructor(type: DatabaseType, config?: DatabaseConfig) {
    this.type = type;

    if (config) {
      // Create pool from provided configuration
      this.pool = new Pool({
        connectionString: config.url,
        ssl: config.ssl ? { rejectUnauthorized: false } : undefined,
      });
    } else {
      // Use the existing configuration system (fallback)
      this.pool = createDatabasePool(type);
    }

    // Pass the schema to createDrizzleClient to enable query capabilities
    const schema = this as unknown as Schema;
    this.db = createDrizzleClient(type, this.pool, schema) as unknown as NodePgDatabase<Schema>;
  }

  /**
   * Get the raw Drizzle ORM instance
   */
  public getDb(): NodePgDatabase<Schema> {
    return this.db;
  }

  /**
   * Close the database connection
   */
  public async close(): Promise<void> {
    try {
      if (this.pool) {
        await this.pool.end();
      } else {
        console.warn(
          `Warning: Could not close database connection for ${this.type} - pool not found`,
        );
      }
    } catch (error) {
      console.error(`Error closing database connection for ${this.type}:`, error);
    }
  }
}

/**
 * Factory function to create a database client instance
 */
export function createClient<T extends BaseDatabaseClient<Record<string, unknown>>>(
  ClientClass: new (type: DatabaseType, config?: DatabaseConfig) => T,
  type: DatabaseType,
  config?: DatabaseConfig,
): T {
  return new ClientClass(type, config);
}

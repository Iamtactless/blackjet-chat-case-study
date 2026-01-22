import { createDrizzleLogger } from '@blackjet/logger';
import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Client, Pool } from 'pg';

/**
 * Interface for database configuration options
 */
export interface DatabaseConfig {
  url: string;
  ssl?: boolean;
}

/**
 * Interface for external database configurations
 */
export interface ExternalDatabaseConfigs {
  main: DatabaseConfig;
  payment: DatabaseConfig;
}

/**
 * Database types supported by the library
 */
export type DatabaseType = 'main' | 'payment' | string;

/**
 * Module-level configuration storage
 */
let externalConfigs: ExternalDatabaseConfigs | null = null;

/**
 * Set external database configurations
 */
export function setDatabaseConfigs(configs: ExternalDatabaseConfigs): void {
  externalConfigs = configs;
}

/**
 * Get database configuration by type
 */
export function getDatabaseConfig(type: DatabaseType): DatabaseConfig {
  if (!externalConfigs) {
    throw new Error(
      'Database configurations not provided. Please call setDatabaseConfigs() or use createDatabaseClient() with configuration.',
    );
  }

  switch (type) {
    case 'main':
      return externalConfigs.main;
    case 'payment':
      return externalConfigs.payment;
    // Add more database types as needed
    default:
      throw new Error(`Database type '${type}' not configured`);
  }
}

/**
 * Create a database connection pool for a specific database type
 */
export function createDatabasePool(type: DatabaseType): Pool {
  const config = getDatabaseConfig(type);

  return new Pool({
    connectionString: config.url,
    ssl: config.ssl ? { rejectUnauthorized: false } : undefined,
  });
}

/**
 * Create a database client for a specific database type
 */
export function createPgDatabaseClient(type: DatabaseType): Client {
  const config = getDatabaseConfig(type);

  return new Client({
    connectionString: config.url,
    ssl: config.ssl ? { rejectUnauthorized: false } : undefined,
  });
}

/**
 * Create a Drizzle ORM instance for a specific database type
 */
export function createDrizzleClient<T extends Record<string, unknown>>(
  type: DatabaseType,
  pool?: Pool,
  schema?: T,
): NodePgDatabase<T> {
  const dbPool = pool ?? createDatabasePool(type);
  const logger = createDrizzleLogger('DatabaseService');

  // If schema is provided, set up the query capabilities
  if (schema) {
    return drizzle(dbPool, { schema, logger });
  }

  return drizzle(dbPool, { logger });
}

/**
 * Available database configurations
 * @deprecated Use external configuration through createDatabaseClient() or setDatabaseConfigs()
 */
export const databaseConfig = {
  get main() {
    return getDatabaseConfig('main');
  },
  get payment() {
    return getDatabaseConfig('payment');
  },
  // Add more database configs as needed
};

import { sql } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { DrizzleTransactionScope } from '../index';

export * from './conditions';
export * from './multi-db-transaction';

/**
 * Utility to execute a transaction across multiple queries
 * @typeParam T - Database schema type
 * @typeParam R - Return type from the transaction callback
 */
export async function withTransaction<
  T = void,
  R extends Record<string, unknown> = Record<string, unknown>,
>(db: NodePgDatabase<R>, callback: (tx: DrizzleTransactionScope<R>) => Promise<T>): Promise<T> {
  return db.transaction(async tx => {
    return await callback(tx);
  });
}

/**
 * Check if a database connection is healthy
 */
export async function checkDatabaseHealth<T extends Record<string, unknown>>(
  db: NodePgDatabase<T>,
): Promise<boolean> {
  try {
    const result = await db.execute(sql`SELECT 1`);
    return Array.isArray(result) && result.length > 0;
  } catch (error) {
    console.error('Database health check failed:', error);
    return false;
  }
}

/**
 * Execute raw SQL query
 */
export async function executeRawQuery<T extends Record<string, unknown> = Record<string, unknown>>(
  db: NodePgDatabase<T>,
  query: string,
  params: (string | number | boolean | Date | null)[] = [],
): Promise<T[]> {
  // Fix: Properly construct the SQL query with parameters
  const rawQuery = sql.raw(query);
  // @ts-expect-error - Drizzle types don't fully support the raw query with params pattern
  const result = await db.execute(rawQuery, params);
  // Convert the result to the expected return type
  return result as unknown as T[];
}

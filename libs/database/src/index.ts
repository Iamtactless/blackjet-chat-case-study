import { ExtractTablesWithRelations } from 'drizzle-orm';
import { NodePgDatabase, NodePgQueryResultHKT } from 'drizzle-orm/node-postgres';
import { PgTransaction } from 'drizzle-orm/pg-core';
import * as Pg from 'pg';

import * as CmsSchema from './schemas/cms';
import * as MainSchema from './schemas/main';
import * as PaymentSchema from './schemas/payment';

/**
 * Type of the drizzle/node-postgres transaction for the main database.
 */
export type MainDrizzleTransactionScope = PgTransaction<
  NodePgQueryResultHKT,
  typeof MainSchema,
  ExtractTablesWithRelations<typeof MainSchema>
>;

/**
 * Type of the drizzle/node-postgres transaction for the payment database.
 */
export type PaymentDrizzleTransactionScope = PgTransaction<
  NodePgQueryResultHKT,
  typeof PaymentSchema,
  ExtractTablesWithRelations<typeof PaymentSchema>
>;

export type CmsDrizzleTransactionScope = PgTransaction<
  NodePgQueryResultHKT,
  typeof CmsSchema,
  ExtractTablesWithRelations<typeof CmsSchema>
>;

/**
 * Generic type for drizzle/node-postgres transactions.
 * Use this when you need a generic transaction type or when creating utilities
 * that work with any database transaction.
 */
export type DrizzleTransactionScope<T extends Record<string, unknown>> = PgTransaction<
  NodePgQueryResultHKT,
  T,
  ExtractTablesWithRelations<T>
>;

// eslint-disable-next-line simple-import-sort/exports
export * from 'drizzle-orm';
export * from './clients';
export * from './config';
export * from './utils';

// Export schemas
export { CmsSchema, MainSchema, PaymentSchema };

// Export raw pg library for advanced usage
export { Pg };

// Export database type for external usage
export type { NodePgDatabase };

// Re-export important types for external usage
export type { DatabaseConfig, ExternalDatabaseConfigs } from './config';

// Re-export enums for external usage
export { AppVariableDataType } from './schemas/main/app-variables.schema';

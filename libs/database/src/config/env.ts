/**
 * @deprecated This file is deprecated. Database configurations should be provided externally.
 * Use createDatabaseClient({ main: { url: '...', ssl: ... }, payment: { url: '...', ssl: ... } })
 * instead of relying on environment variables loaded within the database library.
 *
 * This file is kept for backward compatibility only.
 */

import 'dotenv/config';
import { z } from 'zod';

console.warn(
  'Warning: Database library is loading environment variables internally. ' +
    'This is deprecated. Please provide database configurations externally through createDatabaseClient().',
);

/**
 * Utility function to construct database URL from individual components
 */
function constructDatabaseUrl(components: {
  user: string;
  pass: string;
  dns: string;
  port: string;
  db: string;
  connParam: string;
}): string {
  return `postgresql://${components.user}:${components.pass}@${components.dns}:${components.port}/${components.db}${components.connParam}`;
}

/**
 * Environment variables schema for database connections
 * @deprecated Use external configuration instead
 */
const envSchema = z.object({
  // Main database components
  DB_USER: z.string(),
  DB_PASS: z.string(),
  DB_INTERNAL_DNS: z.string(),
  DB_PORT: z.string(),
  DB_DB: z.string(),
  DB_CONN_PARAM: z.string(),

  // Payment database components
  PDB_USER: z.string(),
  PDB_PASS: z.string(),
  PDB_INTERNAL_DNS: z.string(),
  PDB_PORT: z.string(),
  PDB_DB: z.string(),
  PDB_CONN_PARAM: z.string(),

  // SSL settings
  DATABASE_SSL: z
    .enum(['true', 'false'])
    .optional()
    .transform(val => val === 'true'),

  PAYMENT_DATABASE_SSL: z
    .enum(['true', 'false'])
    .optional()
    .transform(val => val === 'true'),

  // Add other database URLs as needed
  // LOGS_DATABASE_URL: z.string().url().optional(),
  // USER_DATABASE_URL: z.string().url().optional(),
});

// Parse and validate environment variables
const rawEnv = envSchema.parse(process.env);

// Construct database URLs from components
export const env = {
  ...rawEnv,
  DATABASE_URL: constructDatabaseUrl({
    user: rawEnv.DB_USER,
    pass: rawEnv.DB_PASS,
    dns: rawEnv.DB_INTERNAL_DNS,
    port: rawEnv.DB_PORT,
    db: rawEnv.DB_DB,
    connParam: rawEnv.DB_CONN_PARAM,
  }),
  PAYMENT_DATABASE_URL: constructDatabaseUrl({
    user: rawEnv.PDB_USER,
    pass: rawEnv.PDB_PASS,
    dns: rawEnv.PDB_INTERNAL_DNS,
    port: rawEnv.PDB_PORT,
    db: rawEnv.PDB_DB,
    connParam: rawEnv.PDB_CONN_PARAM,
  }),
};

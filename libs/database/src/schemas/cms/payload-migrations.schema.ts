import { sql } from 'drizzle-orm';
import { index, numeric, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';

export const payloadMigrations = payloadCmsSchema.table(
  'payload_migrations',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    name: varchar('name'),
    batch: numeric('batch'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index('payload_migrations_created_at_idx').on(table.createdAt),
    index('payload_migrations_updated_at_idx').on(table.updatedAt),
  ],
);

export const insertPayloadMigrationsSchema = createInsertSchema(payloadMigrations);
export const selectPayloadMigrationsSchema = createSelectSchema(payloadMigrations);

export type PayloadMigrations = typeof payloadMigrations.$inferSelect;
export type NewPayloadMigrations = typeof payloadMigrations.$inferInsert;

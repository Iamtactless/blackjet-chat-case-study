import { relations, sql } from 'drizzle-orm';
import { index, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadPreferencesRels } from './payload-preferences-rels.schema';

export const payloadPreferences = payloadCmsSchema.table(
  'payload_preferences',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    key: varchar('key'),
    value: varchar('value'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index('payload_preferences_created_at_idx').on(table.createdAt),
    index('payload_preferences_key_idx').on(table.key),
    index('payload_preferences_updated_at_idx').on(table.updatedAt),
  ],
);

export const payloadPreferencesRelations = relations(payloadPreferences, ({ one, many }) => ({
  payloadPreferencesRels: many(payloadPreferencesRels),
}));

export const insertPayloadPreferencesSchema = createInsertSchema(payloadPreferences);
export const selectPayloadPreferencesSchema = createSelectSchema(payloadPreferences);

export type PayloadPreferences = typeof payloadPreferences.$inferSelect;
export type NewPayloadPreferences = typeof payloadPreferences.$inferInsert;

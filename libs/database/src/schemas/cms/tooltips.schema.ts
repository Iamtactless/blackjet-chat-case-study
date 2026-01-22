import { relations, sql } from 'drizzle-orm';
import { boolean, index, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadLockedDocumentsRels } from './payload-locked-documents-rels.schema';

export const payloadTooltips = payloadCmsSchema.table(
  'tooltips',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    key: varchar('key').notNull(),
    title: varchar('title').notNull(),
    content: varchar('content').notNull(),
    isActive: boolean('is_active').default(true),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index('tooltips_created_at_idx').on(table.createdAt),
    uniqueIndex('tooltips_key_idx').on(table.key),
    index('tooltips_updated_at_idx').on(table.updatedAt),
  ],
);

export const payloadTooltipsRelations = relations(payloadTooltips, ({ one, many }) => ({
  payloadLockedDocumentsRels: many(payloadLockedDocumentsRels),
}));

export const insertPayloadTooltipsSchema = createInsertSchema(payloadTooltips);
export const selectPayloadTooltipsSchema = createSelectSchema(payloadTooltips);

export type PayloadTooltips = typeof payloadTooltips.$inferSelect;
export type NewPayloadTooltips = typeof payloadTooltips.$inferInsert;

import { relations, sql } from 'drizzle-orm';
import { index, numeric, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadLockedDocumentsRels } from './payload-locked-documents-rels.schema';

export const payloadLegals = payloadCmsSchema.table(
  'legals',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    title: varchar('title').notNull(),
    content: varchar('content').notNull(),
    order: numeric('order').notNull().default('7'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index('legals_updated_at_idx').on(table.updatedAt),
    index('legals_created_at_idx').on(table.createdAt),
  ],
);

export const payloadLegalsRelations = relations(payloadLegals, ({ one, many }) => ({
  payloadLockedDocumentsRels: many(payloadLockedDocumentsRels),
}));

export const insertPayloadLegalsSchema = createInsertSchema(payloadLegals);
export const selectPayloadLegalsSchema = createSelectSchema(payloadLegals);

export type PayloadLegals = typeof payloadLegals.$inferSelect;
export type NewPayloadLegals = typeof payloadLegals.$inferInsert;

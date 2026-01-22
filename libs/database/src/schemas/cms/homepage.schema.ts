import { relations, sql } from 'drizzle-orm';
import { index, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadLockedDocumentsRels } from './payload-locked-documents-rels.schema';

export const payloadHomepage = payloadCmsSchema.table(
  'homepage',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    title: varchar('title').notNull(),
    someTextField: varchar('some_text_field').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index('homepage_updated_at_idx').on(table.updatedAt),
    index('homepage_created_at_idx').on(table.createdAt),
  ],
);

export const payloadHomepageRelations = relations(payloadHomepage, ({ many }) => ({
  payloadLockedDocumentsRels: many(payloadLockedDocumentsRels),
}));

export const insertPayloadHomepageSchema = createInsertSchema(payloadHomepage);
export const selectPayloadHomepageSchema = createSelectSchema(payloadHomepage);

export type PayloadHomepage = typeof payloadHomepage.$inferSelect;
export type NewPayloadHomepage = typeof payloadHomepage.$inferInsert;

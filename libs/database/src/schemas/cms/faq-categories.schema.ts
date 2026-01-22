import { relations, sql } from 'drizzle-orm';
import { index, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadFaqsRels } from './faqs-rels.schema';
import { payloadLockedDocumentsRels } from './payload-locked-documents-rels.schema';

export const payloadFaqCategories = payloadCmsSchema.table(
  'faq_categories',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    name: varchar('name').notNull(),
    slug: varchar('slug').notNull(),
    description: varchar('description'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    uniqueIndex('faq_categories_slug_idx').on(table.slug),
    index('faq_categories_updated_at_idx').on(table.updatedAt),
    index('faq_categories_created_at_idx').on(table.createdAt),
  ],
);

export const payloadFaqCategoriesRelations = relations(payloadFaqCategories, ({ one, many }) => ({
  payloadFaqsRels: many(payloadFaqsRels),
  payloadLockedDocumentsRels: many(payloadLockedDocumentsRels),
}));

export const insertPayloadFaqCategoriesSchema = createInsertSchema(payloadFaqCategories);
export const selectPayloadFaqCategoriesSchema = createSelectSchema(payloadFaqCategories);

export type PayloadFaqCategories = typeof payloadFaqCategories.$inferSelect;
export type NewPayloadFaqCategories = typeof payloadFaqCategories.$inferInsert;

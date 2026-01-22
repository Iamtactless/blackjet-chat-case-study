import { relations, sql } from 'drizzle-orm';
import { index, numeric, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadFaqsRels } from './faqs-rels.schema';
import { payloadLockedDocumentsRels } from './payload-locked-documents-rels.schema';

export const payloadFaqs = payloadCmsSchema.table(
  'faqs',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    title: varchar('title'),
    question: varchar('question').notNull(),
    answer: varchar('answer').notNull(),
    order: numeric('order').notNull().default('27'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index('faqs_updated_at_idx').on(table.updatedAt),
    index('faqs_created_at_idx').on(table.createdAt),
  ],
);

export const payloadFaqsRelations = relations(payloadFaqs, ({ one, many }) => ({
  payloadFaqsRels: many(payloadFaqsRels),
  payloadLockedDocumentsRels: many(payloadLockedDocumentsRels),
}));

export const insertPayloadFaqsSchema = createInsertSchema(payloadFaqs);
export const selectPayloadFaqsSchema = createSelectSchema(payloadFaqs);

export type PayloadFaqs = typeof payloadFaqs.$inferSelect;
export type NewPayloadFaqs = typeof payloadFaqs.$inferInsert;

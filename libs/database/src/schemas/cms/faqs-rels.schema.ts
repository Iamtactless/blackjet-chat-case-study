import { relations, sql } from 'drizzle-orm';
import { index, integer, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadFaqCategories } from './faq-categories.schema';
import { payloadFaqs } from './faqs.schema';

export const payloadFaqsRels = payloadCmsSchema.table(
  'faqs_rels',
  {
    id: integer('id').default(sql`nextval('payload_cms.faqs_rels_id_seq'::regclass)`),
    order: integer('order'),
    parentId: uuid('parent_id').notNull(),
    path: varchar('path').notNull(),
    faqCategoriesId: uuid('faq_categories_id'),
  },
  table => [
    index('faqs_rels_order_idx').on(table.order),
    index('faqs_rels_parent_idx').on(table.parentId),
    index('faqs_rels_path_idx').on(table.path),
    index('faqs_rels_faq_categories_id_idx').on(table.faqCategoriesId),
  ],
);

export const payloadFaqsRelsRelations = relations(payloadFaqsRels, ({ one, many }) => ({
  faqCategories: one(payloadFaqCategories, {
    fields: [payloadFaqsRels.faqCategoriesId],
    references: [payloadFaqCategories.id],
  }),
  parent: one(payloadFaqs, {
    fields: [payloadFaqsRels.parentId],
    references: [payloadFaqs.id],
  }),
}));

export const insertPayloadFaqsRelsSchema = createInsertSchema(payloadFaqsRels);
export const selectPayloadFaqsRelsSchema = createSelectSchema(payloadFaqsRels);

export type PayloadFaqsRels = typeof payloadFaqsRels.$inferSelect;
export type NewPayloadFaqsRels = typeof payloadFaqsRels.$inferInsert;

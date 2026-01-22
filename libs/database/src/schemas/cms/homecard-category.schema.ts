import { relations, sql } from 'drizzle-orm';
import { index, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadHomecardsAnnouncements } from './homecards-announcements.schema';
import { payloadHomecardsMessages } from './homecards-messages.schema';
import { payloadHomecardsSpecialSale } from './homecards-special-sale.schema';
import { payloadHomecards } from './homecards.schema';
import { payloadLockedDocumentsRels } from './payload-locked-documents-rels.schema';

export const payloadHomecardCategory = payloadCmsSchema.table(
  'homecard_category',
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
    index('homecard_category_created_at_idx').on(table.createdAt),
    uniqueIndex('homecard_category_slug_idx').on(table.slug),
    index('homecard_category_updated_at_idx').on(table.updatedAt),
  ],
);

export const payloadHomecardCategoryRelations = relations(
  payloadHomecardCategory,
  ({ one, many }) => ({
    payloadHomecards: many(payloadHomecards),
    payloadHomecardsAnnouncements: many(payloadHomecardsAnnouncements),
    payloadHomecardsMessages: many(payloadHomecardsMessages),
    payloadHomecardsSpecialSales: many(payloadHomecardsSpecialSale),
    payloadLockedDocumentsRels: many(payloadLockedDocumentsRels),
  }),
);

export const insertPayloadHomecardCategorySchema = createInsertSchema(payloadHomecardCategory);
export const selectPayloadHomecardCategorySchema = createSelectSchema(payloadHomecardCategory);

export type PayloadHomecardCategory = typeof payloadHomecardCategory.$inferSelect;
export type NewPayloadHomecardCategory = typeof payloadHomecardCategory.$inferInsert;

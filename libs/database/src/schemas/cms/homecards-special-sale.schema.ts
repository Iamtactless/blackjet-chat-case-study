import { relations, sql } from 'drizzle-orm';
import { boolean, index, numeric, pgEnum, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadHomecardCategory } from './homecard-category.schema';
import { payloadLockedDocumentsRels } from './payload-locked-documents-rels.schema';

export const homecardsSpecialSaleDismissOptionEnum = pgEnum(
  'homecards_special_sale_dismiss_option',
  ['close', 'snooze', 'none'],
);

export const homecardsSpecialSaleOrderShownEnum = pgEnum('homecards_special_sale_order_shown', [
  'TOP',
  'SECOND_TOP',
  'MOST_RECENT',
]);

export const payloadHomecardsSpecialSale = payloadCmsSchema.table(
  'homecards_special_sale',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    label: varchar('label'),
    title: varchar('title').notNull(),
    description: varchar('description'),
    categoryId: uuid('category_id'),
    dismissOption: homecardsSpecialSaleDismissOptionEnum('dismiss_option')
      .notNull()
      .default('close'),
    pushNotification: boolean('push_notification').default(true),
    disappearDuration: numeric('disappear_duration'),
    orderShown: homecardsSpecialSaleOrderShownEnum('order_shown').default('MOST_RECENT'),
    chipText: varchar('chip_text'),
    chipColor: varchar('chip_color'),
    appearDate: timestamp('appear_date', { withTimezone: true }).notNull(),
    disappearDate: timestamp('disappear_date', { withTimezone: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index('homecards_special_sale_category_idx').on(table.categoryId),
    index('homecards_special_sale_updated_at_idx').on(table.updatedAt),
    index('homecards_special_sale_created_at_idx').on(table.createdAt),
  ],
);

export const payloadHomecardsSpecialSaleRelations = relations(
  payloadHomecardsSpecialSale,
  ({ one, many }) => ({
    category: one(payloadHomecardCategory, {
      fields: [payloadHomecardsSpecialSale.categoryId],
      references: [payloadHomecardCategory.id],
    }),
    payloadLockedDocumentsRels: many(payloadLockedDocumentsRels),
  }),
);

export const insertPayloadHomecardsSpecialSaleSchema = createInsertSchema(
  payloadHomecardsSpecialSale,
);
export const selectPayloadHomecardsSpecialSaleSchema = createSelectSchema(
  payloadHomecardsSpecialSale,
);

export type PayloadHomecardsSpecialSale = typeof payloadHomecardsSpecialSale.$inferSelect;
export type NewPayloadHomecardsSpecialSale = typeof payloadHomecardsSpecialSale.$inferInsert;

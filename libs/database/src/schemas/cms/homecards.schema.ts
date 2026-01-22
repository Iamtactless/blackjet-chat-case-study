import { relations, sql } from 'drizzle-orm';
import { boolean, index, numeric, pgEnum, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadHomecardCategory } from './homecard-category.schema';
import { payloadLockedDocumentsRels } from './payload-locked-documents-rels.schema';

export const orderShownEnum = pgEnum('homecards_order_shown', ['TOP', 'SECOND_TOP', 'MOST_RECENT']);

export const homecardsDismissOptionEnum = pgEnum('homecards_dismiss_option', [
  'close',
  'snooze',
  'none',
]);

export const payloadHomecards = payloadCmsSchema.table(
  'homecards',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    label: varchar('label'),
    title: varchar('title').notNull(),
    description: varchar('description'),
    categoryId: uuid('category_id'),
    pushNotification: boolean('push_notification').default(true),
    disappearDuration: numeric('disappear_duration'),
    orderShown: orderShownEnum('order_shown').default('MOST_RECENT'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    dismissOption: homecardsDismissOptionEnum('dismiss_option').notNull().default('close'),
    chipText: varchar('chip_text'),
    chipColor: varchar('chip_color'),
  },
  table => [
    index('homecards_category_idx').on(table.categoryId),
    index('homecards_created_at_idx').on(table.createdAt),
    index('homecards_updated_at_idx').on(table.updatedAt),
  ],
);

export const payloadHomecardsRelations = relations(payloadHomecards, ({ one, many }) => ({
  category: one(payloadHomecardCategory, {
    fields: [payloadHomecards.categoryId],
    references: [payloadHomecardCategory.id],
  }),
  payloadLockedDocumentsRels: many(payloadLockedDocumentsRels),
}));

export const insertPayloadHomecardsSchema = createInsertSchema(payloadHomecards);
export const selectPayloadHomecardsSchema = createSelectSchema(payloadHomecards);

export type PayloadHomecards = typeof payloadHomecards.$inferSelect;
export type NewPayloadHomecards = typeof payloadHomecards.$inferInsert;

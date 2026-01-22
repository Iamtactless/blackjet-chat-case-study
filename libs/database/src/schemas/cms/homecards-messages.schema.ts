import { relations, sql } from 'drizzle-orm';
import { boolean, index, numeric, pgEnum, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadHomecardCategory } from './homecard-category.schema';
import { payloadLockedDocumentsRels } from './payload-locked-documents-rels.schema';

export const homecardsMessagesDismissOptionEnum = pgEnum('homecards_messages_dismiss_option', [
  'close',
  'snooze',
  'none',
]);

export const homecardsMessagesOrderShownEnum = pgEnum('homecards_messages_order_shown', [
  'TOP',
  'SECOND_TOP',
  'MOST_RECENT',
]);

export const payloadHomecardsMessages = payloadCmsSchema.table(
  'homecards_messages',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    label: varchar('label'),
    title: varchar('title').notNull(),
    description: varchar('description'),
    categoryId: uuid('category_id'),
    dismissOption: homecardsMessagesDismissOptionEnum('dismiss_option').notNull().default('close'),
    pushNotification: boolean('push_notification').default(true),
    disappearDuration: numeric('disappear_duration'),
    orderShown: homecardsMessagesOrderShownEnum('order_shown').default('MOST_RECENT'),
    appearDate: timestamp('appear_date', { withTimezone: true }).notNull(),
    disappearDate: timestamp('disappear_date', { withTimezone: true }),
    collapsible: boolean('collapsible').default(false),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index('homecards_messages_category_idx').on(table.categoryId),
    index('homecards_messages_updated_at_idx').on(table.updatedAt),
    index('homecards_messages_created_at_idx').on(table.createdAt),
  ],
);

export const payloadHomecardsMessagesRelations = relations(
  payloadHomecardsMessages,
  ({ one, many }) => ({
    category: one(payloadHomecardCategory, {
      fields: [payloadHomecardsMessages.categoryId],
      references: [payloadHomecardCategory.id],
    }),
    payloadLockedDocumentsRels: many(payloadLockedDocumentsRels),
  }),
);

export const insertPayloadHomecardsMessagesSchema = createInsertSchema(payloadHomecardsMessages);
export const selectPayloadHomecardsMessagesSchema = createSelectSchema(payloadHomecardsMessages);

export type PayloadHomecardsMessages = typeof payloadHomecardsMessages.$inferSelect;
export type NewPayloadHomecardsMessages = typeof payloadHomecardsMessages.$inferInsert;

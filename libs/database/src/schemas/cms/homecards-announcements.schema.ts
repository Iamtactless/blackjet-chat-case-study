import { relations, sql } from 'drizzle-orm';
import { boolean, index, numeric, pgEnum, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadHomecardCategory } from './homecard-category.schema';
import { payloadLockedDocumentsRels } from './payload-locked-documents-rels.schema';

export const homecardsAnnouncementsDismissOptionEnum = pgEnum(
  'homecards_announcements_dismiss_option',
  ['close', 'snooze', 'none'],
);

export const homecardsAnnouncementsOrderShownEnum = pgEnum('homecards_announcements_order_shown', [
  'TOP',
  'SECOND_TOP',
  'MOST_RECENT',
]);

export const payloadHomecardsAnnouncements = payloadCmsSchema.table(
  'homecards_announcements',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    label: varchar('label'),
    title: varchar('title').notNull(),
    description: varchar('description'),
    categoryId: uuid('category_id'),
    dismissOption: homecardsAnnouncementsDismissOptionEnum('dismiss_option')
      .notNull()
      .default('close'),
    pushNotification: boolean('push_notification').default(true),
    disappearDuration: numeric('disappear_duration'),
    orderShown: homecardsAnnouncementsOrderShownEnum('order_shown').default('MOST_RECENT'),
    appearDate: timestamp('appear_date', { withTimezone: true }).notNull(),
    disappearDate: timestamp('disappear_date', { withTimezone: true }),
    collapsible: boolean('collapsible').default(false),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index('homecards_announcements_category_idx').on(table.categoryId),
    index('homecards_announcements_updated_at_idx').on(table.updatedAt),
    index('homecards_announcements_created_at_idx').on(table.createdAt),
  ],
);

export const payloadHomecardsAnnouncementsRelations = relations(
  payloadHomecardsAnnouncements,
  ({ one, many }) => ({
    category: one(payloadHomecardCategory, {
      fields: [payloadHomecardsAnnouncements.categoryId],
      references: [payloadHomecardCategory.id],
    }),
    payloadLockedDocumentsRels: many(payloadLockedDocumentsRels),
  }),
);

export const insertPayloadHomecardsAnnouncementsSchema = createInsertSchema(
  payloadHomecardsAnnouncements,
);
export const selectPayloadHomecardsAnnouncementsSchema = createSelectSchema(
  payloadHomecardsAnnouncements,
);

export type PayloadHomecardsAnnouncements = typeof payloadHomecardsAnnouncements.$inferSelect;
export type NewPayloadHomecardsAnnouncements = typeof payloadHomecardsAnnouncements.$inferInsert;

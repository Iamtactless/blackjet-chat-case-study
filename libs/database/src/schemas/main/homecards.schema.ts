import { relations } from 'drizzle-orm';
import { index, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { pushNotifications } from './push-notifications.schema';
import { userHomecardAssignments } from './user-homecard-assignments.schema';

export const homecards = pgTable(
  'homecards',
  {
    id: uuid('id').primaryKey(),
    label: varchar('label').notNull(),
    notificationId: uuid('notification_id').references(() => pushNotifications.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  table => [
    index('homecards_label_idx').on(table.label),
    index('homecards_notification_id_idx').on(table.notificationId),
  ],
);

export const homecardsRelations = relations(homecards, ({ one, many }) => ({
  assignments: many(userHomecardAssignments),
  notification: one(pushNotifications, {
    fields: [homecards.notificationId],
    references: [pushNotifications.id],
  }),
}));

export const insertHomecardSchema = createInsertSchema(homecards);
export const selectHomecardSchema = createSelectSchema(homecards);

export type Homecard = typeof homecards.$inferSelect;
export type NewHomecard = typeof homecards.$inferInsert;

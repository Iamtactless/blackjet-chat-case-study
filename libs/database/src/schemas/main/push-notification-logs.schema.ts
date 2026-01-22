import { relations } from 'drizzle-orm';
import { index, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { pushNotifications } from './push-notifications.schema';

export const pushNotificationLogs = pgTable(
  'push_notification_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    notificationId: uuid('notification_id')
      .notNull()
      .references(() => pushNotifications.id, { onDelete: 'cascade' }),
    deviceToken: text('device_token').notNull(),
    successAt: timestamp('success_at', { withTimezone: true }),
    messageId: text('message_id'),
    errorCode: varchar('error_code'),
    errorMessage: text('error_message'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index('idx_push_notification_logs_notification_id').on(table.notificationId),
    index('idx_push_notification_logs_device_token').on(table.deviceToken),
    index('idx_push_notification_logs_success_at').on(table.successAt),
    index('idx_push_notification_logs_created_at').on(table.createdAt),
    index('idx_push_notification_logs_updated_at').on(table.updatedAt),
  ],
);

export const pushNotificationLogRelations = relations(pushNotificationLogs, ({ one }) => ({
  notification: one(pushNotifications, {
    fields: [pushNotificationLogs.notificationId],
    references: [pushNotifications.id],
  }),
}));

export const insertPushNotificationLogSchema = createInsertSchema(pushNotificationLogs);
export const selectPushNotificationLogSchema = createSelectSchema(pushNotificationLogs);

export type PushNotificationLog = typeof pushNotificationLogs.$inferSelect;
export type NewPushNotificationLog = typeof pushNotificationLogs.$inferInsert;

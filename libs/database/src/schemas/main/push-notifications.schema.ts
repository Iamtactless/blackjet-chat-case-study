import { relations, sql } from 'drizzle-orm';
import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { homecards } from './homecards.schema';
import { pushNotificationLogs } from './push-notification-logs.schema';

export const pushNotificationStatus = pgEnum('push_notification_status', [
  'pending',
  'processing',
  'completed',
  'failed',
  'partial',
]);

export const pushNotifications = pgTable(
  'push_notifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    customId: varchar('custom_id'),
    title: varchar('title').notNull(),
    body: text('body').notNull(),
    image: text('image'),
    data: jsonb('data'),
    totalTokens: integer('total_tokens').notNull().default(0),
    successCount: integer('success_count').notNull().default(0),
    failureCount: integer('failure_count').notNull().default(0),
    status: pushNotificationStatus('status').default('pending'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
  },
  table => [
    index('idx_push_notifications_status').on(table.status),
    index('idx_push_notifications_created_at').on(table.createdAt),
    index('idx_push_notifications_updated_at').on(table.updatedAt),
    uniqueIndex('uq_push_notifications_custom_id')
      .on(table.customId)
      .where(sql`${table.customId} IS NOT NULL`),
  ],
);

// Relations
export const pushNotificationRelations = relations(pushNotifications, ({ many }) => ({
  logs: many(pushNotificationLogs),
  homecards: many(homecards),
}));

// Zod schemas for validation
export const insertPushNotificationSchema = createInsertSchema(pushNotifications);
export const selectPushNotificationSchema = createSelectSchema(pushNotifications);

// TypeScript types
export type PushNotification = typeof pushNotifications.$inferSelect;
export type NewPushNotification = typeof pushNotifications.$inferInsert;

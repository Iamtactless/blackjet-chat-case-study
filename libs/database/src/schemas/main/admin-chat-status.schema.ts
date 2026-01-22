import { relations } from 'drizzle-orm';
import { index, pgEnum, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { admins } from './admins.schema';

export const chatStatusEnum = pgEnum('chat_status', ['ONLINE', 'OFFLINE', 'IDLE']);

export const adminChatStatus = pgTable(
  'admin_chat_status',
  {
    id: uuid('id').primaryKey(),
    adminId: uuid('admin_id')
      .notNull()
      .unique()
      .references(() => admins.id),
    status: chatStatusEnum('status').notNull().default('OFFLINE'),
    socketId: varchar('socket_id'),
    lastActivityAt: timestamp('last_activity_at', { withTimezone: true }),
    firebaseDeviceToken: varchar('firebase_device_token'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [
    index('admin_chat_status_admin_id_idx').on(table.adminId),
    index('admin_chat_status_status_idx').on(table.status),
    index('admin_chat_status_last_activity_at_idx').on(table.lastActivityAt),
  ],
);

export const adminChatStatusRelations = relations(adminChatStatus, ({ one }) => ({
  admin: one(admins, {
    fields: [adminChatStatus.adminId],
    references: [admins.id],
  }),
}));

export const insertAdminChatStatusSchema = createInsertSchema(adminChatStatus);
export const selectAdminChatStatusSchema = createSelectSchema(adminChatStatus);

export type AdminChatStatus = typeof adminChatStatus.$inferSelect;
export type NewAdminChatStatus = typeof adminChatStatus.$inferInsert;

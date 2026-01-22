import { relations, sql } from 'drizzle-orm';
import { index, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { admins } from './admins.schema';
import { messages } from './messages.schema';
import { users } from './user.schema';

export const messageReadReceipts = pgTable(
  'message_read_receipts',
  {
    id: uuid('id').primaryKey(),
    messageId: uuid('message_id')
      .notNull()
      .references(() => messages.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').references(() => users.id),
    adminId: uuid('admin_id').references(() => admins.id),
    publicUserIdentifier: varchar('public_user_identifier', { length: 255 }),
    readAt: timestamp('read_at', { withTimezone: true }).notNull(),
  },
  table => [
    index('idx_message_read_receipts_message_id').on(table.messageId),
    index('idx_message_read_receipts_user_id').on(table.userId),
    index('idx_message_read_receipts_admin_id').on(table.adminId),
    uniqueIndex('uk_message_read_receipts_message_user')
      .on(table.messageId, table.userId)
      .where(sql`${table.userId} IS NOT NULL`),
    uniqueIndex('uk_message_read_receipts_message_admin')
      .on(table.messageId, table.adminId)
      .where(sql`${table.adminId} IS NOT NULL`),
    uniqueIndex('uk_message_read_receipts_message_public')
      .on(table.messageId, table.publicUserIdentifier)
      .where(sql`${table.publicUserIdentifier} IS NOT NULL`),
  ],
);

export const messageReadReceiptsRelations = relations(messageReadReceipts, ({ one }) => ({
  message: one(messages, {
    fields: [messageReadReceipts.messageId],
    references: [messages.id],
  }),
  user: one(users, {
    fields: [messageReadReceipts.userId],
    references: [users.id],
  }),
  admin: one(admins, {
    fields: [messageReadReceipts.adminId],
    references: [admins.id],
  }),
}));

export const insertMessageReadReceiptSchema = createInsertSchema(messageReadReceipts);
export const selectMessageReadReceiptSchema = createSelectSchema(messageReadReceipts);

export type MessageReadReceipt = typeof messageReadReceipts.$inferSelect;
export type NewMessageReadReceipt = typeof messageReadReceipts.$inferInsert;

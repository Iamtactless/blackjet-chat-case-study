import { relations } from 'drizzle-orm';
import {
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { admins } from './admins.schema';
import { messageAttachments } from './message-attachments.schema';
import { messageReadReceipts } from './message-read-receipts.schema';
import { sessions } from './sessions.schema';
import { users } from './user.schema';

export const messageTypeEnum = pgEnum('message_type', ['TEXT', 'ATTACHMENT', 'SYSTEM']);
export const messageStatusEnum = pgEnum('message_status', ['SENT', 'EDITED', 'DELETED']);

export const messages = pgTable(
  'messages',
  {
    id: uuid('id').primaryKey(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => sessions.id),
    senderUserId: uuid('sender_user_id').references(() => users.id),
    senderAdminId: uuid('sender_admin_id').references(() => admins.id),
    publicUserIdentifier: varchar('public_user_identifier', { length: 255 }),
    messageType: messageTypeEnum('message_type').notNull(),
    content: text('content'),
    status: messageStatusEnum('status').notNull().default('SENT'),
    originalContent: text('original_content'),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    canEditUntil: timestamp('can_edit_until', { withTimezone: true }),
    sequenceNumber: integer('sequence_number').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    editedAt: timestamp('edited_at', { withTimezone: true }),
  },
  table => [
    index('idx_messages_session_id').on(table.sessionId),
    index('idx_messages_created_at').on(table.createdAt),
    index('idx_messages_session_created_at').on(table.sessionId, table.createdAt),
  ],
);

export const messagesRelations = relations(messages, ({ one, many }) => ({
  session: one(sessions, {
    fields: [messages.sessionId],
    references: [sessions.id],
  }),
  senderUser: one(users, {
    fields: [messages.senderUserId],
    references: [users.id],
  }),
  senderAdmin: one(admins, {
    fields: [messages.senderAdminId],
    references: [admins.id],
  }),
  attachments: many(messageAttachments),
  readReceipts: many(messageReadReceipts),
}));

export const insertMessageSchema = createInsertSchema(messages);
export const selectMessageSchema = createSelectSchema(messages);

export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;

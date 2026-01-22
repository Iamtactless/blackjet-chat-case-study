import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { admins } from './admins.schema';
import { chatSessionHeartbeats } from './chat-session-heartbeats.schema';
import { messages } from './messages.schema';
import { sessionAssignedAdmins } from './session-assigned-admins.schema';
import { sessionParticipants } from './session-participants.schema';
import { supervisorChatAccessLogs } from './supervisor-chat-access-logs.schema';
import { users } from './user.schema';

export const sessionTypeEnum = pgEnum('session_type', ['CUSTOMER']);
export const sessionStatusEnum = pgEnum('session_status', ['ACTIVE', 'RESOLVED']);

export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey(),
    sessionType: sessionTypeEnum('session_type').notNull(),
    createdByUserId: uuid('created_by_user_id').references(() => users.id),
    createdByAdminId: uuid('created_by_admin_id').references(() => admins.id),
    status: sessionStatusEnum('status').notNull().default('ACTIVE'),
    isPublicUser: boolean('is_public_user').default(false),
    publicUserName: varchar('public_user_name', { length: 255 }),
    publicUserIdentifier: varchar('public_user_identifier', { length: 255 }),
    lastActivityAt: timestamp('last_activity_at', { withTimezone: true }).notNull().defaultNow(),
    endChatPromptedAt: timestamp('end_chat_prompted_at', { withTimezone: true }),
    endChatRespondedAt: timestamp('end_chat_responded_at', { withTimezone: true }),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    totalMessages: integer('total_messages').notNull().default(0),
    lastMessageId: uuid('last_message_id'),
    lastMessageAt: timestamp('last_message_at', { withTimezone: true }),
    lastMessagePreview: varchar('last_message_preview', { length: 100 }),
    lastMessageSenderType: varchar('last_message_sender_type', { length: 10 }),
    lastMessageSenderName: varchar('last_message_sender_name', { length: 255 }),
    countersVerifiedAt: timestamp('counters_verified_at', { withTimezone: true }),
    customerUnreadCount: integer('customer_unread_count').notNull().default(0),
    primaryAdminId: uuid('primary_admin_id').references(() => admins.id),
    primaryAdminAssignedAt: timestamp('primary_admin_assigned_at', { withTimezone: true }),
    firstAdminId: uuid('first_admin_id').references(() => admins.id),
    firstAdminAssignedAt: timestamp('first_admin_assigned_at', { withTimezone: true }),
    assignedAdminCount: integer('assigned_admin_count').notNull().default(0),
    assignedAdminIds: jsonb('assigned_admin_ids').$type<string[]>().default([]).notNull(),
  },
  table => [
    index('idx_sessions_created_by_user_id').on(table.createdByUserId),
    index('idx_sessions_status').on(table.status),
    index('idx_sessions_is_public_user').on(table.isPublicUser),
    index('idx_sessions_deleted_at').on(table.deletedAt),
    index('idx_sessions_last_activity_at').on(table.lastActivityAt),
    index('idx_sessions_assigned_admin_count').on(table.assignedAdminCount),
    index('idx_sessions_primary_admin').on(table.primaryAdminId),
    index('idx_sessions_unassigned_active').on(
      table.status,
      table.assignedAdminCount,
      table.deletedAt,
    ),
    index('idx_sessions_customer_unread').on(
      table.status,
      table.customerUnreadCount,
      table.assignedAdminCount,
    ),
    index('idx_sessions_last_message_at').on(table.lastMessageAt),
    index('idx_sessions_assigned_admin_ids').using(
      'gin',
      sql`${table.assignedAdminIds} jsonb_path_ops`,
    ),
  ],
);

export const sessionsRelations = relations(sessions, ({ one, many }) => ({
  createdByUser: one(users, {
    fields: [sessions.createdByUserId],
    references: [users.id],
  }),
  createdByAdmin: one(admins, {
    fields: [sessions.createdByAdminId],
    references: [admins.id],
  }),
  assignedAdmins: many(sessionAssignedAdmins),
  participants: many(sessionParticipants),
  messages: many(messages),
  heartbeats: many(chatSessionHeartbeats),
  supervisorAccessLogs: many(supervisorChatAccessLogs),
}));

export const insertSessionSchema = createInsertSchema(sessions);
export const selectSessionSchema = createSelectSchema(sessions);

export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;

import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { admins } from './admins.schema';
import { chatSessionHeartbeats } from './chat-session-heartbeats.schema';
import { sessions } from './sessions.schema';
import { users } from './user.schema';
import { messages } from './messages.schema';

export const participantRoleEnum = pgEnum('participant_role', ['CUSTOMER', 'ADMIN', 'SUPERVISOR']);
export const participantStatusEnum = pgEnum('participant_status', ['ONLINE', 'OFFLINE', 'IDLE']);
export const participantLeftReasonEnum = pgEnum('participant_left_reason', [
  'DISCONNECTED',
  'STATUS_OFFLINE',
  'MANUALLY_LEFT',
  'SESSION_RESOLVED',
]);

export const sessionParticipants = pgTable(
  'session_participants',
  {
    id: uuid('id').primaryKey(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => sessions.id),
    userId: uuid('user_id').references(() => users.id),
    adminId: uuid('admin_id').references(() => admins.id),
    publicUserIdentifier: varchar('public_user_identifier', { length: 255 }),
    role: participantRoleEnum('role').notNull(),
    status: participantStatusEnum('status').notNull().default('OFFLINE'),
    socketId: varchar('socket_id'),
    isCurrentlyAssigned: boolean('is_currently_assigned').notNull().default(false),
    joinedAt: timestamp('joined_at', { withTimezone: true }).notNull(),
    leftAt: timestamp('left_at', { withTimezone: true }),
    leftReason: participantLeftReasonEnum('left_reason'),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }),
    unreadCount: integer('unread_count').notNull().default(0),
    lastReadAt: timestamp('last_read_at', { withTimezone: true }),
    lastReadMessageId: uuid('last_read_message_id').references(() => messages.id),
    messagesHandled: integer('messages_handled').notNull().default(0),
    firstResponseAt: timestamp('first_response_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [
    index('idx_session_participants_session_id').on(table.sessionId),
    index('idx_session_participants_user_id').on(table.userId),
    index('idx_session_participants_admin_id').on(table.adminId),
    index('idx_session_participants_status').on(table.status),
    // Unique constraint: one registered user per session
    uniqueIndex('uk_session_participants_session_user')
      .on(table.sessionId, table.userId)
      .where(sql`${table.userId} IS NOT NULL`),
    // Unique constraint: one public user per session
    uniqueIndex('uk_session_participants_session_public')
      .on(table.sessionId, table.publicUserIdentifier)
      .where(sql`${table.publicUserIdentifier} IS NOT NULL`),
    // No unique constraint for adminId - allows multiple admins per session
  ],
);

export const sessionParticipantsRelations = relations(sessionParticipants, ({ one, many }) => ({
  session: one(sessions, {
    fields: [sessionParticipants.sessionId],
    references: [sessions.id],
  }),
  user: one(users, {
    fields: [sessionParticipants.userId],
    references: [users.id],
  }),
  admin: one(admins, {
    fields: [sessionParticipants.adminId],
    references: [admins.id],
  }),
  heartbeats: many(chatSessionHeartbeats),
}));

export const insertSessionParticipantSchema = createInsertSchema(sessionParticipants);
export const selectSessionParticipantSchema = createSelectSchema(sessionParticipants);

export type SessionParticipant = typeof sessionParticipants.$inferSelect;
export type NewSessionParticipant = typeof sessionParticipants.$inferInsert;

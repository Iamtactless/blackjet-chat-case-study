import { relations, sql } from 'drizzle-orm';
import { boolean, index, integer, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { adminChatStatus } from './admin-chat-status.schema';
import { adminLoginLogs } from './admin-login-logs.schema';
import { adminOtps } from './admin-otps.schema';
import { adminRoles } from './admin-roles.schema';
import { adminSessions } from './admin-sessions.schema';
import { homecards } from './homecards.schema';
import { messageReadReceipts } from './message-read-receipts.schema';
import { messages } from './messages.schema';
import { sessionParticipants } from './session-participants.schema';
import { sessions } from './sessions.schema';
import { supervisorChatAccessLogs } from './supervisor-chat-access-logs.schema';

export const admins = pgTable(
  'admins',
  {
    id: uuid('id').primaryKey(),
    firstName: varchar('first_name', { length: 64 }).notNull(),
    lastName: varchar('last_name', { length: 64 }),
    email: varchar('email', { length: 128 }).notNull().unique(),
    phone: varchar('phone', { length: 32 }).unique(),
    countryCode: varchar('country_code', { length: 8 }),
    password: varchar('password', { length: 255 }).notNull(),

    wildduckEmail: varchar('wildduck_email', { length: 128 }),
    wildduckUserId: varchar('wildduck_user_id', { length: 64 }),
    wildduckEmailEnabled: boolean('wildduck_email_enabled').default(false),

    failedAttempts: integer('failed_attempts').default(0),
    lockoutUntil: timestamp('lockout_until', { withTimezone: true }),
    requestCount: integer('request_count').default(0),

    inactiveAt: timestamp('inactive_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  table => [
    index('admins_email_index').on(table.email),
    index('admins_inactive_at_index').on(table.inactiveAt),
  ],
);

export const adminsRelations = relations(admins, ({ many, one }) => ({
  sessions: many(adminSessions),
  otps: many(adminOtps),
  logs: many(adminLoginLogs),
  roles: many(adminRoles),
  chatOwnedSessions: many(sessions),
  chatAssignedSessions: many(sessions),
  chatResolvedSessions: many(sessions),
  chatSessionParticipants: many(sessionParticipants),
  chatMessages: many(messages),
  chatMessageReadReceipts: many(messageReadReceipts),
  chatStatus: one(adminChatStatus, {
    fields: [admins.id],
    references: [adminChatStatus.adminId],
  }),
  supervisorAccessLogs: many(supervisorChatAccessLogs),
  homecards: many(homecards),
}));

export const insertAdminSchema = createInsertSchema(admins);
export const selectAdminSchema = createSelectSchema(admins);

export type Admin = typeof admins.$inferSelect;
export type NewAdmin = typeof admins.$inferInsert;

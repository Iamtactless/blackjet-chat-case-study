import { relations, sql } from 'drizzle-orm';
import { boolean, index, json, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { adminSessions } from './admin-sessions.schema';
import { admins } from './admins.schema';

export const adminLoginLogs = pgTable(
  'admin_login_logs',
  {
    id: uuid('id').primaryKey(),
    adminId: uuid('admin_id')
      .notNull()
      .references(() => admins.id, { onDelete: 'cascade' }),
    sessionId: uuid('session_id').references(() => adminSessions.id, { onDelete: 'cascade' }),
    attemptTime: timestamp('attempt_time', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    ipAddress: varchar('ip_address', { length: 64 }).notNull(),
    userAgent: varchar('user_agent', { length: 255 }).notNull(),
    wasSuccessful: boolean('was_successful').notNull(),
    failureReason: varchar('failure_reason', { length: 255 }),
    clientMetadata: json('client_metadata'),
  },
  table => [
    index('admin_login_logs_admin_id_index').on(table.adminId),
    index('admin_login_logs_session_id_index').on(table.sessionId),
    index('admin_login_logs_ip_address_index').on(table.ipAddress),
    index('admin_login_logs_attempt_time_index').on(table.attemptTime),
    index('admin_login_logs_was_successful_index').on(table.wasSuccessful),
  ],
);

export const adminLoginLogsRelations = relations(adminLoginLogs, ({ one }) => ({
  admin: one(admins, {
    fields: [adminLoginLogs.adminId],
    references: [admins.id],
  }),
  session: one(adminSessions, {
    fields: [adminLoginLogs.sessionId],
    references: [adminSessions.id],
  }),
}));

export const insertAdminLoginLogSchema = createInsertSchema(adminLoginLogs);
export const selectAdminLoginLogSchema = createSelectSchema(adminLoginLogs);

export type AdminLoginLog = typeof adminLoginLogs.$inferSelect;
export type NewAdminLoginLog = typeof adminLoginLogs.$inferInsert;

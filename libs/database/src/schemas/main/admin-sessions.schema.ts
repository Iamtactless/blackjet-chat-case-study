import { relations, sql } from 'drizzle-orm';
import { boolean, index, json, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { adminLoginLogs } from './admin-login-logs.schema';
import { admins } from './admins.schema';

export const adminSessions = pgTable(
  'admin_sessions',
  {
    id: uuid('id').primaryKey(),
    adminId: uuid('admin_id')
      .notNull()
      .references(() => admins.id, { onDelete: 'cascade' }),
    refreshToken: varchar('refresh_token', { length: 255 }).notNull(),
    ipAddress: varchar('ip_address', { length: 64 }).notNull(),
    userAgent: varchar('user_agent', { length: 255 }).notNull(),
    isActive: boolean('is_active').notNull().default(true),
    deviceInfo: json('device_info'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  table => [
    index('admin_sessions_admin_id_index').on(table.adminId),
    index('admin_sessions_ip_address_index').on(table.ipAddress),
    index('admin_sessions_expires_at_index').on(table.expiresAt),
  ],
);

export const adminSessionsRelations = relations(adminSessions, ({ one, many }) => ({
  admin: one(admins, {
    fields: [adminSessions.adminId],
    references: [admins.id],
  }),
  logs: many(adminLoginLogs),
}));

export const insertAdminSessionSchema = createInsertSchema(adminSessions);
export const selectAdminSessionSchema = createSelectSchema(adminSessions);

export type AdminSession = typeof adminSessions.$inferSelect;
export type NewAdminSession = typeof adminSessions.$inferInsert;

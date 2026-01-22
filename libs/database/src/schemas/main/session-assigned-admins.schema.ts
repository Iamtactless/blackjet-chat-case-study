import { relations } from 'drizzle-orm';
import { index, pgTable, primaryKey, timestamp, uuid, boolean, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { admins } from './admins.schema';
import { sessions } from './sessions.schema';

/**
 * Table to track multiple admins assigned to a single session
 * Replaces the single assignedAdminId field in sessions table
 * Allows multiple admins to have equal permissions on a session
 */
export const sessionAssignedAdmins = pgTable(
  'session_assigned_admins',
  {
    sessionId: uuid('session_id')
      .notNull()
      .references(() => sessions.id, { onDelete: 'cascade' }),
    adminId: uuid('admin_id')
      .notNull()
      .references(() => admins.id, { onDelete: 'cascade' }),
    assignedAt: timestamp('assigned_at', { withTimezone: true }).defaultNow().notNull(),
    assignedBy: uuid('assigned_by').references(() => admins.id),
    isActive: boolean('is_active').default(true).notNull(),
    unassignedAt: timestamp('unassigned_at', { withTimezone: true }),
    unassignedBy: uuid('unassigned_by').references(() => admins.id),
    unassignedReason: varchar('unassigned_reason'),
  },
  table => [
    // Composite primary key ensures unique session-admin pairs
    primaryKey({ columns: [table.sessionId, table.adminId] }),
    index('idx_session_assigned_admins_session_id').on(table.sessionId),
    index('idx_session_assigned_admins_admin_id').on(table.adminId),
    index('idx_session_assigned_admins_is_active').on(table.isActive),
    index('idx_session_assigned_admins_assigned_at').on(table.assignedAt),
  ],
);

export const sessionAssignedAdminsRelations = relations(sessionAssignedAdmins, ({ one }) => ({
  session: one(sessions, {
    fields: [sessionAssignedAdmins.sessionId],
    references: [sessions.id],
  }),
  admin: one(admins, {
    fields: [sessionAssignedAdmins.adminId],
    references: [admins.id],
  }),
  assignedByAdmin: one(admins, {
    fields: [sessionAssignedAdmins.assignedBy],
    references: [admins.id],
  }),
  unassignedByAdmin: one(admins, {
    fields: [sessionAssignedAdmins.unassignedBy],
    references: [admins.id],
  }),
}));

export const insertSessionAssignedAdminSchema = createInsertSchema(sessionAssignedAdmins);
export const selectSessionAssignedAdminSchema = createSelectSchema(sessionAssignedAdmins);

export type SessionAssignedAdmin = typeof sessionAssignedAdmins.$inferSelect;
export type NewSessionAssignedAdmin = typeof sessionAssignedAdmins.$inferInsert;

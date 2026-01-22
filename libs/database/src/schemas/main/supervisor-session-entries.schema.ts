import { relations } from 'drizzle-orm';
import { boolean, index, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { admins } from './admins.schema';
import { sessions } from './sessions.schema';

export const supervisorSessionEntries = pgTable(
  'supervisor_session_entries',
  {
    id: uuid('id').primaryKey(),
    adminId: uuid('admin_id')
      .notNull()
      .references(() => admins.id),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => sessions.id),
    enteredAt: timestamp('entered_at', { withTimezone: true }).notNull().defaultNow(),
    exitedAt: timestamp('exited_at', { withTimezone: true }),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [
    index('idx_supervisor_entries_admin_id').on(table.adminId),
    index('idx_supervisor_entries_session_id').on(table.sessionId),
    index('idx_supervisor_entries_is_active').on(table.isActive),
    index('idx_supervisor_entries_admin_session').on(table.adminId, table.sessionId),
  ],
);

export const supervisorSessionEntriesRelations = relations(supervisorSessionEntries, ({ one }) => ({
  admin: one(admins, {
    fields: [supervisorSessionEntries.adminId],
    references: [admins.id],
  }),
  session: one(sessions, {
    fields: [supervisorSessionEntries.sessionId],
    references: [sessions.id],
  }),
}));

export const insertSupervisorSessionEntrySchema = createInsertSchema(supervisorSessionEntries);
export const selectSupervisorSessionEntrySchema = createSelectSchema(supervisorSessionEntries);

export type SupervisorSessionEntry = typeof supervisorSessionEntries.$inferSelect;
export type NewSupervisorSessionEntry = typeof supervisorSessionEntries.$inferInsert;

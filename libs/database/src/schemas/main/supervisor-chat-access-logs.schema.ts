import { relations } from 'drizzle-orm';
import { index, pgEnum, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { admins } from './admins.schema';
import { sessions } from './sessions.schema';

export const supervisorActionEnum = pgEnum('supervisor_action', ['ENTERED', 'LEFT']);

export const supervisorChatAccessLogs = pgTable(
  'supervisor_chat_access_logs',
  {
    id: uuid('id').primaryKey(),
    supervisorId: uuid('supervisor_id')
      .notNull()
      .references(() => admins.id),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => sessions.id),
    action: supervisorActionEnum('action').notNull(),
    performedAt: timestamp('performed_at', { withTimezone: true }).notNull(),
  },
  table => [
    index('idx_supervisor_chat_access_logs_supervisor_id').on(table.supervisorId),
    index('idx_supervisor_chat_access_logs_session_id').on(table.sessionId),
    index('idx_supervisor_chat_access_logs_performed_at').on(table.performedAt),
  ],
);

export const supervisorChatAccessLogsRelations = relations(supervisorChatAccessLogs, ({ one }) => ({
  supervisor: one(admins, {
    fields: [supervisorChatAccessLogs.supervisorId],
    references: [admins.id],
  }),
  session: one(sessions, {
    fields: [supervisorChatAccessLogs.sessionId],
    references: [sessions.id],
  }),
}));

export const insertSupervisorChatAccessLogSchema = createInsertSchema(supervisorChatAccessLogs);
export const selectSupervisorChatAccessLogSchema = createSelectSchema(supervisorChatAccessLogs);

export type SupervisorChatAccessLog = typeof supervisorChatAccessLogs.$inferSelect;
export type NewSupervisorChatAccessLog = typeof supervisorChatAccessLogs.$inferInsert;

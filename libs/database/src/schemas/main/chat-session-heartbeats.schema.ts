import { relations } from 'drizzle-orm';
import { index, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { sessionParticipants } from './session-participants.schema';
import { sessions } from './sessions.schema';

export const chatSessionHeartbeats = pgTable(
  'chat_session_heartbeats',
  {
    id: uuid('id').primaryKey(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => sessions.id),
    participantId: uuid('participant_id')
      .notNull()
      .references(() => sessionParticipants.id),
    lastHeartbeatAt: timestamp('last_heartbeat_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  table => [
    index('idx_chat_session_heartbeats_session_id').on(table.sessionId),
    index('idx_chat_session_heartbeats_participant_id').on(table.participantId),
    index('idx_chat_session_heartbeats_last_heartbeat_at').on(table.lastHeartbeatAt),
  ],
);

export const chatSessionHeartbeatsRelations = relations(chatSessionHeartbeats, ({ one }) => ({
  session: one(sessions, {
    fields: [chatSessionHeartbeats.sessionId],
    references: [sessions.id],
  }),
  participant: one(sessionParticipants, {
    fields: [chatSessionHeartbeats.participantId],
    references: [sessionParticipants.id],
  }),
}));

export const insertChatSessionHeartbeatSchema = createInsertSchema(chatSessionHeartbeats);
export const selectChatSessionHeartbeatSchema = createSelectSchema(chatSessionHeartbeats);

export type ChatSessionHeartbeat = typeof chatSessionHeartbeats.$inferSelect;
export type NewChatSessionHeartbeat = typeof chatSessionHeartbeats.$inferInsert;

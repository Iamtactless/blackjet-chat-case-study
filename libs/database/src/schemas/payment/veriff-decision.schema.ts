import { relations } from 'drizzle-orm';
import { jsonb, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { veriffSessions } from './veriff-session.schema';

export const veriffDecisions = pgTable('veriff_decision', {
  sessionId: uuid('session_id')
    .notNull()
    .references(() => veriffSessions.sessionId),
  pepSanctionData: jsonb('pep_sanction_data'),
  decisionData: jsonb('decision_data'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  actionCode: varchar('action_code', { length: 255 }),
  actionTitle: varchar('action_title', { length: 255 }),
  actionMessage: varchar('action_message', { length: 255 }),
  actionButtonText: varchar('action_button_text', { length: 255 }),
  actionIconSlug: varchar('action_icon_slug', { length: 255 }),
});

// Because the previous schema named as `veriffDecision`,
// so we need to export the previous name to keep the backward compatibility
export const veriffDecision = veriffDecisions;

export const veriffDecisionsRelations = relations(veriffDecisions, ({ one }) => ({
  session: one(veriffSessions, {
    fields: [veriffDecisions.sessionId],
    references: [veriffSessions.sessionId],
  }),
}));

export const insertVeriffDecisionSchema = createInsertSchema(veriffDecisions);
export const selectVeriffDecisionSchema = createSelectSchema(veriffDecisions);

export type VeriffDecision = typeof veriffDecisions.$inferSelect;
export type NewVeriffDecision = typeof veriffDecisions.$inferInsert;

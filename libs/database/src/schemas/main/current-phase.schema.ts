import { sql } from 'drizzle-orm';
import { check, pgEnum, pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

export const phaseEnum = pgEnum('phase', ['PREORDER', 'NORMAL']);

// The current phase table should only have one row
export const currentPhase = pgTable(
  'current_phase',
  {
    id: text('id').primaryKey().default('singleton'),
    status: phaseEnum('status').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  table => [check('singleton_check', sql`${table.id} = 'singleton'`)],
);

export const insertCurrentPhaseSchema = createInsertSchema(currentPhase);
export const selectCurrentPhaseSchema = createSelectSchema(currentPhase);

export type CurrentPhase = typeof currentPhase.$inferSelect;
export type NewCurrentPhase = typeof currentPhase.$inferInsert;

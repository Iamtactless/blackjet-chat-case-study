import { relations, sql } from 'drizzle-orm';
import { integer, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { flights } from './flights.schema';

export const pilots = pgTable('pilots', {
  id: uuid('id').primaryKey(),
  firstName: varchar('first_name', { length: 64 }),
  middleName: varchar('middle_name', { length: 64 }),
  lastName: varchar('last_name', { length: 64 }),
  fullLegalName: varchar('full_legal_name', { length: 128 }),
  preferredName: varchar('preferred_name', { length: 64 }),
  rank: varchar('rank', { length: 50 }), //'Chief Pilot, Check Captain, Line Training Captain, Senior Captain, Captain, Senior First Officer, First officer, Trainee Pilot'
  seniority: integer('seniority'),
  reserveStatus: varchar('reserve_status', { length: 150 }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .default(sql`now()`),
  modifiedAt: timestamp('modified_at', { withTimezone: true })
    .notNull()
    .default(sql`now()`),
});

export const pilotsRelations = relations(pilots, ({ many }) => ({
  flights: many(flights),
}));

export const insertPilotSchema = createInsertSchema(pilots);
export const selectPilotSchema = createSelectSchema(pilots);

export type Pilot = typeof pilots.$inferSelect;
export type NewPilot = typeof pilots.$inferInsert;

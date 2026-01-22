import { relations, sql } from 'drizzle-orm';
import { integer, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { flights } from './flights.schema';

export const actualFlightTimes = pgTable('actual_flight_times', {
  id: uuid('id').primaryKey(),
  flightId: uuid('flight_id')
    .notNull()
    .references(() => flights.id),
  timeOut: timestamp('time_out', { withTimezone: true }).notNull(), //'actual time departed'
  timeOff: timestamp('time_off', { withTimezone: true }).notNull(), //'actual time taken-off'
  timeOn: timestamp('time_on', { withTimezone: true }).notNull(), //'actual time landed'
  timeIn: timestamp('time_in', { withTimezone: true }).notNull(), //'actual time arrived'
  blockTime: integer('block_time').notNull(), //'minutes, = time_in - time_out'
  flightTime: integer('flight_time').notNull(), //'minutes, = time_on - time_in'
  tachStart: integer('tach_start').notNull(), //'engine time before engine start'
  tachEnd: integer('tach_end').notNull(), //'engine time after engine shutdown'
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .default(sql`now()`),
  modifiedAt: timestamp('modified_at', { withTimezone: true })
    .notNull()
    .default(sql`now()`),
});

export const actualFlightTimesRelations = relations(actualFlightTimes, ({ one }) => ({
  flight: one(flights, {
    fields: [actualFlightTimes.flightId],
    references: [flights.id],
  }),
}));

export const insertActualFlightTimesSchema = createInsertSchema(actualFlightTimes);
export const selectActualFlightTimesSchema = createSelectSchema(actualFlightTimes);

export type ActualFlightTimes = typeof actualFlightTimes.$inferSelect;
export type NewActualFlightTimes = typeof actualFlightTimes.$inferInsert;

import { relations, sql } from 'drizzle-orm';
import { integer, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { flights } from './flights.schema';

export const flightDelaysUpdatedTimes = pgTable('flight_delays_updated_times', {
  id: uuid('id').primaryKey(),
  flightId: uuid('flight_id')
    .notNull()
    .references(() => flights.id),
  etd: timestamp('etd', { withTimezone: true }).notNull(), //'estimated time of departure'
  eta: timestamp('eta', { withTimezone: true }).notNull(), //'estimated time of arrival'
  ete: integer('ete').notNull(), //'in minutes; estimated time enroute'
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .default(sql`now()`),
});

export const flightDelaysUpdatedTimesRelations = relations(flightDelaysUpdatedTimes, ({ one }) => ({
  flight: one(flights, {
    fields: [flightDelaysUpdatedTimes.flightId],
    references: [flights.id],
  }),
}));

export const insertFlightDelaysUpdatedTimesSchema = createInsertSchema(flightDelaysUpdatedTimes);
export const selectFlightDelaysUpdatedTimesSchema = createSelectSchema(flightDelaysUpdatedTimes);

export type FlightDelaysUpdatedTimes = typeof flightDelaysUpdatedTimes.$inferSelect;
export type NewFlightDelaysUpdatedTimes = typeof flightDelaysUpdatedTimes.$inferInsert;

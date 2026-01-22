import { relations, sql } from 'drizzle-orm';
import { pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { flights } from './flights.schema';

export const processedResuableBooking = pgTable('processed_resuable_booking', {
  id: uuid('id').primaryKey(),
  flightId: uuid('flight_id')
    .notNull()
    .references(() => flights.id),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .default(sql`now()`),
});

export const processedResuableBookingRelations = relations(processedResuableBooking, ({ one }) => ({
  flight: one(flights, {
    fields: [processedResuableBooking.flightId],
    references: [flights.id],
  }),
}));

export const insertProcessedResuableBookingSchema = createInsertSchema(processedResuableBooking);
export const selectProcessedResuableBookingSchema = createSelectSchema(processedResuableBooking);

export type ProcessedResuableBooking = typeof processedResuableBooking.$inferSelect;
export type NewProcessedResuableBooking = typeof processedResuableBooking.$inferInsert;

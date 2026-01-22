import { relations } from 'drizzle-orm';
import { pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { personBookingUnits } from './person-booking-units.schema';
import { petBookingUnits } from './pet-booking-units.schema';
import { users } from './user.schema';

export const bookings = pgTable('bookings', {
  id: uuid('id').primaryKey().defaultRandom(),
  memberId: uuid('member_id')
    .references(() => users.id)
    .notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
});

export const bookingRelations = relations(bookings, ({ one, many }) => ({
  member: one(users, {
    fields: [bookings.memberId],
    references: [users.id],
  }),
  personBookingUnits: many(personBookingUnits),
  petBookingUnits: many(petBookingUnits),
}));

export const insertBookingSchema = createInsertSchema(bookings);
export const selectBookingSchema = createSelectSchema(bookings);

export type Booking = typeof bookings.$inferSelect;
export type NewBooking = typeof bookings.$inferInsert;

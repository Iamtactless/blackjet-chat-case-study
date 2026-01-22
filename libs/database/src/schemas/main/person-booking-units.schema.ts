import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { bookings } from './booking.schema';
import { flights } from './flights.schema';
import { users } from './user.schema';

export const personBookingUnitStatusEnum = pgEnum('person_booking_unit_status', [
  'BOOKING_IN_PROGRESS',
  'INVITED',
  'PENDING',
  'OBJECTED',
  'CONFIRMED',
]);

export const personBookingUnits = pgTable(
  'person_booking_units',
  {
    id: uuid('id').primaryKey(),
    bookingId: uuid('booking_id')
      .references(() => bookings.id)
      .notNull(),
    flightId: uuid('flight_id')
      .references(() => flights.id)
      .notNull(),
    passengerId: uuid('passenger_id')
      .references(() => users.id)
      .notNull(),
    seatNo: integer('seat_no'),
    hasWatchedSafetyVideo: boolean('has_watched_safety_video').default(false),
    userCancelledAt: timestamp('user_cancelled_at', { withTimezone: true }),
    penaltyResetAt: timestamp('penalty_reset_at', { withTimezone: true }),
    status: personBookingUnitStatusEnum('status').default('BOOKING_IN_PROGRESS'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    modifiedAt: timestamp('modified_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  table => [
    uniqueIndex('person_booking_units_flight_seat_unique')
      .on(table.flightId, table.seatNo)
      .where(sql`${table.userCancelledAt} IS NULL`),
    index('person_booking_units_booking_id_idx').on(table.bookingId),
    index('person_booking_units_flight_id_idx').on(table.flightId),
    sql`CONSTRAINT seat_number_range CHECK (seat_no >= 1 AND seat_no <= 8)`,
  ],
);

export const personBookingUnitsRelations = relations(personBookingUnits, ({ one }) => ({
  booking: one(bookings, {
    fields: [personBookingUnits.bookingId],
    references: [bookings.id],
  }),
  flight: one(flights, {
    fields: [personBookingUnits.flightId],
    references: [flights.id],
  }),
  passenger: one(users, {
    fields: [personBookingUnits.passengerId],
    references: [users.id],
  }),
}));

export const insertPersonBookingUnitSchema = createInsertSchema(personBookingUnits);
export const selectPersonBookingUnitSchema = createSelectSchema(personBookingUnits);

export type PersonBookingUnit = typeof personBookingUnits.$inferSelect;
export type NewPersonBookingUnit = typeof personBookingUnits.$inferInsert;

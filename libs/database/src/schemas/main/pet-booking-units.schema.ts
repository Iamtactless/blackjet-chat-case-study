import { relations, sql } from 'drizzle-orm';
import { index, integer, pgEnum, pgTable, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { bookings } from './booking.schema';
import { flights } from './flights.schema';
import { userPets } from './user-pet.schema';

export const petBookingUnitStatusEnum = pgEnum('pet_booking_unit_status', [
  'BOOKING_IN_PROGRESS',
  'INVITED',
  'PENDING',
  'OBJECTED',
  'CONFIRMED',
]);

export const petBookingUnits = pgTable(
  'pet_booking_units',
  {
    id: uuid('id').primaryKey(),
    bookingId: uuid('booking_id')
      .references(() => bookings.id)
      .notNull(),
    flightId: uuid('flight_id')
      .references(() => flights.id)
      .notNull(),
    petPassenger1Id: uuid('pet_passenger_1_id')
      .references(() => userPets.id)
      .notNull(),
    petPassenger2Id: uuid('pet_passenger_2_id').references(() => userPets.id),
    seatNo: integer('seat_no').notNull(),
    userCancelledAt: timestamp('user_cancelled_at', { withTimezone: true }),
    penaltyResetAt: timestamp('penalty_reset_at', { withTimezone: true }),
    status: petBookingUnitStatusEnum('status').default('BOOKING_IN_PROGRESS'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    modifiedAt: timestamp('modified_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  table => [
    uniqueIndex('pet_booking_units_flight_seat_unique')
      .on(table.flightId, table.seatNo)
      .where(sql`${table.userCancelledAt} IS NULL`),
    index('pet_booking_units_booking_id_idx').on(table.bookingId),
    index('pet_booking_units_flight_id_idx').on(table.flightId),
    sql`CONSTRAINT seat_number_range CHECK (seat_no >= 1 AND seat_no <= 8)`,
  ],
);

export const petBookingUnitsRelations = relations(petBookingUnits, ({ one }) => ({
  booking: one(bookings, {
    fields: [petBookingUnits.bookingId],
    references: [bookings.id],
  }),
  flight: one(flights, {
    fields: [petBookingUnits.flightId],
    references: [flights.id],
  }),
  petPassenger1: one(userPets, {
    fields: [petBookingUnits.petPassenger1Id],
    references: [userPets.id],
  }),
  petPassenger2: one(userPets, {
    fields: [petBookingUnits.petPassenger2Id],
    references: [userPets.id],
  }),
}));

export const insertPetBookingUnitSchema = createInsertSchema(petBookingUnits);
export const selectPetBookingUnitSchema = createSelectSchema(petBookingUnits);

export type PetBookingUnit = typeof petBookingUnits.$inferSelect;
export type NewPetBookingUnit = typeof petBookingUnits.$inferInsert;

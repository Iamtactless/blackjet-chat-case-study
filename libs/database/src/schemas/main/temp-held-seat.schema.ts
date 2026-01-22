import { relations, sql } from 'drizzle-orm';
import { index, integer, pgTable, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { flights } from './flights.schema';
import { personBookingUnits } from './person-booking-units.schema';
import { petBookingUnits } from './pet-booking-units.schema';

export const tempHeldSeats = pgTable(
  'temp_held_seats',
  {
    id: uuid('id').primaryKey(),
    flightId: uuid('flight_id')
      .references(() => flights.id, {
        onDelete: 'cascade',
      })
      .notNull(),
    personBookingUnitId: uuid('person_booking_unit_id').references(() => personBookingUnits.id, {
      onDelete: 'cascade',
    }),
    petBookingUnitId: uuid('pet_booking_unit_id').references(() => petBookingUnits.id, {
      onDelete: 'cascade',
    }),
    seatNoHeld: integer('seat_no_held').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    modifiedAt: timestamp('modified_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  table => [
    index('temp_held_seats_person_booking_unit_id_idx').on(table.personBookingUnitId),
    index('temp_held_seats_pet_booking_unit_id_idx').on(table.petBookingUnitId),
    uniqueIndex('temp_held_seats_flight_seat_unique').on(table.flightId, table.seatNoHeld),
    sql`CONSTRAINT seat_number_range CHECK (seat_no_held >= 1 AND seat_no_held <= 8)`,
  ],
);

export const tempHeldSeatsRelations = relations(tempHeldSeats, ({ one }) => ({
  personBookingUnit: one(personBookingUnits, {
    fields: [tempHeldSeats.personBookingUnitId],
    references: [personBookingUnits.id],
  }),
  petBookingUnit: one(petBookingUnits, {
    fields: [tempHeldSeats.petBookingUnitId],
    references: [petBookingUnits.id],
  }),
  flight: one(flights, {
    fields: [tempHeldSeats.flightId],
    references: [flights.id],
  }),
}));

export const insertTempHeldSeatSchema = createInsertSchema(tempHeldSeats);
export const selectTempHeldSeatSchema = createSelectSchema(tempHeldSeats);

export type TempHeldSeat = typeof tempHeldSeats.$inferSelect;
export type NewTempHeldSeat = typeof tempHeldSeats.$inferInsert;

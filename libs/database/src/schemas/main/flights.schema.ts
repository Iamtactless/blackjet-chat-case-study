import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { aircrafts } from './aircrafts.schema';
import { airports } from './airports.schema';
import { personBookingUnits } from './person-booking-units.schema';
import { petBookingUnits } from './pet-booking-units.schema';
import { pilots } from './pilots.schema';

export const flightStatusEnum = pgEnum('flight_status', [
  'SCHEDULED',
  'CANCELLED',
  'DELAYED',
  'DEPARTED',
  'ENROUTE',
  'ARRIVED',
]);

export const flights = pgTable(
  'flights',
  {
    id: uuid('id').primaryKey(),
    flightNumber: varchar('flight_number', { length: 100 }),
    pic: uuid('pic')
      .notNull()
      .references(() => pilots.id), //'CONSTRAINT: at least Captain'
    sic: uuid('sic')
      .notNull()
      .references(() => pilots.id), //'CONSTRAINT: at least First Officer'
    aircraftId: integer('aircraft_id')
      .notNull()
      .references(() => aircrafts.id),
    departureAirportId: varchar('departure_airport_id', { length: 6 })
      .notNull()
      .references(() => airports.identifier),
    arrivalAirportId: varchar('arrival_airport_id', { length: 6 })
      .notNull()
      .references(() => airports.identifier),
    etd: timestamp('etd', { withTimezone: true }).notNull(),
    eta: timestamp('eta', { withTimezone: true }).notNull(),
    ete: integer('ete').notNull(),
    petOnBoard: boolean('pet_on_board').default(false),
    status: flightStatusEnum('status').default('SCHEDULED'),
    isPreorderEarlyAccessOnly: boolean('is_preorder_early_access_only').default(false),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    modifiedAt: timestamp('modified_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  table => [
    index('flights_etd_index').on(table.etd),
    index('flights_departure_airport_index').on(table.departureAirportId),
    index('flights_arrival_airport_index').on(table.arrivalAirportId),
  ],
);

export const flightsRelations = relations(flights, ({ one, many }) => ({
  pic: one(pilots, {
    fields: [flights.pic],
    references: [pilots.id],
  }),
  sic: one(pilots, {
    fields: [flights.sic],
    references: [pilots.id],
  }),
  aircraft: one(aircrafts, {
    fields: [flights.aircraftId],
    references: [aircrafts.id],
  }),
  departureAirport: one(airports, {
    fields: [flights.departureAirportId],
    references: [airports.identifier],
  }),
  arrivalAirport: one(airports, {
    fields: [flights.arrivalAirportId],
    references: [airports.identifier],
  }),
  personBookingUnits: many(personBookingUnits),
  petBookingUnits: many(petBookingUnits),
}));

export const insertFlightSchema = createInsertSchema(flights);
export const selectFlightSchema = createSelectSchema(flights);

export type Flight = typeof flights.$inferSelect;
export type NewFlight = typeof flights.$inferInsert;

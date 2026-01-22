import { relations, sql } from 'drizzle-orm';
import { doublePrecision, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { flights } from './flights.schema';
import { s3Files } from './s3-files.schema';

export const airports = pgTable('airports', {
  identifier: varchar('identifier', { length: 6 }).primaryKey(), //3-6 capitalized alphanumeric characters as used by CASA
  iata: varchar('iata', { length: 3 }).notNull(), //3-letter IATA code
  displayName: varchar('display_name', { length: 100 }).notNull(), //display name of the airport name shown in user app and is often the city name
  officialName: varchar('official_name', { length: 255 }).notNull(), //official name of the airport
  streetAddress: varchar('street_address', { length: 255 }).notNull(), //street address of the airport
  city: varchar('city', { length: 100 }).notNull(), //city name
  state: varchar('state', { length: 100 }).notNull(), //state name
  country: varchar('country', { length: 100 }).notNull(), //country name
  latitude: doublePrecision('latitude').notNull(), //latitude of the airport
  longitude: doublePrecision('longitude').notNull(), //longitude of the airport
  phone: varchar('phone', { length: 32 }), //primary contact number for Black Jets private terminal lounge
  airportTimezone: varchar('airport_timezone', { length: 100 }).notNull(), //timezone of the airport IANA time zone names e.g. Australia/Sydney
  appAirportImageUrl: varchar('app_airport_image_url', { length: 255 }), //image url for the airport shown in the app
  appAirportImageFileId: uuid('app_airport_image_file_id').references(() => s3Files.id),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .default(sql`now()`),
  modifiedAt: timestamp('modified_at', { withTimezone: true })
    .notNull()
    .default(sql`now()`),
});

export const airportsRelations = relations(airports, ({ many, one }) => ({
  flights: many(flights),
  appAirportImage: one(s3Files),
}));

export const insertAirportSchema = createInsertSchema(airports);
export const selectAirportSchema = createSelectSchema(airports);

export type Airport = typeof airports.$inferSelect;
export type NewAirport = typeof airports.$inferInsert;

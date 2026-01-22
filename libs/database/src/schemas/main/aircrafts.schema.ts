import { relations, sql } from 'drizzle-orm';
import { doublePrecision, integer, pgTable, timestamp, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { flights } from './flights.schema';

export const aircrafts = pgTable('aircrafts', {
  id: integer('id').primaryKey(),
  tailNumber: varchar('tail_number', { length: 6 }).notNull(), //'alpha numeric and -'
  icaoTypeDesignator: varchar('icao_type_designator', { length: 100 }).notNull(), //'aircrafts icaos official type'
  serialNumber: varchar('serial_number', { length: 100 }).notNull(), //'aircrafts serial number'
  tachTime: doublePrecision('tach_time').notNull(), //'updated live'
  ttis: doublePrecision('ttis').notNull(), //'aircrafts total time in service'
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .default(sql`now()`),
  modifiedAt: timestamp('modified_at', { withTimezone: true })
    .notNull()
    .default(sql`now()`),
});

export const aircraftsRelations = relations(aircrafts, ({ many }) => ({
  flights: many(flights),
}));

export const insertAircraftSchema = createInsertSchema(aircrafts);
export const selectAircraftSchema = createSelectSchema(aircrafts);

export type Aircraft = typeof aircrafts.$inferSelect;
export type NewAircraft = typeof aircrafts.$inferInsert;

import { sql } from 'drizzle-orm';
import { decimal, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

export const gstRates = pgTable('gst_rates', {
  id: uuid('id').primaryKey().defaultRandom(),
  effectiveDate: timestamp('effective_date', { withTimezone: true }).notNull(),
  gstRate: decimal('gst_rate', { precision: 4, scale: 4 }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }).default(sql`NULL`),
});

export const insertGstRatesSchema = createInsertSchema(gstRates);
export const selectGstRatesSchema = createSelectSchema(gstRates);

export type GstRates = typeof gstRates.$inferSelect;
export type NewGstRates = typeof gstRates.$inferInsert;

import { index, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

export const paymentCountries = pgTable(
  'allowed_payment_countries',
  {
    id: uuid('id').primaryKey(),
    country: varchar('country', { length: 100 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [index('country_idx').on(table.country)],
);

export const insertPaymentCountrySchema = createInsertSchema(paymentCountries);
export const selectPaymentCountrySchema = createSelectSchema(paymentCountries);

export type PaymentCountry = typeof paymentCountries.$inferSelect;
export type NewPaymentCountry = typeof paymentCountries.$inferInsert;

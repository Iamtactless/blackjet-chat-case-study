import { relations } from 'drizzle-orm';
import { pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { ccds } from './ccds.schema';

export const billingAddress = pgTable('address', {
  id: uuid('id').primaryKey().defaultRandom(),
  street: varchar('street', { length: 255 }).default(''),
  state: varchar('state', { length: 255 }).default(''),
  city: varchar('city', { length: 255 }).default(''),
  postCode: varchar('post_code', { length: 255 }).default(''),
  country: varchar('country', { length: 255 }).default('Australia'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const billingAddressRelations = relations(billingAddress, ({ many }) => ({
  ccds: many(ccds),
}));

export const insertBillingAddressSchema = createInsertSchema(billingAddress);
export const selectBillingAddressSchema = createSelectSchema(billingAddress);

export type BillingAddress = typeof billingAddress.$inferSelect;
export type NewBillingAddress = typeof billingAddress.$inferInsert;

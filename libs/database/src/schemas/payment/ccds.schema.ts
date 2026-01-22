import { relations, sql } from 'drizzle-orm';
import { integer, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { billingAddress } from './billing-address.schema';

export const ccds = pgTable('ccds', {
  id: uuid('id').primaryKey().defaultRandom(),
  cardholderName: varchar('card_holder_name', { length: 255 }).notNull(),
  cardType: varchar('card_type', { length: 32 }).notNull(),
  expiryMonth: integer('expiry_month').notNull(),
  expiryYear: integer('expiry_year').notNull(),
  verId: varchar('ver_id', { length: 255 }).notNull(),
  billingAddressId: uuid('billing_address_id').references(() => billingAddress.id),
  hellozaiPaySrcId: varchar('hellozai_pay_src_id', { length: 255 }),
  createdAt: timestamp('created_at', { withTimezone: true }).default(sql`now()`),
  modifiedAt: timestamp('modified_at', { withTimezone: true }).default(sql`now()`),
});

export const ccdsRelations = relations(ccds, ({ one }) => ({
  billingAddress: one(billingAddress, {
    fields: [ccds.billingAddressId],
    references: [billingAddress.id],
  }),
}));

export const insertCcdsSchema = createInsertSchema(ccds);
export const selectCcdsSchema = createSelectSchema(ccds);

export type Ccds = typeof ccds.$inferSelect;
export type NewCcds = typeof ccds.$inferInsert;

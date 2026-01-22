import { sql } from 'drizzle-orm';
import { pgEnum, pgTable, timestamp } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

export const paymentMethodTypeEnum = pgEnum('payment_method_type', ['GIFT_CARDS', 'CREDIT_CARDS']);

export const allowedPaymentMethodTypes = pgTable('allowed_payment_method_types_cms', {
  type: paymentMethodTypeEnum('type').primaryKey(),
  adminDisabledAt: timestamp('admin_disabled_at', { withTimezone: true }).default(sql`null`),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
});

export const insertAllowedPaymentMethodTypesSchema = createInsertSchema(allowedPaymentMethodTypes);
export const selectAllowedPaymentMethodTypesSchema = createSelectSchema(allowedPaymentMethodTypes);

export type AllowedPaymentMethodType = typeof allowedPaymentMethodTypes.$inferSelect;
export type NewAllowedPaymentMethodType = typeof allowedPaymentMethodTypes.$inferInsert;

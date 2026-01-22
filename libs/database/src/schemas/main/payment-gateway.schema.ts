import { relations } from 'drizzle-orm';
import { pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { paymentGatewayPercentages } from './payment-gateway-percentage.schema';

export const paymentGateways = pgTable('payment_gateways', {
  id: uuid('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
});

export const paymentGatewaysRelations = relations(paymentGateways, ({ many }) => ({
  percentages: many(paymentGatewayPercentages),
}));

// Because the previous schema named as `paymentGateway`,
// so we need to export the previous name to keep the backward compatibility
export const paymentGateway = paymentGateways;

export const insertPaymentGatewaySchema = createInsertSchema(paymentGateways);
export const selectPaymentGatewaySchema = createSelectSchema(paymentGateways);

export type PaymentGateway = typeof paymentGateways.$inferSelect;
export type NewPaymentGateway = typeof paymentGateways.$inferInsert;

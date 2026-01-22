import { relations } from 'drizzle-orm';
import { decimal, index, pgEnum, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { paymentGateways } from './payment-gateway.schema';

export const regionEnum = pgEnum('region_enum', ['AUSTRALIA', 'NON_AUSTRALIA']);

export const paymentGatewayPercentages = pgTable(
  'payment_gateway_percentages',
  {
    id: uuid('id').primaryKey(),
    paymentGatewayId: uuid('payment_gateway_id').references(() => paymentGateways.id),
    cardType: varchar('card_type', { length: 255 }).notNull(),
    region: regionEnum('region').notNull(),
    decimalRatio: decimal('decimal_ratio').notNull(),
    adminDisabledAt: timestamp('admin_disabled_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  table => [index('payment_gateway_percentages_payment_gateway_id_idx').on(table.paymentGatewayId)],
);

export const paymentGatewayPercentagesRelations = relations(
  paymentGatewayPercentages,
  ({ one }) => ({
    paymentGateway: one(paymentGateways, {
      fields: [paymentGatewayPercentages.paymentGatewayId],
      references: [paymentGateways.id],
    }),
  }),
);

export const insertPaymentGatewayPercentageSchema = createInsertSchema(paymentGatewayPercentages);
export const selectPaymentGatewayPercentageSchema = createSelectSchema(paymentGatewayPercentages);

export type PaymentGatewayPercentage = typeof paymentGatewayPercentages.$inferSelect;
export type NewPaymentGatewayPercentage = typeof paymentGatewayPercentages.$inferInsert;

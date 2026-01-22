import { relations } from 'drizzle-orm';
import {
  boolean,
  decimal,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { financialTransactionsRefundDetails } from './financial-transactions-refund-details.schema';
import { hellozaiLogs } from './hellozai-log.schema';
import { items, itemTypeEnum } from './items.schema';
import { memberships } from './memberships.schema';
import { paymentGateways } from './payment-gateway.schema';
import { transactions } from './transactions.schema';
import { userCards } from './user-card.schema';

export const financialTransactions = pgTable(
  'financial_transactions',
  {
    id: uuid('id').primaryKey(),
    transactionId: uuid('transaction_id')
      .notNull()
      .references(() => transactions.id),
    displayText: varchar('display_text', { length: 255 }),
    quantity: integer('quantity'),
    amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
    itemId: itemTypeEnum('item_id').references(() => items.id),
    membershipId: uuid('membership_id').references(() => memberships.id),
    userCardId: uuid('user_card_id').references(() => userCards.id),
    paymentGatewayId: uuid('payment_gateway_id').references(() => paymentGateways.id),
    invoiceNumber: varchar('invoice_number', { length: 255 }).notNull(),
    invoiceUrl: text('invoice_url').notNull(),
    standardPriceAtPurchase: decimal('standard_price_at_purchase', { precision: 10, scale: 2 }),
    settled: boolean('settled').notNull().default(false),
    refundDetailsId: uuid('refund_details_id').references(
      () => financialTransactionsRefundDetails.id,
    ),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [index('financial_transactions_transaction_id_idx').on(table.transactionId)],
);

export const financialTransactionsRelations = relations(financialTransactions, ({ one, many }) => ({
  transaction: one(transactions, {
    fields: [financialTransactions.transactionId],
    references: [transactions.id],
  }),
  item: one(items, {
    fields: [financialTransactions.itemId],
    references: [items.id],
  }),
  membership: one(memberships, {
    fields: [financialTransactions.membershipId],
    references: [memberships.id],
  }),
  userCard: one(userCards, {
    fields: [financialTransactions.userCardId],
    references: [userCards.id],
  }),
  paymentGateway: one(paymentGateways, {
    fields: [financialTransactions.paymentGatewayId],
    references: [paymentGateways.id],
  }),
  hellozaiLogs: many(hellozaiLogs),
}));

export const insertFinancialTransactionSchema = createInsertSchema(financialTransactions);
export const selectFinancialTransactionSchema = createSelectSchema(financialTransactions);

export type FinancialTransaction = typeof financialTransactions.$inferSelect;
export type NewFinancialTransaction = typeof financialTransactions.$inferInsert;

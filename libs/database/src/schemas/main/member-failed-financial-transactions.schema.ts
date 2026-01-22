import { relations } from 'drizzle-orm';
import { decimal, index, integer, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { items, itemTypeEnum } from './items.schema';
import { memberships } from './memberships.schema';
import { paymentGateways } from './payment-gateway.schema';
import { transactions } from './transactions.schema';
import { userCards } from './user-card.schema';

export const memberFailedFinancialTransactions = pgTable(
  'member_failed_financial_transactions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    transactionId: uuid('transaction_id')
      .notNull()
      .references(() => transactions.id),
    quantity: integer('quantity'),
    amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
    itemId: itemTypeEnum('item_id').references(() => items.id),
    membershipId: uuid('membership_id').references(() => memberships.id),
    userCardId: uuid('user_card_id').references(() => userCards.id),
    paymentGatewayId: uuid('payment_gateway_id').references(() => paymentGateways.id),
    standardPriceAtPurchase: decimal('standard_price_at_purchase', { precision: 10, scale: 2 }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index('member_failed_financial_transactions_transaction_id_idx').on(table.transactionId),
    index('member_failed_financial_transactions_membership_id_idx').on(table.membershipId),
  ],
);

export const memberFailedFinancialTransactionsRelations = relations(
  memberFailedFinancialTransactions,
  ({ one }) => ({
    transaction: one(transactions, {
      fields: [memberFailedFinancialTransactions.transactionId],
      references: [transactions.id],
    }),
    item: one(items, {
      fields: [memberFailedFinancialTransactions.itemId],
      references: [items.id],
    }),
    membership: one(memberships, {
      fields: [memberFailedFinancialTransactions.membershipId],
      references: [memberships.id],
    }),
    userCard: one(userCards, {
      fields: [memberFailedFinancialTransactions.userCardId],
      references: [userCards.id],
    }),
    paymentGateway: one(paymentGateways, {
      fields: [memberFailedFinancialTransactions.paymentGatewayId],
      references: [paymentGateways.id],
    }),
  }),
);

export const insertMemberFailedFinancialTransactionSchema = createInsertSchema(
  memberFailedFinancialTransactions,
);
export const selectMemberFailedFinancialTransactionSchema = createSelectSchema(
  memberFailedFinancialTransactions,
);

export type MemberFailedFinancialTransaction =
  typeof memberFailedFinancialTransactions.$inferSelect;
export type NewMemberFailedFinancialTransaction =
  typeof memberFailedFinancialTransactions.$inferInsert;

import { relations } from 'drizzle-orm';
import { boolean, pgEnum, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { awardsTransactions } from './awards-transactions.schema';
import { complementaryTransactions } from './complementary-transactions.schema';
import { financialTransactions } from './financial-transactions.schema';
import { itemConsumptionTransactions } from './item-consumption-transactions.schema';
import { memberFailedFinancialTransactions } from './member-failed-financial-transactions.schema';
import { penaltyTransactions } from './penalty-transactions.schema';
import { petLiabilityTransactions } from './pet-liability-transactions.schema';
import { users } from './user.schema';

export const transactionTypeEnum = pgEnum('transaction_type', [
  'AWARDS',
  'COMPLEMENTARY',
  'FINANCIAL',
  'PENALTY_APPLIED',
  'ITEM_CONSUMPTION',
  'PET_LIABILITY',
  'PENALTY_REMOVED',
  'MEMBERSHIP_ACTIVATION',
  'MEMBERSHIP_FAILED_FINANCIAL',
]);

export const transactions = pgTable('transactions', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id),
  transactionType: transactionTypeEnum('transaction_type').notNull(),
  isUserVisible: boolean('is_user_visible').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  modifiedAt: timestamp('modified_at', { withTimezone: true }).notNull().defaultNow(),
});

export const transactionsRelations = relations(transactions, ({ one, many }) => ({
  user: one(users, {
    fields: [transactions.userId],
    references: [users.id],
  }),
  complementaryTransactions: many(complementaryTransactions),
  itemConsumptionTransactions: many(itemConsumptionTransactions),
  petLiabilityTransactions: many(petLiabilityTransactions),
  penaltyTransactions: many(penaltyTransactions),
  financialTransactions: many(financialTransactions),
  awardsTransactions: many(awardsTransactions),
  memberFailedFinancialTransactions: many(memberFailedFinancialTransactions),
}));

export const insertTransactionSchema = createInsertSchema(transactions);
export const selectTransactionSchema = createSelectSchema(transactions);

export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;

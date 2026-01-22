import { relations } from 'drizzle-orm';
import { date, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { transactions } from './transactions.schema';

export const membershipActivationsTransactions = pgTable('membership_activiations_transactions', {
  id: uuid('id').primaryKey(),
  transactionId: uuid('transaction_id')
    .notNull()
    .references(() => transactions.id),
  displayText: text('display_text'),
  activationDate: date('activation_date').notNull(),
});

export const membershipActivationsTransactionsRelations = relations(
  membershipActivationsTransactions,
  ({ one }) => ({
    transaction: one(transactions, {
      fields: [membershipActivationsTransactions.transactionId],
      references: [transactions.id],
    }),
  }),
);

export const insertMembershipActivationsTransactionSchema = createInsertSchema(
  membershipActivationsTransactions,
);
export const selectMembershipActivationsTransactionSchema = createSelectSchema(
  membershipActivationsTransactions,
);

export type MembershipActivationsTransaction =
  typeof membershipActivationsTransactions.$inferSelect;
export type NewMembershipActivationsTransaction =
  typeof membershipActivationsTransactions.$inferInsert;

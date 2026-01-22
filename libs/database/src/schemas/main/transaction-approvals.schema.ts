import { relations } from 'drizzle-orm';
import { index, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { admins } from './admins.schema';
import { transactions } from './transactions.schema';

// Create enum for decision results
export const decisionResultsEnum = pgEnum('decision_results', ['PENDING', 'APPROVED', 'DENIED']);

export const transactionApprovals = pgTable(
  'transaction_approvals',
  {
    id: uuid('id').primaryKey(),
    transactionId: uuid('transaction_id')
      .notNull()
      .references(() => transactions.id),
    requestedBy: uuid('requested_by').references(() => admins.id),
    approvedBy: uuid('approved_by').references(() => admins.id),
    approverNotes: text('approver_notes'),
    decisionResults: decisionResultsEnum('decision_results').default('PENDING').notNull(),
    decisionAt: timestamp('decision_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index('transaction_approvals_transaction_id_idx').on(table.transactionId),
    index('transaction_approvals_requested_by_idx').on(table.requestedBy),
    index('transaction_approvals_approved_by_idx').on(table.approvedBy),
  ],
);

// Define relations
export const transactionApprovalsRelations = relations(transactionApprovals, ({ one }) => ({
  transaction: one(transactions, {
    fields: [transactionApprovals.transactionId],
    references: [transactions.id],
  }),
  requester: one(admins, {
    fields: [transactionApprovals.requestedBy],
    references: [admins.id],
  }),
  approver: one(admins, {
    fields: [transactionApprovals.approvedBy],
    references: [admins.id],
  }),
}));

// Create Zod schemas for type safety
export const insertTransactionApprovalSchema = createInsertSchema(transactionApprovals);
export const selectTransactionApprovalSchema = createSelectSchema(transactionApprovals);

export type TransactionApproval = typeof transactionApprovals.$inferSelect;
export type NewTransactionApproval = typeof transactionApprovals.$inferInsert;

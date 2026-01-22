import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  PgColumn,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { financialTransactions } from './financial-transactions.schema';

// Enums
export const refundStatusEnum = pgEnum('refund_status', [
  'INITIATED',
  'PENDING',
  'REFUNDED',
  'FAILED',
]);

export const refundedTypeEnum = pgEnum('refunded_type', [
  'PRORATED',
  'PARTIAL_REFUND',
  'FULL_REFUND',
  'CUSTOM',
]);

// Table definition
export const financialTransactionsRefundDetails = pgTable(
  'financial_transactions_refund_details',
  {
    id: uuid('id').primaryKey(),
    originalFinancialTransactionId: uuid('original_financial_transaction_id').references(
      (): PgColumn => financialTransactions.id,
    ),
    refundStatus: refundStatusEnum('refund_status'),
    refundedType: refundedTypeEnum('refunded_type'),
    effectiveEndDate: timestamp('effective_end_date', { withTimezone: true }),
    refundWithoutRemoval: boolean('refund_without_removal').default(false),
    membershipFirstTimerStatusIntact: boolean('membership_first_timer_status_intact').default(
      false,
    ),
    adminNotes: text('admin_notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index('financial_transactions_refund_details_original_financial_transaction_id_idx').on(
      table.originalFinancialTransactionId,
    ),
  ],
);

// Relations
export const financialTransactionsRefundDetailsRelations = relations(
  financialTransactionsRefundDetails,
  ({ one }) => ({
    refundedFromFinancialTransaction: one(financialTransactions, {
      fields: [financialTransactionsRefundDetails.originalFinancialTransactionId],
      references: [financialTransactions.id],
    }),
  }),
);

// Zod schemas
export const insertFinancialTransactionsRefundDetailsSchema = createInsertSchema(
  financialTransactionsRefundDetails,
);
export const selectFinancialTransactionsRefundDetailsSchema = createSelectSchema(
  financialTransactionsRefundDetails,
);

// Types
export type FinancialTransactionsRefundDetails =
  typeof financialTransactionsRefundDetails.$inferSelect;
export type NewFinancialTransactionsRefundDetails =
  typeof financialTransactionsRefundDetails.$inferInsert;

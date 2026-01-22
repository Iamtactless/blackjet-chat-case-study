import { relations } from 'drizzle-orm';
import { index, jsonb, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { financialTransactionsRefundDetails } from './financial-transactions-refund-details.schema';
import { cronJobLogStatus } from './membership-cron-job-logs.schema';

// libs/database/src/schemas/main/financial-transactions-refund-cron-job-logs.schema.ts

export const financialRefundCronJobType = pgEnum('financial_refund_cron_job_type', [
  'FINANCIAL_TRANSACTION_REFUNDS',
]);

export const financialTransactionsRefundCronJobLogs = pgTable(
  'financial_transactions_refund_cron_job_logs',
  {
    id: uuid('id').primaryKey(),
    jobType: financialRefundCronJobType('job_type').notNull(),
    refundDetailsId: uuid('refund_details_id')
      .references(() => financialTransactionsRefundDetails.id)
      .notNull(),
    status: cronJobLogStatus('status').notNull(),
    errorMessage: text('error_message'),
    jobData: jsonb('job_data'),
    processedAt: timestamp('processed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  table => [
    index('fin_refund_cron_job_logs_job_type_idx').on(table.jobType),
    index('fin_refund_cron_job_logs_status_idx').on(table.status),
    index('fin_refund_cron_job_logs_processed_at_idx').on(table.processedAt),
    index('fin_refund_cron_job_logs_created_at_idx').on(table.createdAt),
    index('fin_refund_cron_job_logs_job_type_status_idx').on(table.jobType, table.status),
    index('fin_refund_cron_job_logs_job_type_processed_at_idx').on(
      table.jobType,
      table.processedAt,
    ),
    index('fin_refund_cron_job_logs_refund_details_id_idx').on(table.refundDetailsId),
  ],
);

export const financialTransactionsRefundCronJobLogsRelations = relations(
  financialTransactionsRefundCronJobLogs,
  ({ one }) => ({
    refundDetails: one(financialTransactionsRefundDetails, {
      fields: [financialTransactionsRefundCronJobLogs.refundDetailsId],
      references: [financialTransactionsRefundDetails.id],
    }),
  }),
);

export type FinancialTransactionsRefundCronJobLog =
  typeof financialTransactionsRefundCronJobLogs.$inferSelect;
export type NewFinancialTransactionsRefundCronJobLog =
  typeof financialTransactionsRefundCronJobLogs.$inferInsert;

export const insertFinancialTransactionsRefundCronJobLogSchema = createInsertSchema(
  financialTransactionsRefundCronJobLogs,
);
export const selectFinancialTransactionsRefundCronJobLogSchema = createSelectSchema(
  financialTransactionsRefundCronJobLogs,
);

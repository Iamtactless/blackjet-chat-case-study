import { relations } from 'drizzle-orm';
import { index, jsonb, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { transactions } from './transactions.schema';
import { users } from './user.schema';

/**
 * Payment Webhooks Table
 *
 * Centralized webhook logging for all payment providers (Hellozai, Stripe, etc.)
 * Stores complete webhook payloads and metadata for audit trail and debugging
 */
export const paymentWebhooks = pgTable(
  'payment_webhooks',
  {
    id: uuid('id').primaryKey(),

    // References to internal entities (nullable for flexibility)
    transactionId: uuid('transaction_id').references(() => transactions.id, {
      onDelete: 'set null',
    }),
    userId: uuid('user_id').references(() => users.id, {
      onDelete: 'set null',
    }),

    // External payment provider transaction ID
    paymentTransactionId: varchar('payment_transaction_id', { length: 100 }).notNull().default(''),

    // Type of webhook event (e.g., 'settlement', 'refund', 'chargeback', 'authorization')
    webhookType: varchar('webhook_type', { length: 50 }).notNull().default(''),

    // Complete webhook payload from payment provider (JSONB for querying)
    webhookResponse: jsonb('webhook_response').notNull().default('{}'),

    // Timestamps
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    // Index for transaction lookups
    index('payment_webhooks_transaction_id_idx').on(table.transactionId),

    // Index for user-specific webhook queries
    index('payment_webhooks_user_id_idx').on(table.userId),

    // Index for external payment transaction ID lookups
    index('payment_webhooks_payment_transaction_id_idx').on(table.paymentTransactionId),

    // Index for filtering by webhook type
    index('payment_webhooks_webhook_type_idx').on(table.webhookType),

    // Composite index for user webhook history queries (chronological)
    index('payment_webhooks_user_created_idx').on(table.userId, table.createdAt),

    // Composite index for transaction webhook history
    index('payment_webhooks_transaction_created_idx').on(table.transactionId, table.createdAt),
  ],
);

/**
 * Relations for payment webhooks
 */
export const paymentWebhooksRelations = relations(paymentWebhooks, ({ one }) => ({
  transaction: one(transactions, {
    fields: [paymentWebhooks.transactionId],
    references: [transactions.id],
  }),
  user: one(users, {
    fields: [paymentWebhooks.userId],
    references: [users.id],
  }),
}));

/**
 * Zod schemas for validation
 */
export const insertPaymentWebhookSchema = createInsertSchema(paymentWebhooks);
export const selectPaymentWebhookSchema = createSelectSchema(paymentWebhooks);

/**
 * TypeScript types
 */
export type PaymentWebhook = typeof paymentWebhooks.$inferSelect;
export type NewPaymentWebhook = typeof paymentWebhooks.$inferInsert;

/**
 * Common webhook types enum for reference
 * (These should match the webhook_type values in the database)
 */
export const WebhookType = {
  SETTLEMENT: 'settlement',
  AUTHORIZATION: 'authorization',
  REFUND: 'refund',
  CHARGEBACK: 'chargeback',
  CANCELLATION: 'cancellation',
  FAILED: 'failed',
  PENDING: 'pending',
} as const;

export type WebhookTypeValue = (typeof WebhookType)[keyof typeof WebhookType];

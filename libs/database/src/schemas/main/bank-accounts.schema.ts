import { relations, sql } from 'drizzle-orm';
import { boolean, index, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { admins } from './admins.schema';

// Create the bank_accounts table
export const bankAccounts = pgTable(
  'bank_accounts',
  {
    id: uuid('id').primaryKey(),
    adminId: uuid('admin_id')
      .notNull()
      .references(() => admins.id),
    hellozaiBankAccountId: varchar('hellozai_bank_account_id').notNull(),
    hellozaiDefaultBankAccount: boolean('hellozai_default_bank_account').default(false),
    bankName: varchar('bank_name').notNull(),
    accountName: varchar('account_name').notNull(),
    routingNumber: varchar('routing_number'),
    accountNumber: varchar('account_number').notNull(),
    accountType: varchar('account_type').default('Savings'),
    holderType: varchar('holder_type').default('Business'),
    country: varchar('country').default('Australia'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }).default(sql`NULL`),
  },
  table => [
    index('bank_accounts_admin_id_idx').on(table.adminId),
    index('bank_accounts_account_number_idx').on(table.accountNumber),
    index('bank_accounts_bank_name_idx').on(table.bankName),
  ],
);

export const bankAccountsRelations = relations(bankAccounts, ({ one }) => ({
  admin: one(admins, {
    fields: [bankAccounts.adminId],
    references: [admins.id],
  }),
}));

export const insertBankAccountsSchema = createInsertSchema(bankAccounts);
export const selectBankAccountsSchema = createSelectSchema(bankAccounts);

export type BankAccounts = typeof bankAccounts.$inferSelect;
export type NewBankAccounts = typeof bankAccounts.$inferInsert;

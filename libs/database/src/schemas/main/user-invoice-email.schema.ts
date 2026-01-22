import { relations } from 'drizzle-orm';
import { integer, pgTable, timestamp, unique, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { users } from './user.schema';

export const userInvoiceEmails = pgTable(
  'user_invoice_emails',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    email: varchar('email', { length: 255 }).notNull(),
    order: integer('order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  table => [
    unique('user_invoice_emails_user_id_email_deleted_at_unique')
      .on(table.userId, table.email, table.deletedAt)
      .nullsNotDistinct(),
  ],
);

export const userInvoiceEmailsRelations = relations(userInvoiceEmails, ({ one }) => ({
  user: one(users, {
    fields: [userInvoiceEmails.userId],
    references: [users.id],
  }),
}));

export const insertUserInvoiceEmailSchema = createInsertSchema(userInvoiceEmails);
export const selectUserInvoiceEmailSchema = createSelectSchema(userInvoiceEmails);

export type UserInvoiceEmail = typeof userInvoiceEmails.$inferSelect;
export type NewUserInvoiceEmail = typeof userInvoiceEmails.$inferInsert;

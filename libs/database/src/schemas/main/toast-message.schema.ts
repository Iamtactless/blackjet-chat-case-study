import { pgEnum, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema } from 'drizzle-zod';

export const typeEnum = pgEnum('type', ['helper', 'toast']);

export const toastMessages = pgTable('toast_messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  type: typeEnum('type').default('helper'),
  message: varchar('message', { length: 255 }).notNull(),
  apiName: varchar('api_name', { length: 255 }).notNull(),
  fieldName: varchar('field_name', { length: 255 }).notNull(),
  errorType: varchar('error_type', { length: 255 }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
});

export const insertToastMessageSchema = createInsertSchema(toastMessages);
export const selectToastMessageSchema = createInsertSchema(toastMessages);

export type ToastMessage = typeof toastMessages.$inferSelect;
export type NewToastMessage = typeof toastMessages.$inferInsert;

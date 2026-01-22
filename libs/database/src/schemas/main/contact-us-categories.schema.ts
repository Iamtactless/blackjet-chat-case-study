import { integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

// contact_us_categories table
export const contactUsCategories = pgTable('contact_us_categories', {
  id: uuid('id').primaryKey(),
  categoryName: text('category_name').notNull(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  userId: text('user_id'), //WildDuck email user ID
  password: text('password'),
  order: integer('order').notNull(),
  adminDisabledAt: timestamp('admin_disabled_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
});

export const insertContactUsCategorySchema = createInsertSchema(contactUsCategories);
export const selectContactUsCategorySchema = createSelectSchema(contactUsCategories);

export type ContactUsCategory = typeof contactUsCategories.$inferSelect;
export type NewContactUsCategory = typeof contactUsCategories.$inferInsert;

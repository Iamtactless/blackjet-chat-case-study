import { relations } from 'drizzle-orm';
import { boolean, jsonb, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { contactUsCategories } from './contact-us-categories.schema';

export const enquiries = pgTable('enquiries', {
  id: uuid('id').primaryKey(),
  firstName: varchar('first_name').notNull(),
  lastName: varchar('last_name'),
  email: varchar('email').notNull(),
  phone: varchar('phone'),
  subject: varchar('subject').notNull(),
  enquiry: text('enquiry').notNull(),
  ipv4: varchar('ipv4'),
  ipv6: varchar('ipv6'),
  device: varchar('device'),
  browserWindowDimensions: varchar('browser_window_dimensions'),
  computerScreenDimensions: varchar('computer_screen_dimensions'),
  accountType: varchar('account_type'),
  termsAndPolicy: boolean('terms_and_policy').default(true),
  contactUsCategoryId: uuid('contact_us_category_id')
    .notNull()
    .references(() => contactUsCategories.id),
  wildduckMailbox: jsonb('wildduck_mailbox'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const enquiryRelations = relations(enquiries, ({ one }) => ({
  category: one(contactUsCategories, {
    fields: [enquiries.contactUsCategoryId],
    references: [contactUsCategories.id],
  }),
}));

export const insertEnquirySchema = createInsertSchema(enquiries);
export const selectEnquirySchema = createSelectSchema(enquiries);

export type enquiry = typeof enquiries.$inferSelect;
export type NewEnquiry = typeof enquiries.$inferInsert;

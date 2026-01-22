import { pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

export const getAppContacts = pgTable('get_app_contacts', {
  id: uuid('id').primaryKey(),
  phone: varchar('phone', { length: 255 }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const insertGetAppContactsSchema = createInsertSchema(getAppContacts);
export const selectGetAppContactsSchema = createSelectSchema(getAppContacts);

export type GetAppContacts = typeof getAppContacts.$inferSelect;
export type NewGetAppContacts = typeof getAppContacts.$inferInsert;

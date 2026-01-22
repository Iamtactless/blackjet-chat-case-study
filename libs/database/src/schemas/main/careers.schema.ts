import { relations } from 'drizzle-orm';
import { pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { jobApplications } from './job-applications.schema';

// careers table
export const careers = pgTable('careers', {
  id: uuid('id').primaryKey(),
  mailboxId: varchar('mailbox_id'),
  jobTitle: varchar('job_title'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const careersRelations = relations(careers, ({ many }) => ({
  applications: many(jobApplications),
}));

export const insertCareersSchema = createInsertSchema(careers);
export const selectCareersSchema = createSelectSchema(careers);

export type Careers = typeof careers.$inferSelect;
export type NewCareers = typeof careers.$inferInsert;

import { relations } from 'drizzle-orm';
import { boolean, jsonb, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { careers } from './careers.schema';

export const jobApplications = pgTable('job_applications', {
  id: uuid('id').primaryKey(),
  careerId: uuid('career_id')
    .notNull()
    .references(() => careers.id),
  firstName: varchar('first_name').notNull(),
  lastName: varchar('last_name'),
  email: varchar('email').notNull(),
  phone: varchar('phone'),
  ipv4: varchar('ipv4'),
  ipv6: varchar('ipv6'),
  currentSalary: varchar('current_salary'),
  desiredSalary: varchar('desired_salary'),
  coverLetter: text('cover_letter'),
  isVisaSponsorship: boolean('is_visa_sponsorship').default(false),
  device: varchar('device'),
  browserWindowDimensions: varchar('browser_window_dimensions'),
  computerScreenDimensions: varchar('computer_screen_dimensions'),
  termsAndPolicy: boolean('terms_and_policy').default(true),
  wildduckMailbox: jsonb('wildduck_mailbox'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const jobApplicationRelations = relations(jobApplications, ({ one }) => ({
  career: one(careers, {
    fields: [jobApplications.careerId],
    references: [careers.id],
  }),
}));

export const insertJobApplicationSchema = createInsertSchema(jobApplications);
export const selectJobApplicationSchema = createSelectSchema(jobApplications);

export type JobApplication = typeof jobApplications.$inferSelect;
export type NewJobApplication = typeof jobApplications.$inferInsert;

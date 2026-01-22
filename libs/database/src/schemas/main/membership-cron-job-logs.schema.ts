import { relations } from 'drizzle-orm';
import { index, jsonb, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { userMemberships } from './user-membership.schema';
import { users } from './user.schema';

export const cronJobType = pgEnum('cron_job_type', [
  'MEMBERSHIP_DOWNGRADE',
  'MEMBERSHIP_AWARD',
  'RECURRING_PAYMENT',
  'GRACE_TERMINATION',
]);

export const cronJobLogStatus = pgEnum('cron_job_log_status', ['SUCCESS', 'FAILED']);

export const membershipCronJobLogs = pgTable(
  'membership_cron_job_logs',
  {
    id: uuid('id').primaryKey(),
    jobType: cronJobType('job_type').notNull(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    userMembershipId: uuid('user_membership_id'), // TODO: Add foreign key
    status: cronJobLogStatus('status').notNull(),
    errorMessage: text('error_message'),
    jobData: jsonb('job_data'),
    processedAt: timestamp('processed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  table => [
    index('membership_cron_job_logs_job_type_idx').on(table.jobType),
    index('membership_cron_job_logs_user_id_idx').on(table.userId),
    index('membership_cron_job_logs_status_idx').on(table.status),
    index('membership_cron_job_logs_processed_at_idx').on(table.processedAt),
    index('membership_cron_job_logs_created_at_idx').on(table.createdAt),
    index('membership_cron_job_logs_job_type_status_idx').on(table.jobType, table.status),
    index('membership_cron_job_logs_job_type_processed_at_idx').on(
      table.jobType,
      table.processedAt,
    ),
  ],
);

export const membershipCronJobLogsRelations = relations(membershipCronJobLogs, ({ one }) => ({
  user: one(users, {
    fields: [membershipCronJobLogs.userId],
    references: [users.id],
  }),
  userMembership: one(userMemberships, {
    fields: [membershipCronJobLogs.userMembershipId],
    references: [userMemberships.id],
  }),
}));

export type MembershipCronJobLog = typeof membershipCronJobLogs.$inferSelect;
export type NewMembershipCronJobLog = typeof membershipCronJobLogs.$inferInsert;

export const insertMembershipCronJobLogSchema = createInsertSchema(membershipCronJobLogs);
export const selectMembershipCronJobLogSchema = createSelectSchema(membershipCronJobLogs);

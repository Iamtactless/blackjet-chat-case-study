import { relations } from 'drizzle-orm';
import { pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { memberships } from './memberships.schema';
import { users } from './user.schema';

export const membershipDowngradeLogStatus = pgEnum('membership_downgrade_log_status', [
  'SUCCESS',
  'FAILED',
  'SKIPPED',
]);

export const membershipDowngradeLogs = pgTable('membership_downgrade_logs', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id),
  oldMembershipId: uuid('old_membership_id')
    .notNull()
    .references(() => memberships.id),
  newMembershipId: uuid('new_membership_id').references(() => memberships.id),
  status: membershipDowngradeLogStatus('status').notNull(),
  errorMessage: text('error_message'),
  processedAt: timestamp('processed_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const membershipDowngradeLogsRelations = relations(membershipDowngradeLogs, ({ one }) => ({
  user: one(users, {
    fields: [membershipDowngradeLogs.userId],
    references: [users.id],
  }),
  oldMembership: one(memberships, {
    fields: [membershipDowngradeLogs.oldMembershipId],
    references: [memberships.id],
  }),
  newMembership: one(memberships, {
    fields: [membershipDowngradeLogs.newMembershipId],
    references: [memberships.id],
  }),
}));

export type MembershipDowngradeLog = typeof membershipDowngradeLogs.$inferSelect;
export type NewMembershipDowngradeLog = typeof membershipDowngradeLogs.$inferInsert;

import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  decimal,
  index,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { memberships } from './memberships.schema';
import { userLoggedInformation } from './user-logged-information.schema';
import { userMembershipAddons } from './user-membership-addons.schema';
import { users } from './user.schema';

export const userMemberships = pgTable(
  'user_memberships',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    membershipId: uuid('membership_id')
      .notNull()
      .references(() => memberships.id),
    price: decimal('price', { precision: 10, scale: 2 }).notNull(),
    nextRenewalDate: timestamp('next_renewal_date', { withTimezone: true }),
    nextAwardDate: timestamp('next_award_date', { withTimezone: true }),
    activationDate: timestamp('activation_date', { withTimezone: true }),
    purchasedAt: timestamp('purchased_at', { withTimezone: true }).notNull(),
    terminatedDuringPreOrder: boolean('terminated_during_preorder').notNull().default(false),
    userLoggedInformationId: uuid('user_logged_information_id')
      .notNull()
      .references(() => userLoggedInformation.id),
    endedAt: timestamp('ended_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [
    index('user_membership_user_id_idx').on(table.userId),
    index('user_membership_ended_at_idx')
      .on(table.endedAt)
      .where(sql`${table.endedAt} IS NULL`),
    // Ensure one active membership per user
    uniqueIndex('user_membership_one_active_per_user_idx')
      .on(table.userId)
      .where(sql`${table.endedAt} IS NULL`),
  ],
);

export const userMembershipsRelations = relations(userMemberships, ({ one, many }) => ({
  user: one(users, {
    fields: [userMemberships.userId],
    references: [users.id],
  }),
  membership: one(memberships, {
    fields: [userMemberships.membershipId],
    references: [memberships.id],
  }),
  addons: many(userMembershipAddons),
}));

export const insertUserMembershipSchema = createInsertSchema(userMemberships);
export const selectUserMembershipSchema = createSelectSchema(userMemberships);

export type UserMembership = typeof userMemberships.$inferSelect;
export type NewUserMembership = typeof userMemberships.$inferInsert;

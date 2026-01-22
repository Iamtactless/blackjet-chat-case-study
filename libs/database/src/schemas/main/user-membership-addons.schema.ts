import { relations, sql } from 'drizzle-orm';
import { decimal, index, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { userMemberships } from './user-membership.schema';

export const userMembershipAddons = pgTable(
  'user_membership_addons',
  {
    id: uuid('id').primaryKey(),
    userMembershipId: uuid('user_membership_id')
      .notNull()
      .references(() => userMemberships.id),
    price: decimal('price', { precision: 10, scale: 2 }).notNull(),
    purchasedAt: timestamp('purchased_at', { withTimezone: true }).notNull(),
    endedAt: timestamp('ended_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [
    index('user_membership_addons_user_memberships_idx').on(table.userMembershipId),
    index('user_membership_addons_ended_at_idx')
      .on(table.endedAt)
      .where(sql`${table.endedAt} IS NULL`),
  ],
);

export const userMembershipAddonsRelations = relations(userMembershipAddons, ({ one }) => ({
  userMembership: one(userMemberships, {
    fields: [userMembershipAddons.userMembershipId],
    references: [userMemberships.id],
  }),
}));

export const insertUserMembershipAddonSchema = createInsertSchema(userMembershipAddons);
export const selectUserMembershipAddonSchema = createSelectSchema(userMembershipAddons);

export type UserMembershipAddon = typeof userMembershipAddons.$inferSelect;
export type NewUserMembershipAddon = typeof userMembershipAddons.$inferInsert;

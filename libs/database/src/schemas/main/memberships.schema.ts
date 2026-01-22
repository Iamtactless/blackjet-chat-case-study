import { relations } from 'drizzle-orm';
import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { discounts } from './discounts.schema';
import { productPricing } from './product-pricing.schema';
import { userMemberships } from './user-membership.schema';

// memberships table
export const memberships = pgTable('memberships', {
  id: uuid('id').primaryKey(),
  name: text('name').notNull(),
  adminDisabledAt: timestamp('admin_disabled_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
});

// Define relations
export const membershipsRelations = relations(memberships, ({ many }) => ({
  userMemberships: many(userMemberships),
  discounts: many(discounts),
  productPricing: many(productPricing),
}));

export const insertMembershipSchema = createInsertSchema(memberships);
export const selectMembershipSchema = createSelectSchema(memberships);

export type Membership = typeof memberships.$inferSelect;
export type NewMembership = typeof memberships.$inferInsert;

import { relations, sql } from 'drizzle-orm';
import { boolean, decimal, index, integer, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { discountGroups } from './discount-groups.schema';
import { itemTypeEnum } from './items.schema';
import { memberships } from './memberships.schema';

// discounts table
export const discounts = pgTable(
  'discounts',
  {
    id: uuid('id').primaryKey(),
    membershipId: uuid('membership_id').references(() => memberships.id),
    itemId: itemTypeEnum('item_id'),
    discountGroupId: uuid('discount_group_id').references(() => discountGroups.id),
    discountedPrice: decimal('discounted_price', { precision: 10, scale: 2 }),
    startAt: timestamp('start_at', { withTimezone: true }).notNull(),
    endAt: timestamp('end_at', { withTimezone: true }),
    hasIndefiniteSeats: boolean('has_indefinite_seats').default(false),
    totalSeats: integer('total_seats'),
    usedSeats: integer('used_seats'),
    adminDisabledAt: timestamp('admin_disabled_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  table => [
    index('discounts_membership_id_idx')
      .on(table.membershipId)
      .where(sql`${table.membershipId} IS NOT NULL`),
    index('discounts_item_id_idx')
      .on(table.itemId)
      .where(sql`${table.itemId} IS NOT NULL`),
    index('discounts_start_at_idx').on(table.startAt),
    index('discounts_admin_disabled_at_idx').on(table.adminDisabledAt),
    index('discounts_end_at_idx')
      .on(table.endAt)
      .where(sql`${table.endAt} IS NULL`),
  ],
);

export const discountsRelations = relations(discounts, ({ one }) => ({
  membership: one(memberships, {
    fields: [discounts.membershipId],
    references: [memberships.id],
  }),
  discountGroup: one(discountGroups, {
    fields: [discounts.discountGroupId],
    references: [discountGroups.id],
  }),
}));

export const insertDiscountSchema = createInsertSchema(discounts);
export const selectDiscountSchema = createSelectSchema(discounts);

export type Discount = typeof discounts.$inferSelect;
export type NewDiscount = typeof discounts.$inferInsert;

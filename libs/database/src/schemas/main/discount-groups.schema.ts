import { relations } from 'drizzle-orm';
import { pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { discounts } from './discounts.schema';

// discount_groups table
export const discountGroups = pgTable('discount_groups', {
  id: uuid('id').primaryKey(),
  aliasName: varchar('alias_name', { length: 255 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
});

export const discountGroupsRelations = relations(discountGroups, ({ many }) => ({
  discounts: many(discounts),
}));

export const insertDiscountGroupSchema = createInsertSchema(discountGroups);
export const selectDiscountGroupSchema = createSelectSchema(discountGroups);

export type DiscountGroup = typeof discountGroups.$inferSelect;
export type NewDiscountGroup = typeof discountGroups.$inferInsert;

import { relations, sql } from 'drizzle-orm';
import { check, decimal, index, pgEnum, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { itemTypeEnum } from './items.schema';
import { memberships } from './memberships.schema';

// Create enums
export const pricingTypeEnum = pgEnum('pricing_type', [
  'DIRECT',
  'ADD_ON',
  'GIFT_CARD_BULK_SAVINGS',
]);

// Create the product_pricing table
export const productPricing = pgTable(
  'product_pricing',
  {
    id: uuid('id').primaryKey(),
    effectiveDate: timestamp('effective_date', { withTimezone: true }).notNull(),
    membershipId: uuid('membership_id').references(() => memberships.id),
    itemId: itemTypeEnum('item_id'),
    pricingType: pricingTypeEnum('pricing_type').notNull(),
    pricing: decimal('pricing', { precision: 10, scale: 2 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }).default(sql`NULL`),
  },
  table => [
    check(
      'membership_item_constraint',
      sql`(${table.membershipId} IS NULL) <> (${table.itemId} IS NULL)`,
    ),
    index('item_id_idx')
      .on(table.itemId)
      .where(sql`${table.deletedAt} IS NULL`),
    index('effective_date_idx')
      .on(table.effectiveDate)
      .where(sql`${table.deletedAt} IS NULL`),
  ],
);

export const productPricingRelations = relations(productPricing, ({ one }) => ({
  membership: one(memberships, {
    fields: [productPricing.membershipId],
    references: [memberships.id],
  }),
}));

export const insertProductPricingSchema = createInsertSchema(productPricing);
export const selectProductPricingSchema = createSelectSchema(productPricing);

export type ProductPricing = typeof productPricing.$inferSelect;
export type NewProductPricing = typeof productPricing.$inferInsert;

import { relations, sql } from 'drizzle-orm';
import { pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { items, itemTypeEnum } from './items.schema';

// Create the active_boutique_items table
export const activeBoutiqueItems = pgTable('active_boutique_items', {
  id: uuid('id').primaryKey(),
  itemId: itemTypeEnum('item_id')
    .notNull()
    .references(() => items.id),
  startAt: timestamp('start_at', { withTimezone: true }),
  endAt: timestamp('end_at', { withTimezone: true }),
  disabledAt: timestamp('disabled_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }).default(sql`NULL`),
});

export const activeBoutiqueItemsRelations = relations(activeBoutiqueItems, ({ one }) => ({
  item: one(items, {
    fields: [activeBoutiqueItems.itemId],
    references: [items.id],
  }),
}));

export const insertActiveBoutiqueItemsSchema = createInsertSchema(activeBoutiqueItems);
export const selectActiveBoutiqueItemsSchema = createSelectSchema(activeBoutiqueItems);

export type ActiveBoutiqueItems = typeof activeBoutiqueItems.$inferSelect;
export type NewActiveBoutiqueItems = typeof activeBoutiqueItems.$inferInsert;

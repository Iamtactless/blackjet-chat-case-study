import { integer, pgEnum, pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

export const itemTypeEnum = pgEnum('item_type', [
  'REUSABLE', // Reusable
  'OTIF', // One-time Initiation Fee
  'RENEWAL_DAY_CHANGE_FEE', // Renewal Day Change Fee
  'GUEST_PASS', // Guest Pass
  'GUEST_PASS_2', // Set of 2 Guest Passes
  'GUEST_PASS_4', // Set of 4 Guest Passes
  'GUEST_PASS_6', // Set of 6 Guest Passes
  'GUEST_PASS_8', // Set of 8 Guest Passes
  'GUEST_PASS_10', // Set of 10 Guest Passes
  'GUEST_PASS_12', // Set of 12 Guest Passes
  'PET_PASS', // Pet Pass
  'RESET_VOUCHER', // Reset Voucher
  'GIFT_CARD_1', // 1 Month Gift Card
  'GIFT_CARD_2', // 2 Month Gift Card
  'GIFT_CARD_3', // 3 Month Gift Card
  'GIFT_CARD_4', // 4 Month Gift Card
  'GIFT_CARD_5', // 5 Month Gift Card
  'GIFT_CARD_6', // 6 Month Gift Card
  'GIFT_CARD_7', // 7 Month Gift Card
  'GIFT_CARD_8', // 8 Month Gift Card
  'GIFT_CARD_9', // 9 Month Gift Card
  'GIFT_CARD_10', // 10 Month Gift Card
  'GIFT_CARD_11', // 11 Month Gift Card
  'GIFT_CARD_12', // 12 Month Gift Card
  'GIVEAWAY_1', // 1 Week Giveaway
  'GIVEAWAY_2', // 2 Week Giveaway
  'GIVEAWAY_3', // 3 Week Giveaway
  'GIVEAWAY_4', // 4 Week Giveaway
]);

export const items = pgTable('items', {
  id: itemTypeEnum('id').primaryKey(),
  name: text('name'),
  unitsPerItem: integer('units_per_item').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  modifiedAt: timestamp('modified_at', { withTimezone: true }).notNull().defaultNow(),
});

export const insertItemSchema = createInsertSchema(items);
export const selectItemSchema = createSelectSchema(items);

export type Item = typeof items.$inferSelect;
export type NewItem = typeof items.$inferInsert;

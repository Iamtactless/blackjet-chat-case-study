import { relations } from 'drizzle-orm';
import { index, integer, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { users } from './user.schema';

export const userInventories = pgTable(
  'user_inventories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'cascade' }),
    guestPasses: integer('guest_passes').default(0),
    unavailableGuestPasses: integer('unavailable_guest_passes').default(0),
    underwayGuestPasses: integer('underway_guest_passes').default(0),
    guestPassesInPenalty: integer('guest_passes_in_penalty').default(0),
    petPasses: integer('pet_passes').default(0),
    petPassesInPenalty: integer('pet_passes_in_penalty').default(0),
    unavailableReusables: integer('unavailable_reusables').default(0),
    availableReusables: integer('available_reusables').default(0),
    reusablesInPenalty: integer('reusables_in_penalty').default(0),
    resetVouchers: integer('reset_vouchers').default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [index('user_inventories_user_id_idx').on(table.userId)],
);

export const userInventoriesRelations = relations(userInventories, ({ one }) => ({
  user: one(users, {
    fields: [userInventories.userId],
    references: [users.id],
  }),
}));

export const insertUserInventorySchema = createInsertSchema(userInventories);
export const selectUserInventorySchema = createSelectSchema(userInventories);

export type UserInventory = typeof userInventories.$inferSelect;
export type NewUserInventory = typeof userInventories.$inferInsert;

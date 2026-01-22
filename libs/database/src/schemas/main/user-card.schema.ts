import { relations, sql } from 'drizzle-orm';
import { boolean, index, integer, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { blacklistCards } from './blacklist-card.schema';
import { users } from './user.schema';

export const userCards = pgTable(
  'user_cards',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    ccrdId: uuid('ccrd_id'),
    cardType: varchar('card_type', { length: 255 }).notNull(),
    expiryMonth: integer('expiry_month').notNull(),
    expiryYear: integer('expiry_year').notNull(),
    last4Digits: varchar('last_4_digits', { length: 4 }).notNull(),
    isPrimaryCard: boolean('is_primary_card').default(false),
    businessName: varchar('business_name', { length: 255 }),
    abn: varchar('abn', { length: 11 }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
    userDeletedAt: timestamp('user_deleted_at', { withTimezone: true }),
  },
  table => [
    index('idx_user_cards_user_id').on(table.userId),
    index('idx_user_cards_user_deleted_at')
      .on(table.userDeletedAt)
      .where(sql`${table.userDeletedAt} IS NULL`),
  ],
);

// Because the previous user cards schema named as `cards`,
// so we need to export the `cards` to keep the backward compatibility
export const cards = userCards;

export const userCardsRelations = relations(cards, ({ one, many }) => ({
  user: one(users, {
    fields: [cards.userId],
    references: [users.id],
  }),
  blacklistCards: many(blacklistCards),
}));

export const insertUserCardsSchema = createInsertSchema(cards);
export const selectUserCardsSchema = createSelectSchema(cards);

export type UserCard = typeof cards.$inferSelect;
export type NewUserCard = typeof cards.$inferInsert;

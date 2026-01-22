import { relations, sql } from 'drizzle-orm';
import { index, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { userCards } from './user-card.schema';

export const blacklistCards = pgTable(
  'blacklist_cards',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    cardId: uuid('card_id').references(() => userCards.id),
    adminDisabledAt: timestamp('admin_disabled_at', { withTimezone: true }).default(sql`null`),
    deletedAt: timestamp('deleted_at', { withTimezone: true }).default(sql`null`),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [index('idx_blacklist_cards_card_id').on(table.cardId)],
);

export const blacklistCardsRelations = relations(blacklistCards, ({ one }) => ({
  card: one(userCards, {
    fields: [blacklistCards.cardId],
    references: [userCards.id],
  }),
}));

export const insertBlacklistCardSchema = createInsertSchema(blacklistCards);
export const selectBlacklistCardSchema = createSelectSchema(blacklistCards);

export type BlacklistCard = typeof blacklistCards.$inferSelect;
export type NewBlacklistCard = typeof blacklistCards.$inferInsert;

import { relations } from 'drizzle-orm';
import { index, integer, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadHomecards } from './homecards.schema';

export const payloadHomecardsButtons = payloadCmsSchema.table(
  'homecards_buttons',
  {
    order: integer('_order').notNull(),
    parentId: uuid('_parent_id').notNull(),
    id: varchar('id'),
    text: varchar('text'),
    link: varchar('link'),
  },
  table => [
    index('homecards_buttons_order_idx').on(table.order),
    index('homecards_buttons_parent_id_idx').on(table.parentId),
  ],
);

export const payloadHomecardsButtonsRelations = relations(payloadHomecardsButtons, ({ one }) => ({
  parent: one(payloadHomecards, {
    fields: [payloadHomecardsButtons.parentId],
    references: [payloadHomecards.id],
  }),
}));

export const insertPayloadHomecardsButtonsSchema = createInsertSchema(payloadHomecardsButtons);
export const selectPayloadHomecardsButtonsSchema = createSelectSchema(payloadHomecardsButtons);

export type PayloadHomecardsButtons = typeof payloadHomecardsButtons.$inferSelect;
export type NewPayloadHomecardsButtons = typeof payloadHomecardsButtons.$inferInsert;

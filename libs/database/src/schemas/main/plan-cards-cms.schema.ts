import { index, jsonb, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { memberships } from './memberships.schema';

// plan_cards_cms table
export const planCardsCms = pgTable(
  'plan_cards_cms',
  {
    id: uuid('id').primaryKey(),
    cardType: varchar('card_type', { length: 255 }),
    effectiveDate: timestamp('effective_date', { withTimezone: true }).notNull(),
    content: jsonb('content').$type<{
      shortName: string;
      longName: string;
      diagonalBanner: string;
      seatsLeftText: string;
      planLineItem: string;
      otifLineItem: string;
      fineText: string;
      highlights: Array<{
        highlightText: string;
        showCheckmarkIcon: boolean;
      }>;
    }>(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    membershipId: uuid('membership_id').references(() => memberships.id),
  },
  table => [index('plan_cards_cms_effective_date_idx').on(table.effectiveDate)],
);

export const insertPlanCardsCmsSchema = createInsertSchema(planCardsCms);
export const selectPlanCardsCmsSchema = createSelectSchema(planCardsCms);

export type PlanCardsCms = typeof planCardsCms.$inferSelect;
export type NewPlanCardsCms = typeof planCardsCms.$inferInsert;

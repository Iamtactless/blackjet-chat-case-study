import { index, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

export const industries = pgTable(
  'industries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    industry: varchar('industry', { length: 255 }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [index('industry_idx').on(table.industry)],
);

export const insertIndustrySchema = createInsertSchema(industries);
export const selectIndustrySchema = createSelectSchema(industries);

export type Industry = typeof industries.$inferSelect;
export type NewIndustry = typeof industries.$inferInsert;

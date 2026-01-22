import { index, pgEnum, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

export const shortcodeTypeEnum = pgEnum('shortcode_type', ['static', 'dynamic']);

export const shortcodes = pgTable(
  'shortcodes',
  {
    id: uuid('id').primaryKey(),
    /**
     * The placeholder text as it appears in templates,
     * e.g. "OTIF Price" or "D Price".
     */
    name: varchar('name').notNull().unique(),
    type: shortcodeTypeEnum('type').notNull().default('dynamic'),
    query: text('query').notNull(),
    description: text('description'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  table => [index('shortcodes_name_idx').on(table.name)],
);

export const insertShortcodeSchema = createInsertSchema(shortcodes);
export const selectShortcodeSchema = createSelectSchema(shortcodes);

export type Shortcode = typeof shortcodes.$inferSelect;
export type NewShortcode = typeof shortcodes.$inferInsert;

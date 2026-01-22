import { boolean, index, integer, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

export const chatFileValidations = pgTable(
  'chat_file_validations',
  {
    id: uuid('id').primaryKey(),
    fileExtension: varchar('file_extension').notNull().unique(),
    mimeType: varchar('mime_type').notNull(),
    maxSizeMb: integer('max_size_mb').default(25),
    isAllowed: boolean('is_allowed').default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [
    index('idx_chat_file_validations_file_extension').on(table.fileExtension),
    index('idx_chat_file_validations_is_allowed').on(table.isAllowed),
  ],
);

export const insertChatFileValidationSchema = createInsertSchema(chatFileValidations);
export const selectChatFileValidationSchema = createSelectSchema(chatFileValidations);

export type ChatFileValidation = typeof chatFileValidations.$inferSelect;
export type NewChatFileValidation = typeof chatFileValidations.$inferInsert;

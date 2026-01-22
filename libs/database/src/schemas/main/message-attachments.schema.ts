import { relations } from 'drizzle-orm';
import { index, pgEnum, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { messages } from './messages.schema';
import { s3Files } from './s3-files.schema';

export const uploadStatusEnum = pgEnum('upload_status', ['PENDING', 'UPLOADED', 'FAILED']);

export const messageAttachments = pgTable(
  'message_attachments',
  {
    id: uuid('id').primaryKey(),
    messageId: uuid('message_id')
      .notNull()
      .references(() => messages.id, { onDelete: 'cascade' }),
    s3FileId: uuid('s3_file_id')
      .notNull()
      .references(() => s3Files.id),
    thumbnailS3FileId: uuid('thumbnail_s3_file_id').references(() => s3Files.id),
    uploadStatus: uploadStatusEnum('upload_status').default('PENDING'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  table => [index('idx_message_attachments_message_id').on(table.messageId)],
);

export const messageAttachmentsRelations = relations(messageAttachments, ({ one }) => ({
  message: one(messages, {
    fields: [messageAttachments.messageId],
    references: [messages.id],
  }),
  s3File: one(s3Files, {
    fields: [messageAttachments.s3FileId],
    references: [s3Files.id],
  }),
  thumbnailS3File: one(s3Files, {
    fields: [messageAttachments.thumbnailS3FileId],
    references: [s3Files.id],
  }),
}));

export const insertMessageAttachmentSchema = createInsertSchema(messageAttachments);
export const selectMessageAttachmentSchema = createSelectSchema(messageAttachments);

export type MessageAttachment = typeof messageAttachments.$inferSelect;
export type NewMessageAttachment = typeof messageAttachments.$inferInsert;

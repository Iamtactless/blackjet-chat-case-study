import { relations } from 'drizzle-orm';
import { index, jsonb, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { admins } from './admins.schema';
import { users } from './user.schema';

export const s3Files = pgTable(
  's3_files',
  {
    id: uuid('id').primaryKey(),
    originalFilename: varchar('original_filename').notNull(),
    s3Key: varchar('s3_key').notNull(),
    bucketName: varchar('bucket_name').notNull(),
    s3VersionId: varchar('s3_version_id'),
    contentType: varchar('content_type'),
    sizeBytes: varchar('size_bytes'),
    publicUrl: varchar('public_url'),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    metadata: jsonb('metadata').$type<Record<string, any>>().default({}),
    uploadedByUser: uuid('uploaded_by_user').references(() => users.id),
    uploadedByAdmin: uuid('uploaded_by_admin').references(() => admins.id),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [
    index('idx_s3_files_uploaded_by_user').on(table.uploadedByUser),
    index('idx_s3_files_uploaded_by_admin').on(table.uploadedByAdmin),
    index('idx_s3_files_s3_key').on(table.s3Key),
    index('idx_s3_files_bucket_name').on(table.bucketName),
    index('idx_s3_files_content_type').on(table.contentType),
  ],
);

export const s3FilesRelations = relations(s3Files, ({ one }) => ({
  uploadedByUser: one(users, {
    fields: [s3Files.uploadedByUser],
    references: [users.id],
  }),
  uploadedByAdmin: one(admins, {
    fields: [s3Files.uploadedByAdmin],
    references: [admins.id],
  }),
}));

export const s3FilesInsertSchema = createInsertSchema(s3Files);
export const s3FilesSelectSchema = createSelectSchema(s3Files);

export type S3File = typeof s3Files.$inferSelect;
export type NewS3File = typeof s3Files.$inferInsert;

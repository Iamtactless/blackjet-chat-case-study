import { relations } from 'drizzle-orm';
import { index, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { s3Files } from './s3-files.schema';
import { users } from './user.schema';

export const userProfilePictures = pgTable(
  'user_profile_picture',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id),
    profilePicUrl: varchar('profile_pic_url', { length: 255 }),
    profilePicFileId: uuid('profile_pic_file_id').references(() => s3Files.id),
    originalProfilePicFileId: uuid('original_profile_pic_file_id').references(() => s3Files.id),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  table => [index('user_profile_picture_user_id_idx').on(table.userId)],
);

export const userProfilePicturesRelations = relations(userProfilePictures, ({ one }) => ({
  user: one(users, {
    fields: [userProfilePictures.userId],
    references: [users.id],
  }),
  profilePicFile: one(s3Files, {
    fields: [userProfilePictures.profilePicFileId],
    references: [s3Files.id],
  }),
}));

export const insertUserProfilePictureSchema = createInsertSchema(userProfilePictures);
export const selectUserProfilePictureSchema = createSelectSchema(userProfilePictures);

export type UserProfilePicture = typeof userProfilePictures.$inferSelect;
export type NewUserProfilePicture = typeof userProfilePictures.$inferInsert;

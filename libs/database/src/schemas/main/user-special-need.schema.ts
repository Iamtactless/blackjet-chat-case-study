import { relations } from 'drizzle-orm';
import { boolean, date, index, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { s3Files } from './s3-files.schema';
import { users } from './user.schema';

export const userSpecialNeeds = pgTable(
  'user_special_needs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    blind: boolean('blind').default(false),
    deaf: boolean('deaf').default(false),
    developmentIntellectualDisability: boolean('development_intellectual_disability').default(
      false,
    ),
    lapHeldInfantUnderAgeThreshold: boolean('lap_held_infant_under_age_threshold').default(false),
    pregnantLessThanThresholdWeeks: boolean('pregnant_less_than_threshold_weeks').default(false),
    pregnantMoreThanThresholdWeeks: boolean('pregnant_more_than_threshold_weeks').default(false),
    capableOfBriefWalks: boolean('capable_of_brief_walks').default(false),
    reducedMobilityDetails: text('reduced_mobility_details'),
    medicalConditionsDetails: text('medical_conditions_details'),
    othersDetails: text('others_details'),
    nameOfInfant: varchar('name_of_infant', { length: 255 }),
    birthdayOfInfant: date('birthday_of_infant'),
    infantAgeProofUrl: varchar('infant_age_proof_url', { length: 255 }),
    infantAgeProofFileId: uuid('infant_age_proof_file_id').references(() => s3Files.id),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  table => [
    index('user_special_needs_user_id_idx').on(table.userId),
    index('user_special_needs_deleted_at_idx').on(table.deletedAt),
  ],
);

export const userSpecialNeedsRelations = relations(userSpecialNeeds, ({ one }) => ({
  user: one(users, {
    fields: [userSpecialNeeds.userId],
    references: [users.id],
  }),
  ageProofFile: one(s3Files, {
    fields: [userSpecialNeeds.infantAgeProofFileId],
    references: [s3Files.id],
  }),
}));

export const insertUserSpecialNeedSchema = createInsertSchema(userSpecialNeeds);
export const selectUserSpecialNeedSchema = createSelectSchema(userSpecialNeeds);

export type UserSpecialNeed = typeof userSpecialNeeds.$inferSelect;
export type NewUserSpecialNeed = typeof userSpecialNeeds.$inferInsert;

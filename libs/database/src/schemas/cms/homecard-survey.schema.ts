import { relations, sql } from 'drizzle-orm';
import { boolean, index, pgEnum, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadHomecardSurveyMultipleSelectOptions } from './homecard-survey-multiple-select-options.schema';
import { payloadHomecardSurveySingleSelectOptions } from './homecard-survey-single-select-options.schema';
import { payloadLockedDocumentsRels } from './payload-locked-documents-rels.schema';

export const surveyTypeEnum = pgEnum('homecard_survey_survey_type', ['single', 'multiple']);

export const payloadHomecardSurvey = payloadCmsSchema.table(
  'homecard_survey',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    surveyType: surveyTypeEnum('survey_type').notNull().default('single'),
    allowOther: boolean('allow_other').default(false),
    otherLabel: varchar('other_label').default('Other'),
    otherPlaceholder: varchar('other_placeholder').default('Please specify...'),
    isRequired: boolean('is_required').default(true),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    surveyQuestion: varchar('survey_question').notNull(),
    appearDate: timestamp('appear_date', { withTimezone: true }).notNull(),
    disappearDate: timestamp('disappear_date', { withTimezone: true }),
  },
  table => [
    index('homecard_survey_created_at_idx').on(table.createdAt),
    index('homecard_survey_updated_at_idx').on(table.updatedAt),
  ],
);

export const payloadHomecardSurveyRelations = relations(payloadHomecardSurvey, ({ one, many }) => ({
  payloadHomecardSurveyMultipleSelectOptions: many(payloadHomecardSurveyMultipleSelectOptions),
  payloadHomecardSurveySingleSelectOptions: many(payloadHomecardSurveySingleSelectOptions),
  payloadLockedDocumentsRels: many(payloadLockedDocumentsRels),
}));

export const insertPayloadHomecardSurveySchema = createInsertSchema(payloadHomecardSurvey);
export const selectPayloadHomecardSurveySchema = createSelectSchema(payloadHomecardSurvey);

export type PayloadHomecardSurvey = typeof payloadHomecardSurvey.$inferSelect;
export type NewPayloadHomecardSurvey = typeof payloadHomecardSurvey.$inferInsert;

import { relations } from 'drizzle-orm';
import { boolean, index, integer, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadHomecardSurvey } from './homecard-survey.schema';

export const payloadHomecardSurveyMultipleSelectOptions = payloadCmsSchema.table(
  'homecard_survey_multiple_select_options',
  {
    order: integer('_order').notNull(),
    parentId: uuid('_parent_id').notNull(),
    id: varchar('id'),
    label: varchar('label'),
    value: varchar('value'),
    isDefault: boolean('is_default').default(false),
  },
  table => [
    index('homecard_survey_multiple_select_options_order_idx').on(table.order),
    index('homecard_survey_multiple_select_options_parent_id_idx').on(table.parentId),
  ],
);

export const payloadHomecardSurveyMultipleSelectOptionsRelations = relations(
  payloadHomecardSurveyMultipleSelectOptions,
  ({ one, many }) => ({
    parent: one(payloadHomecardSurvey, {
      fields: [payloadHomecardSurveyMultipleSelectOptions.parentId],
      references: [payloadHomecardSurvey.id],
    }),
  }),
);

export const insertPayloadHomecardSurveyMultipleSelectOptionsSchema = createInsertSchema(
  payloadHomecardSurveyMultipleSelectOptions,
);
export const selectPayloadHomecardSurveyMultipleSelectOptionsSchema = createSelectSchema(
  payloadHomecardSurveyMultipleSelectOptions,
);

export type PayloadHomecardSurveyMultipleSelectOptions =
  typeof payloadHomecardSurveyMultipleSelectOptions.$inferSelect;
export type NewPayloadHomecardSurveyMultipleSelectOptions =
  typeof payloadHomecardSurveyMultipleSelectOptions.$inferInsert;

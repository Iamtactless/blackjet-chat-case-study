import { relations } from 'drizzle-orm';
import { boolean, index, integer, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadHomecardSurvey } from './homecard-survey.schema';

export const payloadHomecardSurveyCheckboxOptions = payloadCmsSchema.table(
  'homecard_survey_checkbox_options',
  {
    order: integer('_order').notNull(),
    parentId: uuid('_parent_id').notNull(),
    id: varchar('id'),
    label: varchar('label'),
    value: varchar('value'),
    isDefault: boolean('is_default').default(false),
  },
  table => [
    index('homecard_survey_checkbox_options_order_idx').on(table.order),
    index('homecard_survey_checkbox_options_parent_id_idx').on(table.parentId),
  ],
);

export const payloadHomecardSurveyCheckboxOptionsRelations = relations(
  payloadHomecardSurveyCheckboxOptions,
  ({ one }) => ({
    parent: one(payloadHomecardSurvey, {
      fields: [payloadHomecardSurveyCheckboxOptions.parentId],
      references: [payloadHomecardSurvey.id],
    }),
  }),
);

export const insertPayloadHomecardSurveyCheckboxOptionsSchema = createInsertSchema(
  payloadHomecardSurveyCheckboxOptions,
);
export const selectPayloadHomecardSurveyCheckboxOptionsSchema = createSelectSchema(
  payloadHomecardSurveyCheckboxOptions,
);

export type PayloadHomecardSurveyCheckboxOptions =
  typeof payloadHomecardSurveyCheckboxOptions.$inferSelect;
export type NewPayloadHomecardSurveyCheckboxOptions =
  typeof payloadHomecardSurveyCheckboxOptions.$inferInsert;

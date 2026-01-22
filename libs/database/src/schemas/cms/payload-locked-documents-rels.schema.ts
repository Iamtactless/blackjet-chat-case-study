import { relations, sql } from 'drizzle-orm';
import { index, integer, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadFaqCategories } from './faq-categories.schema';
import { payloadFaqs } from './faqs.schema';
import { payloadFeatureBox } from './feature-box.schema';
import { payloadHomecardCategory } from './homecard-category.schema';
import { payloadHomecardSurvey } from './homecard-survey.schema';
import { payloadHomecardsAnnouncements } from './homecards-announcements.schema';
import { payloadHomecardsMessages } from './homecards-messages.schema';
import { payloadHomecardsSpecialSale } from './homecards-special-sale.schema';
import { payloadHomecards } from './homecards.schema';
import { payloadHomepageFooter } from './homepage-footer.schema';
import { payloadHomepageHeader } from './homepage-header.schema';
import { payloadHomepageSection } from './homepage-section.schema';
import { payloadInAppText } from './in-app-text.schema';
import { payloadLegals } from './legals.schema';
import { payloadMedia } from './media.schema';
import { payloadLockedDocuments } from './payload-locked-documents.schema';
import { payloadTooltips } from './tooltips.schema';
import { payloadTransactionIcon } from './transaction-icon.schema';
import { payloadUsers } from './users.schema';

export const payloadLockedDocumentsRels = payloadCmsSchema.table(
  'payload_locked_documents_rels',
  {
    id: integer('id').default(
      sql`nextval('payload_cms.payload_locked_documents_rels_id_seq'::regclass)`,
    ),
    order: integer('order'),
    parentId: uuid('parent_id').notNull(),
    path: varchar('path').notNull(),
    usersId: uuid('users_id'),
    mediaId: uuid('media_id'),
    homepageSectionId: uuid('homepage_section_id'),
    homepageHeaderId: uuid('homepage_header_id'),
    homepageFooterId: uuid('homepage_footer_id'),
    homecardCategoryId: uuid('homecard_category_id'),
    homecardsId: uuid('homecards_id'),
    homecardSurveyId: uuid('homecard_survey_id'),
    tooltipsId: uuid('tooltips_id'),
    legalsId: uuid('legals_id'),
    faqCategoriesId: uuid('faq_categories_id'),
    faqsId: uuid('faqs_id'),
    inAppTextId: uuid('in_app_text_id'),
    transactionIconId: uuid('transaction_icon_id'),
    homecardsMessagesId: uuid('homecards_messages_id'),
    homecardsAnnouncementsId: uuid('homecards_announcements_id'),
    homecardsSpecialSaleId: uuid('homecards_special_sale_id'),
    featureBoxId: uuid('feature_box_id'),
  },
  table => [
    index('payload_locked_documents_rels_homecard_category_id_idx').on(table.homecardCategoryId),
    index('payload_locked_documents_rels_homecard_survey_id_idx').on(table.homecardSurveyId),
    index('payload_locked_documents_rels_homecards_id_idx').on(table.homecardsId),
    index('payload_locked_documents_rels_homepage_footer_id_idx').on(table.homepageFooterId),
    index('payload_locked_documents_rels_homepage_header_id_idx').on(table.homepageHeaderId),
    index('payload_locked_documents_rels_homepage_section_id_idx').on(table.homepageSectionId),
    index('payload_locked_documents_rels_media_id_idx').on(table.mediaId),
    index('payload_locked_documents_rels_order_idx').on(table.order),
    index('payload_locked_documents_rels_parent_idx').on(table.parentId),
    index('payload_locked_documents_rels_path_idx').on(table.path),
    index('payload_locked_documents_rels_tooltips_id_idx').on(table.tooltipsId),
    index('payload_locked_documents_rels_users_id_idx').on(table.usersId),
    index('payload_locked_documents_rels_legals_id_idx').on(table.legalsId),
    index('payload_locked_documents_rels_faq_categories_id_idx').on(table.faqCategoriesId),
    index('payload_locked_documents_rels_faqs_id_idx').on(table.faqsId),
    index('payload_locked_documents_rels_in_app_text_id_idx').on(table.inAppTextId),
    index('payload_locked_documents_rels_transaction_icon_id_idx').on(table.transactionIconId),
    index('payload_locked_documents_rels_homecards_messages_id_idx').on(table.homecardsMessagesId),
    index('payload_locked_documents_rels_homecards_announcements_id_idx').on(
      table.homecardsAnnouncementsId,
    ),
    index('payload_locked_documents_rels_homecards_special_sale_id_idx').on(
      table.homecardsSpecialSaleId,
    ),
    index('payload_locked_documents_rels_feature_box_id_idx').on(table.featureBoxId),
  ],
);

export const payloadLockedDocumentsRelsRelations = relations(
  payloadLockedDocumentsRels,
  ({ one, many }) => ({
    faqCategories: one(payloadFaqCategories, {
      fields: [payloadLockedDocumentsRels.faqCategoriesId],
      references: [payloadFaqCategories.id],
    }),
    faqs: one(payloadFaqs, {
      fields: [payloadLockedDocumentsRels.faqsId],
      references: [payloadFaqs.id],
    }),
    featureBox: one(payloadFeatureBox, {
      fields: [payloadLockedDocumentsRels.featureBoxId],
      references: [payloadFeatureBox.id],
    }),
    homecardCategory: one(payloadHomecardCategory, {
      fields: [payloadLockedDocumentsRels.homecardCategoryId],
      references: [payloadHomecardCategory.id],
    }),
    homecardSurvey: one(payloadHomecardSurvey, {
      fields: [payloadLockedDocumentsRels.homecardSurveyId],
      references: [payloadHomecardSurvey.id],
    }),
    homecardsAnnouncements: one(payloadHomecardsAnnouncements, {
      fields: [payloadLockedDocumentsRels.homecardsAnnouncementsId],
      references: [payloadHomecardsAnnouncements.id],
    }),
    homecards: one(payloadHomecards, {
      fields: [payloadLockedDocumentsRels.homecardsId],
      references: [payloadHomecards.id],
    }),
    homecardsMessages: one(payloadHomecardsMessages, {
      fields: [payloadLockedDocumentsRels.homecardsMessagesId],
      references: [payloadHomecardsMessages.id],
    }),
    homecardsSpecialSale: one(payloadHomecardsSpecialSale, {
      fields: [payloadLockedDocumentsRels.homecardsSpecialSaleId],
      references: [payloadHomecardsSpecialSale.id],
    }),
    homepageFooter: one(payloadHomepageFooter, {
      fields: [payloadLockedDocumentsRels.homepageFooterId],
      references: [payloadHomepageFooter.id],
    }),
    homepageHeader: one(payloadHomepageHeader, {
      fields: [payloadLockedDocumentsRels.homepageHeaderId],
      references: [payloadHomepageHeader.id],
    }),
    homepageSection: one(payloadHomepageSection, {
      fields: [payloadLockedDocumentsRels.homepageSectionId],
      references: [payloadHomepageSection.id],
    }),
    inAppText: one(payloadInAppText, {
      fields: [payloadLockedDocumentsRels.inAppTextId],
      references: [payloadInAppText.id],
    }),
    legals: one(payloadLegals, {
      fields: [payloadLockedDocumentsRels.legalsId],
      references: [payloadLegals.id],
    }),
    media: one(payloadMedia, {
      fields: [payloadLockedDocumentsRels.mediaId],
      references: [payloadMedia.id],
    }),
    parent: one(payloadLockedDocuments, {
      fields: [payloadLockedDocumentsRels.parentId],
      references: [payloadLockedDocuments.id],
    }),
    tooltips: one(payloadTooltips, {
      fields: [payloadLockedDocumentsRels.tooltipsId],
      references: [payloadTooltips.id],
    }),
    transactionIcon: one(payloadTransactionIcon, {
      fields: [payloadLockedDocumentsRels.transactionIconId],
      references: [payloadTransactionIcon.id],
    }),
    users: one(payloadUsers, {
      fields: [payloadLockedDocumentsRels.usersId],
      references: [payloadUsers.id],
    }),
  }),
);

export const insertPayloadLockedDocumentsRelsSchema = createInsertSchema(
  payloadLockedDocumentsRels,
);
export const selectPayloadLockedDocumentsRelsSchema = createSelectSchema(
  payloadLockedDocumentsRels,
);

export type PayloadLockedDocumentsRels = typeof payloadLockedDocumentsRels.$inferSelect;
export type NewPayloadLockedDocumentsRels = typeof payloadLockedDocumentsRels.$inferInsert;

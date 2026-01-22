import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  date,
  index,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { hellozaiCustomers } from './hellozai-customer.schema';
import { messageReadReceipts } from './message-read-receipts.schema';
import { messages } from './messages.schema';
import { newReturningUsers } from './new-returning-user.schema';
import { personBookingUnits } from './person-booking-units.schema';
import { petBookingUnits } from './pet-booking-units.schema';
import { sessionParticipants } from './session-participants.schema';
import { sessions } from './sessions.schema';
import { cards } from './user-card.schema';
import { userIncomes } from './user-income.schema';
import { userIndustries } from './user-industry.schema';
import { userInventories } from './user-inventory.schema';
import { userInvoiceEmails } from './user-invoice-email.schema';
import { userLegalAgreements } from './user-legal-agreements.schema';
import { userLoggedInformation } from './user-logged-information.schema';
import { userMemberships } from './user-membership.schema';
import { userOnboardingProgress } from './user-onboarding-progress.schema';
import { userOtp } from './user-otp.schema';
import { userPets } from './user-pet.schema';
import { userPreferences } from './user-preference.schema';
import { userProfessionsData } from './user-profession.schema';
import { userProfilePictures } from './user-profile-picture.schema';
import { userSpecialNeeds } from './user-special-need.schema';
import { userVerifications } from './user-verification.schema';

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    fullLegalName: varchar('full_legal_name', { length: 255 }),
    preferredName: varchar('preferred_name', { length: 255 }),
    firstName: varchar('first_name', { length: 255 }),
    middleName: varchar('middle_name', { length: 255 }),
    lastName: varchar('last_name', { length: 255 }),
    gender: varchar('gender', { length: 255 }),
    email: varchar('email', { length: 255 }),
    phone: varchar('phone', { length: 255 }),
    birthday: date('birthday'),
    isEmailVerified: boolean('is_email_verified').default(false),
    isPhoneVerified: boolean('is_phone_verified').default(false),
    onboardingToken: varchar('onboarding_token', { length: 255 }),
    isFirstTimer: boolean('is_first_timer').default(false),
    accountClosedAt: timestamp('account_closed_at', { withTimezone: true }),
    adminDisabledAt: timestamp('admin_disabled_at', { withTimezone: true }),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [
    uniqueIndex('email_idx')
      .on(table.email)
      .where(sql`${table.deletedAt} IS NULL`),
    uniqueIndex('phone_idx')
      .on(table.phone)
      .where(sql`${table.deletedAt} IS NULL`),
    index('admin_disabled_idx')
      .on(table.adminDisabledAt)
      .where(sql`${table.adminDisabledAt} IS NULL`),
  ],
);

export const usersRelations = relations(users, ({ many, one }) => ({
  cards: many(cards),
  hellozaiCustomers: many(hellozaiCustomers),
  newReturningUsers: many(newReturningUsers),
  incomes: many(userIncomes),
  industries: many(userIndustries),
  inventories: many(userInventories),
  loggedInformation: many(userLoggedInformation),
  memberships: many(userMemberships),
  onboardingProgress: many(userOnboardingProgress),
  otps: many(userOtp),
  pets: many(userPets),
  professions: many(userProfessionsData),
  profilePictures: many(userProfilePictures),
  specialNeeds: many(userSpecialNeeds),
  verifications: many(userVerifications),
  personBookingUnits: many(personBookingUnits),
  petBookingUnits: many(petBookingUnits),
  legalAgreements: many(userLegalAgreements),
  invoiceEmails: many(userInvoiceEmails),
  preference: one(userPreferences),
  chatSessions: many(sessions),
  chatSessionParticipants: many(sessionParticipants),
  chatMessages: many(messages),
  chatMessageReadReceipts: many(messageReadReceipts),
}));

export const insertUserSchema = createInsertSchema(users);
export const selectUserSchema = createSelectSchema(users);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

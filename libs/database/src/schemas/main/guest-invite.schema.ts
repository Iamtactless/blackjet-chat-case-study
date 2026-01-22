import { relations } from 'drizzle-orm';
import { index, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { bookings } from './booking.schema';
import { users } from './user.schema';

export const guestInvites = pgTable(
  'guest_invites',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    guestUserId: uuid('guest_user_id')
      .references(() => users.id)
      .notNull(),
    bookingId: uuid('booking_id')
      .references(() => bookings.id)
      .notNull(),
    inviteUrl: varchar('invite_url'),
    urlRedeemedAt: timestamp('url_redeemed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [
    index('guest_invites_url_redeemed_at_index').on(table.urlRedeemedAt),
    index('guest_invites_guest_user_booking_index').on(table.guestUserId, table.bookingId),
  ],
);

export const guestInvitesRelations = relations(guestInvites, ({ one }) => ({
  guestUser: one(users, {
    fields: [guestInvites.guestUserId],
    references: [users.id],
  }),
  booking: one(bookings, {
    fields: [guestInvites.bookingId],
    references: [bookings.id],
  }),
}));

export const insertGuestInviteSchema = createInsertSchema(guestInvites);
export const selectGuestInviteSchema = createSelectSchema(guestInvites);

export type GuestInvite = typeof guestInvites.$inferSelect;
export type NewGuestInvite = typeof guestInvites.$inferInsert;

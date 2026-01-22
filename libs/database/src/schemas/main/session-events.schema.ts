import { index, jsonb, pgEnum, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';

import { admins } from './admins.schema';
import { messages } from './messages.schema';
import { sessions } from './sessions.schema';
import { users } from './user.schema';

/**
 * Enum for all possible session event types
 */
export const sessionEventTypeEnum = pgEnum('session_event_type', [
  // Message events
  'TEXT', // Text message sent
  'ATTACHMENT', // Attachment message sent

  // User connection events
  'USER_JOIN', // User joins the session
  'USER_LEFT', // User leaves the session

  // Admin activity events
  'ADMIN_JOINED', // Admin joins the session
  'ADMIN_LEFT', // Admin leaves the session
  'ADDED_NEW_ADMIN', // New admin added to session

  // Session lifecycle events
  'END_CHAT_INITIATED', // Session end initiated
  'END_CHAT_CANCELED', // Session end canceled
  'END_CHAT_SESSION', // Session is ended

  // System events (for future extensibility)
  'SYSTEM_MESSAGE', // System-generated message
]);

/**
 * Session events table for tracking all activities within a chat session
 * Provides a unified timeline of messages and system events
 */
export const sessionEvents = pgTable(
  'session_events',
  {
    // Primary key
    id: uuid('id').primaryKey().defaultRandom(),

    // Session reference
    sessionId: uuid('session_id')
      .notNull()
      .references(() => sessions.id, { onDelete: 'cascade' }),

    // Event type
    eventType: sessionEventTypeEnum('event_type').notNull(),

    // Actor information (who performed the action)
    actorUserId: uuid('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
    actorAdminId: uuid('actor_admin_id').references(() => admins.id, { onDelete: 'set null' }),
    actorName: varchar('actor_name', { length: 255 }), // For public users or display names
    actorType: varchar('actor_type', { length: 50 }), // 'user', 'admin', 'system'

    // Target information (for admin assignments, user mentions, etc.)
    targetUserId: uuid('target_user_id').references(() => users.id, { onDelete: 'set null' }),
    targetAdminId: uuid('target_admin_id').references(() => admins.id, { onDelete: 'set null' }),
    targetName: varchar('target_name', { length: 255 }),
    targetType: varchar('target_type', { length: 50 }), // 'user', 'admin'

    // Message reference (for text/attachment events)
    messageId: uuid('message_id').references(() => messages.id, { onDelete: 'cascade' }),

    // Event-specific data (flexible JSON storage)
    eventData: jsonb('event_data').$type<{
      // For message events
      content?: string;
      messageType?: string;
      attachmentUrl?: string;
      attachmentName?: string;
      attachmentSize?: number;

      // For connection events
      connectionId?: string;
      ipAddress?: string;
      userAgent?: string;
      disconnectReason?: string;
      reconnectAttempt?: number;

      // For admin events
      assignedBy?: string;
      assignmentMethod?: 'manual' | 'automatic' | 'transfer';
      previousAdminId?: string;

      // For session end events
      endReason?: string;
      endedBy?: string;
      duration?: number;
      messageCount?: number;

      // Additional flexible fields
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      [key: string]: any;
    }>(),

    // Additional metadata for analytics and debugging
    metadata: jsonb('metadata').$type<{
      clientVersion?: string;
      platform?: string;
      location?: string;
      referrer?: string;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      [key: string]: any;
    }>(),

    // Timestamps
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  table => ({
    // Primary index for timeline queries (most common query pattern)
    timelineIdx: index('idx_session_events_timeline').on(
      table.sessionId,
      table.createdAt,
      table.eventType,
    ),

    // Index for session-specific queries
    sessionCreatedIdx: index('idx_session_events_session_created').on(
      table.sessionId,
      table.createdAt,
    ),

    // Index for filtering by event type
    eventTypeIdx: index('idx_session_events_type').on(table.eventType),

    // Indexes for actor queries
    actorAdminIdx: index('idx_session_events_actor_admin').on(table.actorAdminId),
    actorUserIdx: index('idx_session_events_actor_user').on(table.actorUserId),

    // Index for message-event relationships
    messageIdx: index('idx_session_events_message').on(table.messageId),

    // Composite index for admin activity tracking
    adminActivityIdx: index('idx_session_events_admin_activity').on(
      table.actorAdminId,
      table.createdAt,
    ),

    // Index for target queries (for finding events about specific users/admins)
    targetAdminIdx: index('idx_session_events_target_admin').on(table.targetAdminId),
    targetUserIdx: index('idx_session_events_target_user').on(table.targetUserId),
  }),
);

// Type exports for TypeScript
export type SessionEvent = typeof sessionEvents.$inferSelect;
export type NewSessionEvent = typeof sessionEvents.$inferInsert;
export type SessionEventType = (typeof sessionEventTypeEnum.enumValues)[number];

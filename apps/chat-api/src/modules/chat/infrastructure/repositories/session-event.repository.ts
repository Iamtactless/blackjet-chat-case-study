import {
  aliasedTable,
  and,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  lte,
  MainDrizzleTransactionScope,
  ne,
  notInArray,
  or,
  SQL,
  sql,
} from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { SessionEvent } from '../../domain/entities/session-event.entity';
import {
  SESSION_EVENT_TYPE,
  SessionEventType,
} from '../../domain/constants/chat.constants';
import { TimelineRow } from '../../domain/types/admin-chat-history.type';

import { DatabaseService } from '~/shared/infrastructure/database/database.service';

const MESSAGE_EVENT_TYPES = [
  SESSION_EVENT_TYPE.TEXT,
  SESSION_EVENT_TYPE.ATTACHMENT,
];

@Injectable()
export class SessionEventRepository {
  private readonly logger = new Logger(SessionEventRepository.name);

  constructor(private readonly db: DatabaseService) {}

  async create(
    input: SessionEvent,
    tx?: MainDrizzleTransactionScope,
  ): Promise<SessionEvent> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const [event] = await db
        .insert(schema.sessionEvents)
        .values(input)
        .returning();

      this.logger.info('Session event created', {
        eventId: event.id,
        sessionId: event.sessionId,
        eventType: event.eventType,
      });

      return SessionEvent.fromDb(event);
    } catch (error) {
      this.logger.error('Failed to create session event', { error });
      throw error;
    }
  }

  async bulkCreate(
    inputs: SessionEvent[],
    tx?: MainDrizzleTransactionScope,
  ): Promise<SessionEvent[]> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const events = await db
        .insert(schema.sessionEvents)
        .values(inputs)
        .returning();

      return events.map((event) => SessionEvent.fromDb(event));
    } catch (error) {
      this.logger.error('Failed to bulk create session events', {
        error,
        count: inputs.length,
      });
      throw error;
    }
  }

  async deleteByEventType(
    sessionid: string,
    eventType: SessionEventType,
    tx?: MainDrizzleTransactionScope,
  ): Promise<void> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      await db
        .delete(schema.sessionEvents)
        .where(
          and(
            eq(schema.sessionEvents.sessionId, sessionid),
            eq(schema.sessionEvents.eventType, eventType),
          ),
        );

      this.logger.info('Session events deleted by event type', {
        sessionId: sessionid,
        eventType,
      });
    } catch (error) {
      this.logger.error('Failed to delete session events by event type', {
        sessionId: sessionid,
        eventType,
        error,
      });
      throw error;
    }
  }

  async findTimelineItems(
    sessionId: string,
    limit: number = 50,
    offset: number = 0,
  ): Promise<{
    items: Array<{
      id: string;
      itemType: 'message' | 'event';
      sessionId: string;
      messageType: string | null;
      content: string | null;
      senderId: string | null;
      senderType: string | null;
      status: string | null;
      deletedAt: Date | null;
      editedAt: Date | null;
      createdAt: Date;
      modifiedAt: Date;
      eventType: string | null;
      actorName: string | null;
    }>;
    total: number;
  }> {
    try {
      const db = this.db.mainDb;
      const schema = this.db.schema;

      // Get total count
      const [messageCount, eventCount] = await Promise.all([
        db
          .select({ count: sql<number>`COUNT(*)::int` })
          .from(schema.messages)
          .where(
            and(
              eq(schema.messages.sessionId, sessionId),
              isNull(schema.messages.deletedAt),
            ),
          ),
        db
          .select({ count: sql<number>`COUNT(*)::int` })
          .from(schema.sessionEvents)
          .where(
            and(
              eq(schema.sessionEvents.sessionId, sessionId),
              inArray(schema.sessionEvents.eventType, [
                'ADMIN_JOINED',
                'ADMIN_LEFT',
                'END_CHAT_INITIATED',
                'END_CHAT_CANCELED',
                'END_CHAT_SESSION',
              ]),
            ),
          ),
      ]);

      const total = (messageCount[0]?.count || 0) + (eventCount[0]?.count || 0);

      // Fetch messages separately
      const messages = await db
        .select({
          id: schema.messages.id,
          sessionId: schema.messages.sessionId,
          messageType: schema.messages.messageType,
          content: schema.messages.content,
          senderUserId: schema.messages.senderUserId,
          senderAdminId: schema.messages.senderAdminId,
          publicUserIdentifier: schema.messages.publicUserIdentifier,
          status: schema.messages.status,
          deletedAt: schema.messages.deletedAt,
          editedAt: schema.messages.editedAt,
          createdAt: schema.messages.createdAt,
        })
        .from(schema.messages)
        .where(
          and(
            eq(schema.messages.sessionId, sessionId),
            isNull(schema.messages.deletedAt),
          ),
        );

      // Fetch events separately
      const events = await db
        .select({
          id: schema.sessionEvents.id,
          sessionId: schema.sessionEvents.sessionId,
          eventType: schema.sessionEvents.eventType,
          actorUserId: schema.sessionEvents.actorUserId,
          actorAdminId: schema.sessionEvents.actorAdminId,
          actorType: schema.sessionEvents.actorType,
          actorName: schema.sessionEvents.actorName,
          createdAt: schema.sessionEvents.createdAt,
        })
        .from(schema.sessionEvents)
        .where(
          and(
            eq(schema.sessionEvents.sessionId, sessionId),
            inArray(schema.sessionEvents.eventType, [
              'ADMIN_JOINED',
              'ADMIN_LEFT',
              'END_CHAT_INITIATED',
              'END_CHAT_CANCELED',
              'END_CHAT_SESSION',
            ]),
          ),
        );

      // Combine and transform messages
      const messageItems = messages.map((m) => ({
        id: m.id,
        itemType: 'message' as const,
        sessionId: m.sessionId,
        messageType: m.messageType,
        content: m.content,
        senderId:
          (m.senderUserId || m.senderAdminId || m.publicUserIdentifier) ?? null,
        senderType: m.senderAdminId
          ? 'admin'
          : m.senderUserId
          ? 'user'
          : m.publicUserIdentifier
          ? 'public'
          : null,
        status: m.status,
        deletedAt: m.deletedAt,
        editedAt: m.editedAt,
        createdAt: m.createdAt!,
        modifiedAt: m.createdAt!,
        eventType: null,
        actorName: null,
      }));

      // Transform events
      const eventItems = events.map((e) => ({
        id: e.id,
        itemType: 'event' as const,
        sessionId: e.sessionId,
        messageType: null,
        content: null,
        senderId: (e.actorAdminId || e.actorUserId) ?? null,
        senderType: e.actorType,
        status: null,
        deletedAt: null,
        editedAt: null,
        createdAt: e.createdAt,
        modifiedAt: e.createdAt,
        eventType: e.eventType,
        actorName: e.actorName,
      }));

      // Combine and sort
      const allItems = [...messageItems, ...eventItems].sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
      );

      // Apply pagination
      const paginatedItems = allItems.slice(offset, offset + limit);

      this.logger.debug('Timeline items fetched', {
        sessionId,
        messagesCount: messages.length,
        eventsCount: events.length,
        totalItems: allItems.length,
        paginatedCount: paginatedItems.length,
        limit,
        offset,
      });

      return {
        items: paginatedItems,
        total,
      };
    } catch (error) {
      this.logger.error('Failed to find timeline items', {
        sessionId,
        limit,
        offset,
        error,
        errorMessage: error instanceof Error ? error.message : String(error),
        errorStack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  }

  // eslint-disable-next-line max-params-no-constructor/max-params-no-constructor
  async findAdminChatHistory(
    sessionId: string,
    adminId: string,
    cutoffTime: Date | null,
    limit: number,
    offset: number,
    tx?: MainDrizzleTransactionScope,
  ): Promise<TimelineRow[]> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const actorUser = aliasedTable(schema.users, 'actor_user');
      const actorAdmin = aliasedTable(schema.admins, 'actor_admin');
      const targetUser = aliasedTable(schema.users, 'target_user');
      const targetAdmin = aliasedTable(schema.admins, 'target_admin');

      const whereConditions: SQL[] = [
        eq(schema.sessionEvents.sessionId, sessionId),
        this.excludeDeletedMessagesCondition(),
      ].filter((c): c is SQL => c !== undefined);

      if (cutoffTime) {
        whereConditions.push(lte(schema.sessionEvents.createdAt, cutoffTime));
      }

      const rows = await db
        .select({
          // Event identifiers
          id: schema.sessionEvents.id,
          eventType: schema.sessionEvents.eventType,
          createdAt: schema.sessionEvents.createdAt,
          // Actor info
          actorUserId: schema.sessionEvents.actorUserId,
          actorAdminId: schema.sessionEvents.actorAdminId,
          actorName: schema.sessionEvents.actorName,
          actorType: schema.sessionEvents.actorType,
          // Actor details
          actorUserFirstName: actorUser.firstName,
          actorUserLastName: actorUser.lastName,
          actorUserPreferredName: actorUser.preferredName,
          actorAdminFirstName: actorAdmin.firstName,
          actorAdminLastName: actorAdmin.lastName,
          // Target info
          targetUserId: schema.sessionEvents.targetUserId,
          targetAdminId: schema.sessionEvents.targetAdminId,
          targetName: schema.sessionEvents.targetName,
          targetType: schema.sessionEvents.targetType,
          // Target details
          targetUserFirstName: targetUser.firstName,
          targetUserLastName: targetUser.lastName,
          targetUserPreferredName: targetUser.preferredName,
          targetAdminFirstName: targetAdmin.firstName,
          targetAdminLastName: targetAdmin.lastName,
          // Message fields
          messageId: schema.sessionEvents.messageId,
          messageContent: schema.messages.content,
          messageStatus: schema.messages.status,
          messageEditedAt: schema.messages.editedAt,
          // Event data
          eventData: schema.sessionEvents.eventData,
          metadata: schema.sessionEvents.metadata,
          // Read status calculation
          isRead: sql<boolean>`
            CASE
              WHEN ${schema.sessionEvents.messageId} IS NULL THEN true
              WHEN ${schema.messages.deletedAt} IS NOT NULL THEN true
              WHEN ${schema.messages.senderAdminId} IS NULL THEN true
              ELSE EXISTS (
                SELECT 1 FROM ${schema.messageReadReceipts} mrr
                WHERE mrr.message_id = ${schema.sessionEvents.messageId}
                  AND (
                    (
                      ${schema.sessions.createdByUserId} IS NOT NULL
                      AND mrr.user_id = ${schema.sessions.createdByUserId}
                    )
                    OR (
                      ${schema.sessions.publicUserIdentifier} IS NOT NULL
                      AND mrr.public_user_identifier = ${schema.sessions.publicUserIdentifier}
                    )
                  )
              )
            END
          `.as('is_read'),
        })
        .from(schema.sessionEvents)
        // Join session to get customer info (for isRead check)
        .innerJoin(
          schema.sessions,
          eq(schema.sessions.id, schema.sessionEvents.sessionId),
        )
        // Join message details
        .leftJoin(
          schema.messages,
          and(
            eq(schema.messages.id, schema.sessionEvents.messageId),
            isNull(schema.messages.deletedAt),
          ),
        )
        // Join actor user/admin
        .leftJoin(actorUser, eq(actorUser.id, schema.sessionEvents.actorUserId))
        .leftJoin(
          actorAdmin,
          eq(actorAdmin.id, schema.sessionEvents.actorAdminId),
        )
        // Join target user/admin
        .leftJoin(
          targetUser,
          eq(targetUser.id, schema.sessionEvents.targetUserId),
        )
        .leftJoin(
          targetAdmin,
          eq(targetAdmin.id, schema.sessionEvents.targetAdminId),
        )
        // Apply filters
        .where(and(...whereConditions))
        .orderBy(desc(schema.sessionEvents.createdAt))
        .limit(limit)
        .offset(offset);

      return rows as TimelineRow[];
    } catch (error) {
      this.logger.error('Failed to find admin chat history', {
        sessionId,
        adminId,
        cutoffTime,
        error,
      });
      throw error;
    }
  }

  async countTimeline(
    sessionId: string,
    cutoffTime: Date | null,
    tx?: MainDrizzleTransactionScope,
  ): Promise<number> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const whereConditions: SQL[] = [
        eq(schema.sessionEvents.sessionId, sessionId),
        this.excludeDeletedMessagesCondition(),
      ].filter((c): c is SQL => c !== undefined);
      if (cutoffTime) {
        whereConditions.push(lte(schema.sessionEvents.createdAt, cutoffTime));
      }

      const result = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(schema.sessionEvents)
        .leftJoin(
          schema.messages,
          and(
            eq(schema.messages.id, schema.sessionEvents.messageId),
            isNull(schema.messages.deletedAt),
          ),
        )
        .where(and(...whereConditions));

      return result[0]?.count ?? 0;
    } catch (error) {
      this.logger.error('Failed to count timeline events', {
        sessionId,
        cutoffTime,
        error,
      });
      throw error;
    }
  }

  async countUnread(
    sessionId: string,
    adminId: string,
    cutoffTime: Date | null,
    tx?: MainDrizzleTransactionScope,
  ): Promise<number> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const whereConditions: SQL[] = [
        eq(schema.sessionEvents.sessionId, sessionId),
        inArray(schema.sessionEvents.eventType, MESSAGE_EVENT_TYPES),
        isNull(schema.messages.deletedAt),
        // Not read receipts from this admin
        sql`NOT EXISTS (
          SELECT 1 FROM ${schema.messageReadReceipts}
          WHERE ${schema.messageReadReceipts.messageId} = ${schema.messages.id}
            AND ${schema.messageReadReceipts.adminId} = ${adminId}
        )`,
      ].filter((c): c is SQL => c !== undefined);

      const adminCondition = or(
        isNull(schema.messages.senderAdminId),
        ne(schema.messages.senderAdminId, adminId),
      );
      if (adminCondition) {
        whereConditions.push(adminCondition);
      }

      if (cutoffTime) {
        whereConditions.push(lte(schema.sessionEvents.createdAt, cutoffTime));
      }

      const result = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(schema.sessionEvents)
        .innerJoin(
          schema.messages,
          eq(schema.messages.id, schema.sessionEvents.messageId),
        )
        .where(and(...whereConditions));

      return result[0]?.count ?? 0;
    } catch (error) {
      this.logger.error('Failed to count unread messages', {
        sessionId,
        adminId,
        cutoffTime,
        error,
      });
      throw error;
    }
  }

  private excludeDeletedMessagesCondition(): SQL | undefined {
    const schema = this.db.schema;
    // Include rows that are NOT message events OR are message events where a message row exists (i.e. not deleted)
    return or(
      notInArray(schema.sessionEvents.eventType, MESSAGE_EVENT_TYPES),
      and(
        inArray(schema.sessionEvents.eventType, MESSAGE_EVENT_TYPES),
        isNotNull(schema.messages.id),
      ),
    );
  }
}

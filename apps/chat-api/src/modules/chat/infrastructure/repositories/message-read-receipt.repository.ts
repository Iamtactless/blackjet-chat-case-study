import { UserType } from '@blackjet/auth';
import {
  and,
  eq,
  exists,
  inArray,
  isNotNull,
  isNull,
  MainDrizzleTransactionScope,
  MainSchema,
  not,
  notExists,
  or,
  sql,
  SQL,
} from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { MessageReadReceipt } from '../../domain/entities/message-read-receipt.entity';

import { DatabaseService } from '~/shared/infrastructure/database/database.service';

const { messages, messageReadReceipts } = MainSchema;

@Injectable()
export class MessageReadReceiptRepository {
  private readonly logger = new Logger(MessageReadReceiptRepository.name);

  constructor(private readonly db: DatabaseService) {}

  async create(
    payload: MessageReadReceipt,
    userId: string,
    userType: UserType,
    tx?: MainDrizzleTransactionScope,
  ): Promise<MessageReadReceipt> {
    try {
      const db = tx ?? this.db.mainDb;

      const [result] = await db
        .insert(messageReadReceipts)
        .values(payload)
        .returning();

      this.logger.info('Message read receipt created successfully', {
        userId,
        userType,
        messageId: payload.messageId,
      });

      return MessageReadReceipt.fromDb(result);
    } catch (error) {
      this.logger.error('Failed to create message read receipt', {
        error,
        payload,
        userId,
        userType,
      });
      throw error;
    }
  }

  async update(
    payload: MessageReadReceipt,
    userId: string,
    userType: UserType,
    tx?: MainDrizzleTransactionScope,
  ): Promise<MessageReadReceipt> {
    try {
      const db = tx ?? this.db.mainDb;

      const [result] = await db
        .update(messageReadReceipts)
        .set(payload)
        .where(
          and(
            eq(messageReadReceipts.messageId, payload.messageId),
            ...this.userTypeConditions(userId, userType),
          ),
        )
        .returning();

      this.logger.info('Message read receipt updated successfully', {
        userId,
        userType,
        messageId: payload.messageId,
      });

      return MessageReadReceipt.fromDb(result);
    } catch (error) {
      this.logger.error('Failed to update message read receipt', {
        error,
        payload,
        userId,
        userType,
      });
      throw error;
    }
  }

  async upsert(
    payload: MessageReadReceipt,
    userId: string,
    userType: UserType,
    tx?: MainDrizzleTransactionScope,
  ): Promise<MessageReadReceipt> {
    try {
      const db = tx ?? this.db.mainDb;

      const existing = await db.query.messageReadReceipts.findFirst({
        where: and(
          eq(messageReadReceipts.messageId, payload.messageId),
          ...this.userTypeConditions(userId, userType),
        ),
      });
      if (existing) {
        this.logger.debug(
          'Message read receipt already exists, skipping insert',
          {
            userId,
            userType,
            messageId: payload.messageId,
          },
        );

        return MessageReadReceipt.fromDb(existing);
      }

      const result = await this.create(payload, userId, userType, tx);

      this.logger.info('Message read receipt upserted successfully', {
        userId,
        userType,
        messageId: payload.messageId,
      });

      return MessageReadReceipt.fromDb(result);
    } catch (error) {
      this.logger.error('Failed to upsert message read receipt', {
        error,
        payload,
        userId,
        userType,
      });
      throw error;
    }
  }

  async bulkUpsert(
    payloads: MessageReadReceipt[],
    userId: string,
    userType: UserType,
    tx?: MainDrizzleTransactionScope,
  ): Promise<string[]> {
    if (payloads.length === 0) {
      return [];
    }

    try {
      const db = tx ?? this.db.mainDb;

      this.logger.debug('Starting bulk upsert for message read receipts', {
        userId,
        userType,
        count: payloads.length,
        messageIds: payloads.map((p) => p.messageId),
      });

      const query = this.buildBulkUpsertQuery(payloads, userType);
      const results = await db.execute(query);

      this.logger.info('Bulk message read receipts created successfully', {
        userId,
        userType,
        count: results.rows.length,
      });

      return results.rows.map((r) => r.message_id as string);
    } catch (error) {
      this.logger.error('Failed to bulk upsert message read receipts', {
        error,
        userId,
        userType,
        payloadCount: payloads.length,
      });
      throw error;
    }
  }

  async markSessionMessagesAsRead(
    params: {
      sessionId: string;
      userId: string;
      userType: UserType;
      messageIds?: string[];
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<string[]> {
    const { sessionId, userId, userType, messageIds } = params;
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      this.logger.debug('Marking session messages as read', {
        sessionId,
        userId,
        userType,
        messageIds,
      });

      // Build base conditions for messages
      const messageConditions = [
        eq(schema.messages.sessionId, sessionId),
        messageIds && messageIds.length > 0
          ? inArray(schema.messages.id, messageIds)
          : undefined,
      ].filter(Boolean) as SQL<unknown>[];

      // Get message IDs that already have read receipts for this user
      const existingReceipts = await db
        .select({ messageId: schema.messageReadReceipts.messageId })
        .from(schema.messageReadReceipts)
        .innerJoin(
          schema.messages,
          eq(schema.messages.id, schema.messageReadReceipts.messageId),
        )
        .where(
          and(
            ...messageConditions,
            ...this.userTypeConditions(userId, userType),
          ),
        );

      const alreadyReadMessageIds = new Set(
        existingReceipts.map((r) => r.messageId),
      );

      // Get all messages in the session
      const allMessages = await db
        .select({ id: schema.messages.id })
        .from(schema.messages)
        .where(and(...messageConditions));

      // Filter out messages that already have read receipts
      const unreadMessageIds = allMessages
        .filter((m) => !alreadyReadMessageIds.has(m.id))
        .map((m) => m.id);

      if (unreadMessageIds.length === 0) {
        this.logger.debug('No unread messages found', {
          sessionId,
          userId,
          totalMessages: allMessages.length,
          alreadyRead: alreadyReadMessageIds.size,
        });
        return [];
      }

      this.logger.debug('Found unread messages', {
        sessionId,
        userId,
        totalMessages: allMessages.length,
        alreadyRead: alreadyReadMessageIds.size,
        unreadCount: unreadMessageIds.length,
      });

      // Create read receipts for unread messages
      const readReceipts = unreadMessageIds.map((messageId) =>
        MessageReadReceipt.create({
          messageId,
          userId,
          userType,
        }),
      );

      const results = await this.bulkUpsert(readReceipts, userId, userType, tx);

      this.logger.info('Marked unread messages as read', {
        sessionId,
        userId,
        userType,
        markedCount: results.length,
        skippedCount: alreadyReadMessageIds.size,
      });

      return results;
    } catch (error) {
      this.logger.error('Failed to mark session messages as read', {
        error,
        sessionId,
        userId,
        userType,
      });
      throw error;
    }
  }

  async findReadReceiptsByMessageIds(
    messageIds: string[],
  ): Promise<Map<string, { readByAdmin: boolean; readAt: Date | null }>> {
    if (messageIds.length === 0) {
      return new Map();
    }

    try {
      const db = this.db.mainDb;
      const schema = this.db.schema;

      const readReceipts = await db
        .select({
          messageId: schema.messageReadReceipts.messageId,
          adminId: schema.messageReadReceipts.adminId,
          readAt: schema.messageReadReceipts.readAt,
        })
        .from(schema.messageReadReceipts)
        .where(
          and(
            inArray(schema.messageReadReceipts.messageId, messageIds),
            isNotNull(schema.messageReadReceipts.adminId),
          ),
        );

      const readReceiptsMap = new Map<
        string,
        { readByAdmin: boolean; readAt: Date | null }
      >();

      for (const receipt of readReceipts) {
        if (!readReceiptsMap.has(receipt.messageId)) {
          readReceiptsMap.set(receipt.messageId, {
            readByAdmin: true,
            readAt: receipt.readAt,
          });
        }
      }

      return readReceiptsMap;
    } catch (error) {
      this.logger.error('Failed to find read receipts by message IDs', {
        messageIds,
        error,
      });
      throw error;
    }
  }

  async countUnreadMessagesBySession(
    sessionId: string,
    userType: UserType,
  ): Promise<number> {
    try {
      const db = this.db.mainDb;
      const schema = this.db.schema;

      const [result] = await db
        .select({
          count: sql<number>`COUNT(DISTINCT ${schema.messages.id})::int`,
        })
        .from(schema.messages)
        .where(
          and(
            eq(schema.messages.sessionId, sessionId),
            isNull(schema.messages.deletedAt),
            ...this.userTypeUnownedConditions(userType),
            notExists(
              db
                .select()
                .from(schema.messageReadReceipts)
                .where(
                  and(
                    eq(
                      schema.messageReadReceipts.messageId,
                      schema.messages.id,
                    ),
                    ...this.userTypeUnreadConditions(userType),
                  ),
                ),
            ),
          ),
        );

      return result?.count || 0;
    } catch (error) {
      this.logger.error('Failed to count unread messages', {
        sessionId,
        error,
      });
      throw error;
    }
  }

  async findUserReadReceiptsByMessageIds(
    messageIds: string[],
    sessionId: string,
  ): Promise<Map<string, { readByUser: boolean; readAt: Date | null }>> {
    if (messageIds.length === 0) {
      return new Map();
    }

    try {
      const db = this.db.mainDb;
      const schema = this.db.schema;

      // Get read receipts where userId OR publicUserIdentifier is NOT NULL (i.e., read by non-admin)
      const readReceipts = await db
        .select({
          messageId: schema.messageReadReceipts.messageId,
          userId: schema.messageReadReceipts.userId,
          publicUserIdentifier: schema.messageReadReceipts.publicUserIdentifier,
          readAt: schema.messageReadReceipts.readAt,
        })
        .from(schema.messageReadReceipts)
        .where(
          and(
            inArray(schema.messageReadReceipts.messageId, messageIds),
            or(
              isNotNull(schema.messageReadReceipts.userId),
              isNotNull(schema.messageReadReceipts.publicUserIdentifier),
            ),
          ),
        );

      const readReceiptsMap = new Map<
        string,
        { readByUser: boolean; readAt: Date | null }
      >();

      for (const receipt of readReceipts) {
        if (!readReceiptsMap.has(receipt.messageId)) {
          readReceiptsMap.set(receipt.messageId, {
            readByUser: true,
            readAt: receipt.readAt,
          });
        }
      }

      return readReceiptsMap;
    } catch (error) {
      this.logger.error('Failed to find user read receipts by message IDs', {
        messageIds,
        sessionId,
        error,
      });
      throw error;
    }
  }

  private buildBulkUpsertQuery(
    payloads: MessageReadReceipt[],
    userType: UserType,
  ): SQL {
    const valueRows = this.buildValueRows(payloads);
    const conflictClause = this.buildConflictClause(userType);

    return sql.join(
      [
        sql`INSERT INTO message_read_receipts (id, message_id, user_id, admin_id, public_user_identifier, read_at)`,
        sql`VALUES`,
        sql.join(valueRows, sql`, `),
        conflictClause,
        sql`RETURNING *`,
      ],
      sql` `,
    );
  }

  private buildValueRows(payloads: MessageReadReceipt[]): SQL[] {
    return payloads.map(
      (p) =>
        sql`(${p.id}, ${p.messageId}, ${p.userId || null}, ${
          p.adminId || null
        }, ${p.publicUserIdentifier || null}, ${p.readAt})`,
    );
  }

  private buildConflictClause(userType: UserType): SQL {
    const conflictStrategies: Record<UserType, SQL> = {
      admin: sql`ON CONFLICT (message_id, admin_id) WHERE admin_id IS NOT NULL`,
      user: sql`ON CONFLICT (message_id, user_id) WHERE user_id IS NOT NULL`,
      public: sql`ON CONFLICT (message_id, public_user_identifier) WHERE public_user_identifier IS NOT NULL`,
    };

    const strategy = conflictStrategies[userType];

    if (!strategy) {
      throw new Error(
        `Invalid userType: ${userType}. Expected one of: ${Object.keys(
          conflictStrategies,
        ).join(', ')}`,
      );
    }

    return sql.join(
      [strategy, sql`DO UPDATE SET read_at = EXCLUDED.read_at`],
      sql` `,
    );
  }

  private userTypeConditions(
    userId: string,
    userType: UserType,
  ): SQL<unknown>[] {
    const conditions: SQL<unknown>[] = [];

    switch (userType) {
      case 'user':
        conditions.push(eq(messageReadReceipts.userId, userId));
        break;
      case 'admin':
        conditions.push(eq(messageReadReceipts.adminId, userId));
        break;
      case 'public':
        conditions.push(eq(messageReadReceipts.publicUserIdentifier, userId));
        break;
    }
    return conditions;
  }

  private userTypeUnownedConditions(userType: UserType): SQL<unknown>[] {
    const conditions: SQL<unknown>[] = [];

    switch (userType) {
      case 'user':
        conditions.push(isNull(messages.senderUserId));
        break;
      case 'admin':
        conditions.push(isNull(messages.senderAdminId));
        break;
      case 'public':
        conditions.push(isNull(messages.publicUserIdentifier));
        break;
    }
    return conditions;
  }

  private userTypeUnreadConditions(userType: UserType): SQL<unknown>[] {
    const conditions: SQL<unknown>[] = [];

    switch (userType) {
      case 'user':
        conditions.push(isNotNull(messageReadReceipts.userId));
        break;
      case 'admin':
        conditions.push(isNotNull(messageReadReceipts.adminId));
        break;
      case 'public':
        conditions.push(isNotNull(messageReadReceipts.publicUserIdentifier));
        break;
    }
    return conditions;
  }
}

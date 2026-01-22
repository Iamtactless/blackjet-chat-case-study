import { UserType } from '@blackjet/auth';
import {
  and,
  count,
  eq,
  isNull,
  MainDrizzleTransactionScope,
  MainSchema,
  SQL,
} from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { Message } from '../../domain/entities/message.entity';

import { DatabaseService } from '~/shared/infrastructure/database/database.service';

const { messages, messageReadReceipts } = MainSchema;

@Injectable()
export class MessageRepository {
  private readonly logger = new Logger(MessageRepository.name);

  constructor(private readonly db: DatabaseService) {}

  async findById(messageId: string): Promise<Message | null> {
    try {
      const result = await this.db.mainDb.query.messages.findFirst({
        where: eq(messages.id, messageId),
      });

      if (!result) {
        this.logger.debug('Message not found', { messageId });
        return null;
      }

      return Message.fromDb(result);
    } catch (error) {
      this.logger.error('Failed to find message by ID', { error, messageId });
      throw error;
    }
  }

  async create(
    payload: Message,
    tx?: MainDrizzleTransactionScope,
  ): Promise<Message> {
    try {
      const db = tx ?? this.db.mainDb;
      const [result] = await db.insert(messages).values(payload).returning();

      this.logger.info('Message created successfully', {
        messageId: result.id,
      });

      return Message.fromDb(result);
    } catch (error) {
      this.logger.error('Failed to create message', { error, payload });
      throw error;
    }
  }

  async update(
    messageId: string,
    updates: Partial<Message>,
    tx?: MainDrizzleTransactionScope,
  ): Promise<Message | null> {
    try {
      const db = tx ?? this.db.mainDb;
      const [result] = await db
        .update(messages)
        .set(updates)
        .where(eq(messages.id, messageId))
        .returning();

      if (!result) {
        this.logger.debug('Message to update not found', { messageId });
        return null;
      }

      this.logger.info('Message updated successfully', { messageId });

      return Message.fromDb(result);
    } catch (error) {
      this.logger.error('Failed to update message', {
        error,
        messageId,
        updates,
      });
      throw error;
    }
  }

  async getUnreadMessageCount(
    sessionId: string,
    userId: string,
    userType: UserType,
    tx?: MainDrizzleTransactionScope
  ): Promise<number> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const [result] = await db
        .select({ count: count() })
        .from(schema.messages)
        .leftJoin(
          schema.messageReadReceipts,
          and(
            eq(schema.messageReadReceipts.messageId, schema.messages.id),
            ...this.userTypeConditions(userId, userType),
          ),
        )
        .where(
          and(
            eq(schema.messages.sessionId, sessionId),
            isNull(schema.messageReadReceipts.id), // No read receipt exists
          ),
        );

      const unreadCount = Number(result?.count ?? 0);

      this.logger.debug('Retrieved unread message count', {
        sessionId,
        userId,
        userType,
        unreadCount,
      });

      return unreadCount;
    } catch (error) {
      this.logger.error('Failed to get unread message count', {
        error,
        sessionId,
        userId,
        userType,
      });
      throw error;
    }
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
}

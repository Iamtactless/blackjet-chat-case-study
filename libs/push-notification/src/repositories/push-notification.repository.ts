import {
  createDatabaseClient,
  DatabaseClient,
  eq,
  MainDrizzleTransactionScope,
  MainSchema,
} from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { generateUUID } from '@blackjet/uuid';

import { NotificationStatus } from '../types';
import { DatabaseException } from '../types/errors';

const { pushNotifications } = MainSchema;

export class PushNotificationRepository {
  private readonly logger = new Logger('PushNotificationRepository');
  private readonly mainDb: ReturnType<typeof createDatabaseClient>['main'];

  constructor(private readonly database: DatabaseClient) {
    this.mainDb = this.database.main;
  }

  async create(
    payload: {
      title: string;
      body: string;
      tokens: string[];
      image?: string;
      data?: Record<string, string>;
      customId?: string;
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<MainSchema.PushNotification | null> {
    try {
      const id = generateUUID();
      const db = tx ?? this.mainDb.getDb();

      const [result] = await db
        .insert(pushNotifications)
        .values({
          id,
          customId: payload.customId,
          title: payload.title,
          body: payload.body,
          image: payload.image,
          data: payload.data,
          totalTokens: payload.tokens.length,
          status: NotificationStatus.PROCESSING,
        })
        .returning();

      if (!result) {
        this.logger.error('Failed to create push notification, no result returned', { payload });
        return null;
      }

      this.logger.info('Push notification created', { id, customId: payload.customId });

      return result;
    } catch (error) {
      this.logger.error('Error creating push notification', {
        error: error instanceof Error ? error.message : 'Unknown error',
        payload,
      });
      throw new DatabaseException('Failed to create push notification', error);
    }
  }

  async updateNotificationResult(
    id: string,
    response: {
      successCount: number;
      failureCount: number;
      status: NotificationStatus;
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<void> {
    try {
      const db = tx ?? this.mainDb.getDb();

      await db
        .update(pushNotifications)
        .set({
          successCount: response.successCount,
          failureCount: response.failureCount,
          status: response.status,
          updatedAt: new Date(),
          completedAt: response.status === NotificationStatus.COMPLETED ? new Date() : null,
        })
        .where(eq(pushNotifications.id, id))
        .execute();

      this.logger.info('Push notification updated', { id, response });
    } catch (error) {
      this.logger.error('Error updating push notification result', {
        error: error instanceof Error ? error.message : 'Unknown error',
        id,
        response,
      });
      throw new DatabaseException('Failed to update push notification result', error);
    }
  }

  async getById(id: string): Promise<MainSchema.PushNotification | null> {
    try {
      const notification = await this.mainDb.getDb().query.pushNotifications.findFirst({
        where: eq(pushNotifications.id, id),
      });

      if (!notification) {
        this.logger.warn(`No push notification found with id ${id}`);
        return null;
      }

      return notification;
    } catch (error) {
      this.logger.error('Error fetching push notification by id', {
        error: error instanceof Error ? error.message : 'Unknown error',
        id,
      });
      throw new DatabaseException('Failed to fetch push notification by id', error);
    }
  }

  async getAll(limit: number = 50, offset: number = 0): Promise<MainSchema.PushNotification[]> {
    try {
      const notifications = await this.mainDb.getDb().query.pushNotifications.findMany({
        orderBy: (pushNotifications, { desc }) => [desc(pushNotifications.createdAt)],
        limit,
        offset,
      });

      return notifications;
    } catch (error) {
      this.logger.error('Error fetching all push notifications', {
        error: error instanceof Error ? error.message : 'Unknown error',
        limit,
        offset,
      });
      throw new DatabaseException('Failed to fetch all push notifications', error);
    }
  }
}

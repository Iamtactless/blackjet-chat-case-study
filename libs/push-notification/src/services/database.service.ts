import { DatabaseClient, MainSchema } from '@blackjet/database';

import { PushNotificationLogRepository } from '../repositories/push-notification-log.repository';
import { PushNotificationRepository } from '../repositories/push-notification.repository';
import {
  NotificationRecord,
  NotificationStatus,
  SendNotificationRequest,
  SendNotificationResponse,
} from '../types';
import { DatabaseException } from '../types/errors';

/**
 * Database service for tracking notifications
 */
export class DatabaseService {
  private readonly pushNotificationRepository: PushNotificationRepository;
  private readonly pushNotificationLogRepository: PushNotificationLogRepository;

  constructor(private readonly database: DatabaseClient) {
    this.pushNotificationRepository = new PushNotificationRepository(this.database);
    this.pushNotificationLogRepository = new PushNotificationLogRepository(this.database);
  }

  /**
   * Create a new notification record
   */
  async createNotification(request: SendNotificationRequest): Promise<string> {
    const result = await this.pushNotificationRepository.create({
      title: request.content.title,
      body: request.content.body,
      image: request.content.image,
      data: request.data,
      tokens: request.tokens,
      customId: request.customId,
    });

    if (!result) {
      throw new DatabaseException('Failed to create notification record', {
        error: 'No result returned from database',
      });
    }

    return result.id;
  }

  /**
   * Update notification with results
   */
  async updateNotificationResults(
    notificationId: string,
    response: SendNotificationResponse,
  ): Promise<void> {
    const status = this.determineStatus(response);

    await this.pushNotificationRepository.updateNotificationResult(notificationId, {
      successCount: response.successCount,
      failureCount: response.failureCount,
      status,
    });
  }

  /**
   * Save notification logs for individual tokens
   */
  async saveNotificationLogs(
    notificationId: string,
    response: SendNotificationResponse,
  ): Promise<void> {
    await this.pushNotificationLogRepository.bulkCreate(notificationId, response);
  }

  /**
   * Get notification by ID
   */
  async getNotificationById(id: string): Promise<NotificationRecord | null> {
    const result = await this.pushNotificationRepository.getById(id);
    return result ? this.mapToNotificationRecord(result) : null;
  }

  /**
   * Get notifications with pagination
   */
  async getNotifications(limit: number = 50, offset: number = 0): Promise<NotificationRecord[]> {
    const results = await this.pushNotificationRepository.getAll(limit, offset);
    return results.map(row => this.mapToNotificationRecord(row));
  }

  /**
   * Determine notification status based on results
   */
  private determineStatus(response: SendNotificationResponse): NotificationStatus {
    if (response.failureCount === 0) {
      return NotificationStatus.COMPLETED;
    } else if (response.successCount === 0) {
      return NotificationStatus.FAILED;
    } else {
      return NotificationStatus.PARTIAL;
    }
  }

  /**
   * Map database row to NotificationRecord
   */
  private mapToNotificationRecord(row: MainSchema.PushNotification): NotificationRecord {
    return {
      id: row.id,
      customId: row.customId ?? undefined,
      title: row.title,
      body: row.body,
      image: row.image ?? undefined,
      data: row.data ?? undefined,
      totalTokens: row.totalTokens,
      successCount: row.successCount,
      failureCount: row.failureCount,
      status: row.status as NotificationStatus,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<boolean> {
    try {
      // Simple query to check database connectivity
      await this.database.main.getDb().select().from(MainSchema.pushNotifications).limit(1);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Disconnect from database
   */
  async disconnect(): Promise<void> {
    await this.database.closeAll();
  }
}

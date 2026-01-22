import {
  createDatabaseClient,
  DatabaseClient,
  MainDrizzleTransactionScope,
  MainSchema,
} from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { generateUUID } from '@blackjet/uuid';

import { BatchResult } from '../types';
import { DatabaseException } from '../types/errors';

const { pushNotificationLogs } = MainSchema;

export class PushNotificationLogRepository {
  private readonly logger = new Logger(PushNotificationLogRepository.name);
  private readonly mainDb: ReturnType<typeof createDatabaseClient>['main'];

  constructor(private readonly database: DatabaseClient) {
    this.mainDb = this.database.main;
  }

  async bulkCreate(
    notificationId: string,
    response: {
      results: BatchResult[];
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<void> {
    try {
      const db = tx ?? this.mainDb.getDb();

      const payloads: MainSchema.NewPushNotificationLog[][] = response.results.map(result => {
        return result.responses.map(res => ({
          id: generateUUID(),
          notificationId,
          deviceToken: res.token,
          successAt: res.success ? new Date() : null,
          messageId: res.messageId ?? null,
          errorCode: res.error?.code ?? null,
          errorMessage: res.error?.message ?? null,
        }));
      });

      const flattenedPayloads = payloads.flat();

      if (flattenedPayloads.length === 0) {
        this.logger.warn('No push notification logs to insert', { notificationId });
        return;
      }

      await db.insert(pushNotificationLogs).values(flattenedPayloads);
      this.logger.info('Push notification logs created', {
        notificationId,
        count: flattenedPayloads.length,
      });
    } catch (error) {
      this.logger.error('Failed to create push notification logs', { notificationId, error });
      throw new DatabaseException('Failed to create push notification logs', error);
    }
  }
}

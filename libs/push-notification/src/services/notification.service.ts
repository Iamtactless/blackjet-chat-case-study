import { Logger } from '@blackjet/logger';
import admin from 'firebase-admin';

import {
  BatchResult,
  SendNotificationRequest,
  SendNotificationResponse,
  TokenResult,
} from '../types';
import { FirebaseException } from '../types/errors';
import { BatchProcessor } from '../utils/batch';
import { RetryHandler } from '../utils/retry';

/**
 * Service for sending push notifications via Firebase
 */
export class NotificationService {
  private readonly logger = new Logger('NotificationService');
  private messaging: admin.messaging.Messaging;

  constructor(
    private app: admin.app.App,
    private batchSize: number,
    private retryHandler: RetryHandler,
  ) {
    this.messaging = admin.messaging(this.app);
  }

  /**
   * Send push notifications to multiple tokens
   */
  async send(request: SendNotificationRequest): Promise<SendNotificationResponse> {
    this.logger.info('Sending push notifications', {
      tokenCount: request.tokens.length,
      title: request.content.title,
    });

    try {
      const batches = BatchProcessor.chunk(request.tokens, this.batchSize);
      const results: BatchResult[] = [];

      for (let i = 0; i < batches.length; i++) {
        this.logger.debug(`Processing batch ${i + 1}/${batches.length}`);

        const batchResult = await this.retryHandler.execute(
          () => this.sendBatch(batches[i] as string[], request),
          `batch ${i + 1}`,
        );

        results.push(batchResult);
      }

      const response = this.aggregateResults(request.tokens.length, results);

      this.logger.info('Push notifications sent successfully', {
        totalTokens: response.totalTokens,
        successCount: response.successCount,
        failureCount: response.failureCount,
      });

      return response;
    } catch (error) {
      this.logger.error('Failed to send push notifications', {
        error: (error as Error).message,
      });
      throw new FirebaseException('Failed to send push notifications', {
        error: (error as Error).message,
      });
    }
  }

  /**
   * Send to a single batch of tokens
   */
  private async sendBatch(
    tokens: string[],
    request: SendNotificationRequest,
  ): Promise<BatchResult> {
    const message = this.buildMessage(request);

    try {
      const response = await this.messaging.sendEachForMulticast({
        tokens,
        ...message,
      });

      const tokenResults: TokenResult[] = tokens.map((token, index) => ({
        token,
        success: response.responses[index]?.success ?? false,
        messageId: response?.responses?.[index]?.messageId,
        error: response?.responses?.[index]?.error
          ? {
              code: response?.responses?.[index]?.error!.code,
              message: response?.responses?.[index]?.error!.message,
            }
          : undefined,
      }));

      return {
        successCount: response.successCount,
        failureCount: response.failureCount,
        responses: tokenResults,
      };
    } catch (error) {
      this.logger.error('Batch send failed', {
        error: (error as Error).message,
        tokenCount: tokens.length,
      });

      // Return all tokens as failed
      return {
        successCount: 0,
        failureCount: tokens.length,
        responses: tokens.map(token => ({
          token,
          success: false,
          error: {
            code: 'BATCH_SEND_FAILED',
            message: (error as Error).message,
          },
        })),
      };
    }
  }

  /**
   * Build Firebase message from request
   */
  private buildMessage(
    request: SendNotificationRequest,
  ): Partial<admin.messaging.MulticastMessage> {
    const message: Partial<admin.messaging.MulticastMessage> = {
      notification: {
        title: request.content.title,
        body: request.content.body,
        imageUrl: request.content.image,
      },
      data: request.data,
    };

    // Android specific options
    if (request.android) {
      message.android = {
        priority: request.android.priority === 'high' ? 'high' : 'normal',
        ttl: request.android.ttl,
        collapseKey: request.android.collapseKey,
        notification: {
          channelId: request.android.channelId,
          imageUrl: request.content.image,
          sound: request.content.sound,
          clickAction: request.content.clickAction,
        },
      };
    }

    // iOS specific options
    if (request.apns) {
      message.apns = {
        headers: {
          'apns-priority': request.apns.priority?.toString() || '10',
        },
        payload: {
          aps: {
            badge: request.apns.badge ?? request.content.badge,
            sound: request.apns.sound ?? request.content.sound ?? 'default',
            contentAvailable: request.apns.contentAvailable,
            mutableContent: request.apns.mutableContent,
          },
        },
      };
    }

    return message;
  }

  /**
   * Aggregate results from all batches
   */
  private aggregateResults(totalTokens: number, results: BatchResult[]): SendNotificationResponse {
    const successCount = results.reduce((sum, result) => sum + result.successCount, 0);
    const failureCount = results.reduce((sum, result) => sum + result.failureCount, 0);

    return {
      totalTokens,
      successCount,
      failureCount,
      results,
      timestamp: new Date(),
    };
  }

  /**
   * Send to a topic
   */
  async sendToTopic(
    topic: string,
    request: Omit<SendNotificationRequest, 'tokens'>,
  ): Promise<string> {
    try {
      const message = this.buildMessage(request as SendNotificationRequest);
      const messageId = await this.messaging.send({
        ...message,
        topic,
      } as admin.messaging.Message);

      this.logger.info(`Sent notification to topic: ${topic}`, { messageId });
      return messageId;
    } catch (error) {
      throw new FirebaseException('Failed to send to topic', {
        error: (error as Error).message,
        topic,
      });
    }
  }

  /**
   * Send to a condition
   */
  async sendToCondition(
    condition: string,
    request: Omit<SendNotificationRequest, 'tokens'>,
  ): Promise<string> {
    try {
      const message = this.buildMessage(request as SendNotificationRequest);
      const messageId = await this.messaging.send({
        ...message,
        condition,
      } as admin.messaging.Message);

      this.logger.info(`Sent notification to condition: ${condition}`, {
        messageId,
      });
      return messageId;
    } catch (error) {
      throw new FirebaseException('Failed to send to condition', {
        error: (error as Error).message,
        condition,
      });
    }
  }
}

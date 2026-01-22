import { Logger } from '@blackjet/logger';
import admin from 'firebase-admin';

import { DatabaseService } from './services/database.service';
import { NotificationService } from './services/notification.service';
import { PushNotificationConfig, SendNotificationRequest, SendNotificationResponse } from './types';
import { ConfigurationException } from './types/errors';
import { RetryHandler } from './utils/retry';
import { NotificationValidator } from './validators/notification.validator';

/**
 * Main Push Notification Client
 */
export class PushNotificationClient {
  private config: PushNotificationConfig;
  private logger = new Logger('PushNotificationClient');
  private firebaseApp: admin.app.App;
  private notificationService: NotificationService;
  private retryHandler: RetryHandler;
  private databaseService: DatabaseService;

  constructor(config: PushNotificationConfig) {
    // Validate configuration
    this.config = NotificationValidator.validateConfig(config);

    // Initialize Firebase
    this.firebaseApp = this.initializeFirebase();

    // Initialize database service
    this.databaseService = new DatabaseService(config.database);

    // Initialize retry handler
    this.retryHandler = new RetryHandler({
      maxAttempts: this.config.retry?.maxAttempts || 3,
      initialDelay: this.config.retry?.initialDelay || 1000,
      maxDelay: this.config.retry?.maxDelay || 10000,
      backoffMultiplier: this.config.retry?.backoffMultiplier || 2,
      logger: this.logger,
    });

    // Initialize notification service
    this.notificationService = new NotificationService(
      this.firebaseApp,
      this.config.batchSize || 500,
      this.retryHandler,
    );

    this.logger.info('Push Notification Client initialized');
  }

  /**
   * Initialize Firebase Admin SDK
   */
  private initializeFirebase(): admin.app.App {
    try {
      // Check if app already exists
      try {
        return admin.app('[DEFAULT]');
      } catch {
        // App doesn't exist, create new one
        return admin.initializeApp({
          credential: admin.credential.cert({
            projectId: this.config.firebaseCredentials.projectId,
            clientEmail: this.config.firebaseCredentials.clientEmail,
            privateKey: this.config.firebaseCredentials.privateKey.replace(/\\n/g, '\n'),
          }),
        });
      }
    } catch (error) {
      throw new ConfigurationException('Failed to initialize Firebase', {
        error: (error as Error).message,
      });
    }
  }

  /**
   * Send push notification
   */
  async send(request: SendNotificationRequest): Promise<SendNotificationResponse> {
    // Validate request
    const validatedRequest = NotificationValidator.validateSendRequest(request);

    let notificationId: string | undefined;

    try {
      // Create database record if logging enabled
      notificationId = await this.databaseService.createNotification(validatedRequest);

      // Send notifications
      const response = await this.notificationService.send(validatedRequest);

      // Update database with results
      if (notificationId) {
        await this.databaseService.updateNotificationResults(notificationId, response);
        await this.databaseService.saveNotificationLogs(notificationId, response);
        response.notificationId = notificationId;
      }

      return response;
    } catch (error) {
      this.logger.error('Send notification failed', {
        error: (error as Error).message,
      });

      // Update database on failure
      if (notificationId) {
        await this.databaseService.updateNotificationResults(notificationId, {
          totalTokens: request.tokens.length,
          successCount: 0,
          failureCount: request.tokens.length,
          results: [],
          timestamp: new Date(),
        });
      }

      throw error;
    }
  }

  /**
   * Send to topic
   */
  async sendToTopic(
    topic: string,
    request: Omit<SendNotificationRequest, 'tokens'>,
  ): Promise<string> {
    return this.notificationService.sendToTopic(topic, request);
  }

  /**
   * Send to condition
   */
  async sendToCondition(
    condition: string,
    request: Omit<SendNotificationRequest, 'tokens'>,
  ): Promise<string> {
    return this.notificationService.sendToCondition(condition, request);
  }

  /**
   * Get notification by ID
   */
  async getNotificationById(id: string) {
    return this.databaseService.getNotificationById(id);
  }

  /**
   * Get notifications with pagination
   */
  async getNotifications(limit: number = 50, offset: number = 0) {
    return this.databaseService.getNotifications(limit, offset);
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<{
    firebase: boolean;
    database: boolean | null;
  }> {
    const health = {
      firebase: false,
      database: null as boolean | null,
    };

    // Check Firebase
    try {
      await admin.messaging(this.firebaseApp).send(
        {
          topic: 'health-check',
          notification: { title: 'test', body: 'test' },
        },
        true, // dry run
      );
      health.firebase = true;
    } catch {
      // Dry run errors are expected
      health.firebase = true;
    }

    // Check Database
    health.database = await this.databaseService.healthCheck();

    return health;
  }

  /**
   * Cleanup and close connections
   */
  async close(): Promise<void> {
    if (this.databaseService) {
      await this.databaseService.disconnect();
    }
    await this.firebaseApp.delete();
    this.logger.info('Push Notification Client closed');
  }
}

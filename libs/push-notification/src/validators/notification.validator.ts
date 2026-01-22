import { DatabaseClient } from '@blackjet/database';
import { z } from 'zod';

import { PushNotificationConfig, SendNotificationRequest } from '../types';
import { ValidationException } from '../types/errors';

/**
 * Notification content schema
 */
const notificationContentSchema = z.object({
  title: z.string().min(1).max(255),
  body: z.string().min(1).max(4000),
  image: z.string().url().optional(),
  icon: z.string().url().optional(),
  sound: z.string().optional(),
  badge: z.number().int().min(0).optional(),
  clickAction: z.string().optional(),
});

/**
 * Send notification request schema
 */
const sendNotificationRequestSchema = z.object({
  tokens: z.array(z.string().min(1)).min(1).max(1000),
  content: notificationContentSchema,
  data: z.record(z.string()).optional(),
  android: z
    .object({
      priority: z.enum(['high', 'normal']).optional(),
      ttl: z.number().int().min(0).optional(),
      collapseKey: z.string().optional(),
      channelId: z.string().optional(),
    })
    .optional(),
  apns: z
    .object({
      priority: z.number().int().min(1).max(10).optional(),
      badge: z.number().int().min(0).optional(),
      sound: z.string().optional(),
      contentAvailable: z.boolean().optional(),
      mutableContent: z.boolean().optional(),
    })
    .optional(),
  topic: z.string().optional(),
  condition: z.string().optional(),
  customId: z.string().max(255).optional(),
  dryRun: z.boolean().optional(),
});

/**
 * Config schema
 */
const configSchema = z.object({
  firebaseCredentials: z.object({
    projectId: z.string().min(1),
    clientEmail: z.string().email(),
    privateKey: z.string().min(1),
  }),
  database: z.any().refine(
    (val): val is DatabaseClient => {
      // Log validation details for debugging
      console.log('Validating database client:', {
        isDefined: !!val,
        type: typeof val,
        hasMain: val && 'main' in val,
        hasPayment: val && 'payment' in val,
      });

      // Basic type check
      if (!val || typeof val !== 'object') {
        console.error('Database validation failed: Not an object');
        return false;
      }

      // Check if main and payment databases exist
      const hasMainDb = 'main' in val && val.main && typeof val.main === 'object';
      const hasPaymentDb = 'payment' in val && val.payment && typeof val.payment === 'object';

      if (!hasMainDb) {
        console.error('Database validation failed: Missing or invalid main database');
        return false;
      }

      if (!hasPaymentDb) {
        console.error('Database validation failed: Missing or invalid payment database');
        return false;
      }

      // Check if getDb method exists on both databases
      const mainHasGetDb = typeof val.main.getDb === 'function';
      const paymentHasGetDb = typeof val.payment.getDb === 'function';

      if (!mainHasGetDb) {
        console.error('Database validation failed: main.getDb is not a function');
        return false;
      }

      if (!paymentHasGetDb) {
        console.error('Database validation failed: payment.getDb is not a function');
        return false;
      }

      console.log('Database validation passed');
      return true;
    },
    {
      message:
        'Invalid database client instance. Expected DatabaseClient with main and payment databases, each having a getDb() method.',
    },
  ),
  enableDatabaseLogging: z.boolean().optional(),
  batchSize: z.number().int().min(1).max(500).optional(),
  retry: z
    .object({
      maxAttempts: z.number().int().min(1).max(10).optional(),
      initialDelay: z.number().int().min(100).optional(),
      maxDelay: z.number().int().min(1000).optional(),
      backoffMultiplier: z.number().min(1).optional(),
    })
    .optional(),
  verbose: z.boolean().optional(),
});

/**
 * Validator class
 */
export class NotificationValidator {
  /**
   * Validate send notification request
   */
  static validateSendRequest(
    request: SendNotificationRequest,
  ): z.infer<typeof sendNotificationRequestSchema> {
    try {
      return sendNotificationRequestSchema.parse(request);
    } catch (error) {
      if (error instanceof z.ZodError) {
        throw new ValidationException('Invalid notification request', {
          errors: error.errors,
        });
      }
      throw error;
    }
  }

  /**
   * Validate configuration
   */
  static validateConfig(config: PushNotificationConfig): PushNotificationConfig {
    try {
      return configSchema.parse(config);
    } catch (error) {
      if (error instanceof z.ZodError) {
        throw new ValidationException('Invalid configuration', {
          errors: error.errors,
        });
      }
      throw error;
    }
  }

  /**
   * Validate Firebase tokens
   */
  static validateTokens(tokens: string[]): void {
    if (!Array.isArray(tokens) || tokens.length === 0) {
      throw new ValidationException('Tokens must be a non-empty array');
    }

    if (tokens.length > 1000) {
      throw new ValidationException('Cannot send to more than 1000 tokens at once');
    }

    const invalidTokens = tokens.filter(
      token => typeof token !== 'string' || token.trim().length === 0,
    );

    if (invalidTokens.length > 0) {
      throw new ValidationException('All tokens must be non-empty strings');
    }
  }
}

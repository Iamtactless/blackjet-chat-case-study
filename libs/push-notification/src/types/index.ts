import { DatabaseClient } from '@blackjet/database';

/**
 * Configuration options for the Push Notification SDK
 */
export interface PushNotificationConfig {
  /**
   * Firebase service account credentials
   */
  firebaseCredentials: {
    projectId: string;
    clientEmail: string;
    privateKey: string;
  };

  /**
   * Required database client for logging
   */
  database: DatabaseClient;

  /**
   * Enable/disable database logging
   */
  enableDatabaseLogging?: boolean;

  /**
   * Batch size for sending notifications (max 500 per FCM limits)
   */
  batchSize?: number;

  /**
   * Retry configuration
   */
  retry?: {
    maxAttempts?: number;
    initialDelay?: number;
    maxDelay?: number;
    backoffMultiplier?: number;
  };

  /**
   * Enable/disable verbose logging
   */
  verbose?: boolean;
}

/**
 * Notification content structure
 */
export interface NotificationContent {
  /**
   * Title of the notification
   */
  title: string;

  /**
   * Body text of the notification
   */
  body: string;

  /**
   * Image URL for the notification (optional)
   */
  image?: string;

  /**
   * Icon URL (Android only)
   */
  icon?: string;

  /**
   * Sound to play (platform specific)
   */
  sound?: string;

  /**
   * Badge count (iOS only)
   */
  badge?: number;

  /**
   * Click action URL or deep link
   */
  clickAction?: string;
}

/**
 * Request payload for sending push notifications
 */
export interface SendNotificationRequest {
  /**
   * Array of Firebase device tokens
   */
  tokens: string[];

  /**
   * Notification content
   */
  content: NotificationContent;

  /**
   * Additional custom data
   */
  data?: Record<string, string>;

  /**
   * Android specific options
   */
  android?: {
    priority?: 'high' | 'normal';
    ttl?: number;
    collapseKey?: string;
    channelId?: string;
  };

  /**
   * iOS (APNS) specific options
   */
  apns?: {
    priority?: number;
    badge?: number;
    sound?: string;
    contentAvailable?: boolean;
    mutableContent?: boolean;
  };

  /**
   * Topic to send to (alternative to tokens)
   */
  topic?: string;

  /**
   * Condition to send to (alternative to tokens)
   */
  condition?: string;

  /**
   * Custom identifier for tracking
   */
  customId?: string;

  /**
   * Dry run mode (validate without sending)
   */
  dryRun?: boolean;
}

/**
 * Response from sending notifications
 */
export interface SendNotificationResponse {
  /**
   * Total number of tokens processed
   */
  totalTokens: number;

  /**
   * Number of successfully sent notifications
   */
  successCount: number;

  /**
   * Number of failed notifications
   */
  failureCount: number;

  /**
   * Array of results per batch
   */
  results: BatchResult[];

  /**
   * Database notification ID (if logging enabled)
   */
  notificationId?: string;

  /**
   * Timestamp of the operation
   */
  timestamp: Date;
}

/**
 * Result for each batch of notifications
 */
export interface BatchResult {
  /**
   * Success count for this batch
   */
  successCount: number;

  /**
   * Failure count for this batch
   */
  failureCount: number;

  /**
   * Individual results per token
   */
  responses: TokenResult[];
}

/**
 * Result for individual token
 */
export interface TokenResult {
  /**
   * The token that was targeted
   */
  token: string;

  /**
   * Whether the send was successful
   */
  success: boolean;

  /**
   * Message ID from FCM (if successful)
   */
  messageId?: string;

  /**
   * Error details (if failed)
   */
  error?: {
    code: string;
    message: string;
  };
}

/**
 * Database notification record
 */
export interface NotificationRecord {
  id: string;
  customId?: string;
  title: string;
  body: string;
  image?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data?: Record<string, any>;
  totalTokens: number;
  successCount: number;
  failureCount: number;
  status: NotificationStatus;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Notification status enum
 */
export enum NotificationStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  PARTIAL = 'partial',
}

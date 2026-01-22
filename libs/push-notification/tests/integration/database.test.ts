import { createDatabaseClient, eq, like, MainSchema } from '@blackjet/database';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DatabaseService } from '../../src/services/database.service';
import { NotificationStatus, SendNotificationRequest } from '../../src/types';

// Only run if database is configured
const DATABASE_URL = process.env.TEST_DATABASE_URL;
const shouldRun = !!DATABASE_URL;

describe.skipIf(!shouldRun)('DatabaseService Integration', () => {
  let dbService: DatabaseService;
  let databaseClient: ReturnType<typeof createDatabaseClient>;

  beforeAll(async () => {
    if (!DATABASE_URL) return;

    // Create database client using the same pattern as notification.test.ts
    databaseClient = createDatabaseClient({
      main: {
        url: DATABASE_URL,
        ssl: false,
      },
      payment: {
        url: DATABASE_URL, // Use same DB for testing
        ssl: false,
      },
    });

    dbService = new DatabaseService(databaseClient);

    // Clean up any existing test data before running tests
    const db = databaseClient.main.getDb();
    try {
      // Clean up old test notifications and logs that might exist from previous runs
      // Use a pattern to identify test notifications (those with "Test" in title)
      await db
        .delete(MainSchema.pushNotificationLogs)
        .where(like(MainSchema.pushNotificationLogs.notificationId, 'test-%'));

      await db
        .delete(MainSchema.pushNotifications)
        .where(like(MainSchema.pushNotifications.title, 'Test %'));
    } catch (error) {
      // Ignore cleanup errors, tests will still work
      console.warn('Database cleanup warning:', error);
    }
  });

  beforeEach(async () => {
    // Ensure clean state before each test
    if (databaseClient && DATABASE_URL) {
      const db = databaseClient.main.getDb();
      try {
        // Clean up test data created in previous runs
        // Only delete test notifications (those with "Test " prefix in title)
        await db
          .delete(MainSchema.pushNotificationLogs)
          .where(like(MainSchema.pushNotificationLogs.notificationId, 'test-%'));

        await db
          .delete(MainSchema.pushNotifications)
          .where(like(MainSchema.pushNotifications.title, 'Test %'));
      } catch (error) {
        console.warn('BeforeEach cleanup warning:', error);
      }
    }
  });

  afterEach(async () => {
    // Clean up after each test
    if (databaseClient && DATABASE_URL) {
      const db = databaseClient.main.getDb();
      try {
        // Clean up test data created during the test
        await db
          .delete(MainSchema.pushNotificationLogs)
          .where(like(MainSchema.pushNotificationLogs.notificationId, 'test-%'));

        await db
          .delete(MainSchema.pushNotifications)
          .where(like(MainSchema.pushNotifications.title, 'Test %'));
      } catch (error) {
        console.warn('AfterEach cleanup warning:', error);
      }
    }
  });

  afterAll(async () => {
    if (dbService) {
      await dbService.disconnect();
    }
    if (databaseClient) {
      await databaseClient.closeAll();
    }
  });

  it('should create notification record', async () => {
    const request: SendNotificationRequest = {
      tokens: ['token1', 'token2'],
      content: {
        title: 'Test Notification',
        body: 'Test Body',
      },
      data: {
        key: 'value',
      },
    };

    const id = await dbService.createNotification(request);

    expect(id).toBeDefined();
    expect(typeof id).toBe('string');

    const record = await dbService.getNotificationById(id);
    expect(record).toBeDefined();
    expect(record?.title).toBe('Test Notification');
    expect(record?.status).toBe(NotificationStatus.PROCESSING);
  });

  it('should update notification results', async () => {
    const request: SendNotificationRequest = {
      tokens: ['token1'],
      content: {
        title: 'Test Update',
        body: 'Test',
      },
    };

    const id = await dbService.createNotification(request);

    await dbService.updateNotificationResults(id, {
      totalTokens: 1,
      successCount: 1,
      failureCount: 0,
      results: [],
      timestamp: new Date(),
    });

    const record = await dbService.getNotificationById(id);
    expect(record?.successCount).toBe(1);
    expect(record?.status).toBe(NotificationStatus.COMPLETED);
  });

  it('should save notification logs', async () => {
    const request: SendNotificationRequest = {
      tokens: ['token1', 'token2'],
      content: {
        title: 'Test Logs',
        body: 'Test',
      },
    };

    const id = await dbService.createNotification(request);

    await dbService.saveNotificationLogs(id, {
      totalTokens: 2,
      successCount: 1,
      failureCount: 1,
      results: [
        {
          successCount: 1,
          failureCount: 1,
          responses: [
            { token: 'token1', success: true, messageId: 'msg1' },
            {
              token: 'token2',
              success: false,
              error: { code: 'error', message: 'Failed' },
            },
          ],
        },
      ],
      timestamp: new Date(),
    });

    // Verify logs were created using database client
    const db = databaseClient.main.getDb();
    const logs = await db
      .select()
      .from(MainSchema.pushNotificationLogs)
      .where(eq(MainSchema.pushNotificationLogs.notificationId, id));

    expect(logs.length).toBe(2);
  });

  it('should get notifications with pagination', async () => {
    const notifications = await dbService.getNotifications(10, 0);

    expect(Array.isArray(notifications)).toBe(true);
    expect(notifications.length).toBeLessThanOrEqual(10);
  });

  it('should perform health check', async () => {
    const isHealthy = await dbService.healthCheck();
    expect(isHealthy).toBe(true);
  });
});

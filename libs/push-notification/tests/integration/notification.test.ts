import { createDatabaseClient } from '@blackjet/database';
import admin from 'firebase-admin';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PushNotificationClient } from '../../src/client';
import { SendNotificationRequest } from '../../src/types';

describe('PushNotificationClient Integration', () => {
  let client: PushNotificationClient;

  const mockMessaging = {
    sendEachForMulticast: vi.fn(),
    send: vi.fn(),
  };

  beforeAll(() => {
    // Mock Firebase Admin
    vi.mocked(admin.initializeApp).mockReturnValue({} as any);
    vi.mocked(admin.app).mockReturnValue({
      delete: vi.fn().mockResolvedValue(undefined),
    } as any);
    vi.mocked(admin.messaging).mockReturnValue(mockMessaging as any);
    vi.mocked(admin.credential.cert).mockReturnValue({} as any);

    try {
      // Create mocked database client
      const mockDatabaseClient = createDatabaseClient({
        main: {
          url: 'postgresql://test:test@localhost:5432/test',
          ssl: false,
        },
        payment: {
          url: 'postgresql://test:test@localhost:5433/test',
          ssl: false,
        },
      });

      client = new PushNotificationClient({
        firebaseCredentials: {
          projectId: 'test-project',
          clientEmail: 'test@test.com',
          privateKey: 'test-key',
        },
        database: mockDatabaseClient,
        batchSize: 2,
        verbose: false,
      });
    } catch (error) {
      console.error('Failed to initialize PushNotificationClient:', error);
      throw error;
    }
  });

  afterAll(async () => {
    if (client) {
      await client.close();
    }
  });

  describe('send', () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('should send notifications successfully', async () => {
      const request: SendNotificationRequest = {
        tokens: ['token1', 'token2'],
        content: {
          title: 'Test Notification',
          body: 'This is a test',
          image: 'https://example.com/image.png',
        },
        data: {
          key1: 'value1',
        },
      };

      mockMessaging.sendEachForMulticast.mockResolvedValue({
        successCount: 2,
        failureCount: 0,
        responses: [
          { success: true, messageId: 'msg1' },
          { success: true, messageId: 'msg2' },
        ],
      });

      const response = await client.send(request);

      expect(response.successCount).toBe(2);
      expect(response.failureCount).toBe(0);
      expect(response.totalTokens).toBe(2);
      expect(response.results).toHaveLength(1);
    });

    it('should handle partial failures', async () => {
      const request: SendNotificationRequest = {
        tokens: ['token1', 'token2', 'token3'],
        content: {
          title: 'Test',
          body: 'Test',
        },
      };

      mockMessaging.sendEachForMulticast
        .mockResolvedValueOnce({
          successCount: 1,
          failureCount: 1,
          responses: [
            { success: true, messageId: 'msg1' },
            {
              success: false,
              error: { code: 'invalid-token', message: 'Invalid token' },
            },
          ],
        })
        .mockResolvedValueOnce({
          successCount: 1,
          failureCount: 0,
          responses: [{ success: true, messageId: 'msg2' }],
        });

      const response = await client.send(request);

      expect(response.successCount).toBe(2);
      expect(response.failureCount).toBe(1);
      expect(response.results).toHaveLength(2);
    });

    it('should batch tokens correctly', async () => {
      const request: SendNotificationRequest = {
        tokens: ['token1', 'token2', 'token3', 'token4', 'token5'],
        content: {
          title: 'Test',
          body: 'Test',
        },
      };

      mockMessaging.sendEachForMulticast.mockResolvedValue({
        successCount: 2,
        failureCount: 0,
        responses: [
          { success: true, messageId: 'msg1' },
          { success: true, messageId: 'msg2' },
        ],
      });

      const response = await client.send(request);

      // With batch size of 2, should make 3 calls (2, 2, 1)
      expect(mockMessaging.sendEachForMulticast).toHaveBeenCalledTimes(3);
      expect(response.results).toHaveLength(3);
    });
  });

  describe('sendToTopic', () => {
    it('should send to topic successfully', async () => {
      mockMessaging.send.mockResolvedValue('message-id-123');

      const messageId = await client.sendToTopic('news', {
        content: {
          title: 'Breaking News',
          body: 'Important update',
        },
      });

      expect(messageId).toBe('message-id-123');
      expect(mockMessaging.send).toHaveBeenCalledWith(
        expect.objectContaining({
          topic: 'news',
        }),
      );
    });
  });

  describe('healthCheck', () => {
    it('should perform health check', async () => {
      mockMessaging.send.mockResolvedValue('health-check');

      const health = await client.healthCheck();

      expect(health.firebase).toBe(true);
      expect(health.database).toBe(true);
    });
  });
});

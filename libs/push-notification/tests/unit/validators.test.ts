import { describe, expect, it } from 'vitest';
import { SendNotificationRequest } from '../../src/types';
import { ValidationError } from '../../src/types/errors';
import { NotificationValidator } from '../../src/validators/notification.validator';

describe('NotificationValidator', () => {
  describe('validateSendRequest', () => {
    it('should validate a valid request', () => {
      const request: SendNotificationRequest = {
        tokens: ['token1', 'token2'],
        content: {
          title: 'Test Title',
          body: 'Test Body',
        },
      };

      const result = NotificationValidator.validateSendRequest(request);
      expect(result).toEqual(request);
    });

    it('should throw ValidationError for empty tokens', () => {
      const request = {
        tokens: [],
        content: {
          title: 'Test',
          body: 'Test',
        },
      } as SendNotificationRequest;

      expect(() => NotificationValidator.validateSendRequest(request)).toThrow(ValidationError);
    });

    it('should throw ValidationError for missing title', () => {
      const request = {
        tokens: ['token1'],
        content: {
          body: 'Test',
        },
      } as any;

      expect(() => NotificationValidator.validateSendRequest(request)).toThrow(ValidationError);
    });

    it('should throw ValidationError for too many tokens', () => {
      const request = {
        tokens: Array(1001).fill('token'),
        content: {
          title: 'Test',
          body: 'Test',
        },
      } as SendNotificationRequest;

      expect(() => NotificationValidator.validateSendRequest(request)).toThrow(ValidationError);
    });

    it('should validate request with optional fields', () => {
      const request: SendNotificationRequest = {
        tokens: ['token1'],
        content: {
          title: 'Test',
          body: 'Test',
          image: 'https://example.com/image.png',
          badge: 5,
        },
        data: {
          key1: 'value1',
        },
        android: {
          priority: 'high',
        },
      };

      const result = NotificationValidator.validateSendRequest(request);
      expect(result).toEqual(request);
    });
  });

  describe('validateConfig', () => {
    it('should validate valid config', () => {
      const config = {
        firebaseCredentials: {
          projectId: 'test-project',
          clientEmail: 'test@test.com',
          privateKey: 'test-key',
        },
        database: {
          main: {},
          payment: {},
        },
      };

      const result = NotificationValidator.validateConfig(config as any);
      expect(result.firebaseCredentials.projectId).toBe('test-project');
    });

    it('should throw ValidationError for invalid email', () => {
      const config = {
        firebaseCredentials: {
          projectId: 'test',
          clientEmail: 'invalid-email',
          privateKey: 'test',
        },
      };

      expect(() => NotificationValidator.validateConfig(config as any)).toThrow(ValidationError);
    });
  });

  describe('validateTokens', () => {
    it('should validate valid tokens', () => {
      const tokens = ['token1', 'token2', 'token3'];
      expect(() => NotificationValidator.validateTokens(tokens)).not.toThrow();
    });

    it('should throw for empty array', () => {
      expect(() => NotificationValidator.validateTokens([])).toThrow(ValidationError);
    });

    it('should throw for non-array', () => {
      expect(() => NotificationValidator.validateTokens('not-array' as any)).toThrow(
        ValidationError,
      );
    });

    it('should throw for empty string tokens', () => {
      expect(() => NotificationValidator.validateTokens(['token1', ''])).toThrow(ValidationError);
    });
  });
});

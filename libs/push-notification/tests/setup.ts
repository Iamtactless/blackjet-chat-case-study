import { NodePgDatabase } from '@blackjet/database';
import { vi } from 'vitest';

// Mock Firebase Admin
vi.mock('firebase-admin', () => ({
  default: {
    initializeApp: vi.fn(),
    app: vi.fn(),
    credential: {
      cert: vi.fn(),
    },
    messaging: vi.fn(),
  },
  initializeApp: vi.fn(),
  app: vi.fn(),
  credential: {
    cert: vi.fn(),
  },
  messaging: vi.fn(),
}));

// Mock the entire @blackjet/database module
vi.mock('@blackjet/database', () => {
  const mockReturning = vi.fn().mockReturnValue([{
    id: 'test-notification-id',
    title: 'Test Notification',
    body: 'Test Body',
    totalTokens: 2,
    successCount: 0,
    failureCount: 0,
    status: 'processing',
    createdAt: new Date(),
    updatedAt: new Date(),
  }]);

  const mockInsert = vi.fn().mockReturnValue({
    values: vi.fn().mockReturnValue({
      returning: mockReturning,
    }),
  });

  const mockUpdate = vi.fn().mockReturnValue({
    set: vi.fn().mockReturnValue({
      where: vi.fn().mockReturnValue({
        execute: vi.fn().mockResolvedValue(undefined),
      }),
    }),
  });

  const mockQuery = {
    pushNotifications: {
      findFirst: vi.fn().mockResolvedValue({
        id: 'test-notification-id',
        title: 'Test Notification',
        body: 'Test Body',
        totalTokens: 2,
        successCount: 2,
        failureCount: 0,
        status: 'completed',
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
      findMany: vi.fn().mockResolvedValue([]),
    },
  };

  const mockDb = {
    query: mockQuery,
    insert: mockInsert,
    select: vi.fn().mockReturnValue({
      from: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue([]),
      }),
    }),
    update: mockUpdate,
    delete: vi.fn(),
  } as unknown as NodePgDatabase<Record<string, unknown>>;

  const mockMainClient = {
    getDb: vi.fn().mockReturnValue(mockDb),
    close: vi.fn().mockResolvedValue(undefined),
  };

  const mockPaymentClient = {
    getDb: vi.fn().mockReturnValue(mockDb),
    close: vi.fn().mockResolvedValue(undefined),
  };

  return {
    createDatabaseClient: vi.fn().mockReturnValue({
      main: mockMainClient,
      payment: mockPaymentClient,
      closeAll: vi.fn().mockResolvedValue(undefined),
    }),
    MainSchema: {
      pushNotificationLogs: {},
      pushNotifications: {},
    },
    PaymentSchema: {},
    withTransaction: vi.fn(),
    executeRawQuery: vi.fn(),
    eq: vi.fn(),
  };
});

// Mock pg Pool
vi.mock('pg', () => ({
  Pool: vi.fn().mockImplementation(() => ({
    end: vi.fn().mockResolvedValue(undefined),
    connect: vi.fn().mockResolvedValue({
      query: vi.fn(),
      release: vi.fn(),
    }),
  })),
}));

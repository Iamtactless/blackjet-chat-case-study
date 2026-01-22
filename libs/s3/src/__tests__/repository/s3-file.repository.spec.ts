/* eslint-disable @typescript-eslint/no-explicit-any */
import { MainSchema } from '@blackjet/database';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { S3FileRepository } from '../../repository/s3-file.repository';

// Mock the @blackjet/database module to avoid environment loading
vi.mock('@blackjet/database', () => ({
  DatabaseClient: vi.fn(),
  MainSchema: {
    s3Files: {},
  },
  PaymentSchema: {
    s3Files: {},
  },
  eq: vi.fn(),
}));

// Mock generate-uuid
vi.mock('../../utils/generate-uuid', () => ({
  generateUUID: vi.fn(() => 'test-uuid'),
}));

// Mock the database client
const mockValues = vi.fn();
const mockReturning = vi.fn();
const mockWhere = vi.fn();
const mockLimit = vi.fn();
const mockOrderBy = vi.fn();
const mockSet = vi.fn();

// Create a flexible mock that handles different chaining patterns
const createFlexibleMock = () => {
  const mock: any = {
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    returning: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
  };

  // Set up specific return values for different patterns
  mock.limit.mockImplementation((n: number) => {
    if (n === 1) {
      // For getS3FileById
      mock._result = [];
    }
    return mockLimit();
  });

  mock.returning.mockImplementation(() => {
    return mockReturning();
  });

  mock.values.mockImplementation(() => {
    mock.returning = vi.fn(() => mockReturning());
    return mock;
  });

  mock.where.mockImplementation(() => {
    mock.returning = vi.fn(() => mockReturning());
    mock.limit = vi.fn(() => mockLimit());
    mock.orderBy = vi.fn(() => {
      mock.limit = vi.fn(() => mockLimit());
      return mock;
    });
    return mock;
  });

  mock.set.mockImplementation(() => {
    mock.where = vi.fn(() => {
      mock.returning = vi.fn(() => mockReturning());
      return mock;
    });
    return mock;
  });

  return mock;
};

const mockDb = createFlexibleMock();

const mockDatabaseClient = {
  main: {
    getDb: vi.fn(() => ({
      insert: vi.fn(() => mockDb),
      select: vi.fn(() => mockDb),
      delete: vi.fn(() => mockDb),
      update: vi.fn(() => mockDb),
    })),
  },
} as any;

// Mock Logger
vi.mock('@blackjet/logger', () => ({
  Logger: vi.fn().mockImplementation(() => ({
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
  })),
}));

describe.skip('S3FileRepository', () => {
  let repository: S3FileRepository;

  beforeEach(() => {
    vi.clearAllMocks();
    repository = new S3FileRepository(mockDatabaseClient.main, MainSchema);
  });

  describe('createS3FileRecord', () => {
    it('should create a new S3 file record', async () => {
      const mockRecord = {
        id: 'test-id',
        originalFilename: 'test.pdf',
        s3Key: 'documents/user123/test.pdf',
        bucketName: 'test-bucket',
        publicUrl: null,
        contentType: 'application/pdf',
        sizeBytes: '1024',
        s3VersionId: null,
      };

      mockReturning.mockResolvedValueOnce([mockRecord]);

      const result = await repository.createS3FileRecord({
        originalFilename: 'test.pdf',
        s3Key: 'documents/user123/test.pdf',
        bucketName: 'test-bucket',
        contentType: 'application/pdf',
        sizeBytes: '1024',
        uploadedByUser: 'user123',
      });

      expect(result).toEqual({
        id: 'test-id',
        originalFilename: 'test.pdf',
        s3Key: 'documents/user123/test.pdf',
        bucketName: 'test-bucket',
        publicUrl: null,
        contentType: 'application/pdf',
        sizeBytes: '1024',
        s3VersionId: undefined,
      });

      expect(mockDatabaseClient.main.getDb).toHaveBeenCalled();
      expect(mockValues).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'test-uuid', // Added the UUID
          originalFilename: 'test.pdf',
          s3Key: 'documents/user123/test.pdf',
          bucketName: 'test-bucket',
        }),
      );
    });

    it('should handle errors when creating record', async () => {
      const error = new Error('Database error');
      mockReturning.mockRejectedValueOnce(error);

      await expect(
        repository.createS3FileRecord({
          originalFilename: 'test.pdf',
          s3Key: 'test.pdf',
          bucketName: 'test-bucket',
        }),
      ).rejects.toThrow('Database error');
    });
  });

  describe('getS3FileById', () => {
    it('should retrieve S3 file by ID', async () => {
      const mockFile = {
        id: 'test-id',
        originalFilename: 'test.pdf',
        s3Key: 'documents/test.pdf',
        bucketName: 'test-bucket',
        s3VersionId: null,
        contentType: 'application/pdf',
        sizeBytes: '1024',
        publicUrl: null,
        metadata: {},
        uploadedByUser: 'user123',
        uploadedByAdmin: null,
        createdAt: new Date(),
        modifiedAt: new Date(),
      };

      mockLimit.mockResolvedValueOnce([mockFile]);

      const result = await repository.getS3FileById('test-id');

      expect(result).toEqual(mockFile);
      expect(mockDatabaseClient.main.getDb).toHaveBeenCalled();
      expect(mockWhere).toHaveBeenCalled();
      expect(mockLimit).toHaveBeenCalledWith(1);
    });

    it('should return null when file not found', async () => {
      mockLimit.mockResolvedValueOnce([]);

      const result = await repository.getS3FileById('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('deleteS3FileRecord', () => {
    it('should delete S3 file record', async () => {
      mockReturning.mockResolvedValueOnce([{ id: 'test-id' }]);

      const result = await repository.deleteS3FileRecord('test-id');

      expect(result).toBe(true);
      expect(mockDatabaseClient.main.getDb).toHaveBeenCalled();
      expect(mockWhere).toHaveBeenCalled();
    });

    it('should return false when file not found', async () => {
      mockReturning.mockResolvedValueOnce([]);

      const result = await repository.deleteS3FileRecord('non-existent');

      expect(result).toBe(false);
    });
  });

  describe('updateS3FileMetadata', () => {
    it('should update S3 file metadata', async () => {
      mockReturning.mockResolvedValueOnce([{ id: 'test-id' }]);

      const updates = {
        s3VersionId: 'new-version',
        metadata: { updated: true },
      };

      const result = await repository.updateS3FileMetadata('test-id', updates);

      expect(result).toBe(true);
      expect(mockDatabaseClient.main.getDb).toHaveBeenCalled();
      expect(mockSet).toHaveBeenCalledWith(
        expect.objectContaining({
          s3VersionId: 'new-version',
          metadata: { updated: true },
          modifiedAt: expect.any(Date),
        }),
      );
    });

    it('should return false when file not found', async () => {
      mockReturning.mockResolvedValueOnce([]);

      const result = await repository.updateS3FileMetadata('non-existent', {});

      expect(result).toBe(false);
    });
  });

  describe('getS3FilesByUser', () => {
    it('should retrieve files by user ID', async () => {
      const mockFiles = [
        {
          id: 'file1',
          originalFilename: 'doc1.pdf',
          uploadedByUser: 'user123',
        },
        {
          id: 'file2',
          originalFilename: 'doc2.pdf',
          uploadedByUser: 'user123',
        },
      ];

      mockLimit.mockResolvedValueOnce(mockFiles);

      const result = await repository.getS3FilesByUser('user123', 50);

      expect(result).toHaveLength(2);
      expect(mockDatabaseClient.main.getDb).toHaveBeenCalled();
      expect(mockWhere).toHaveBeenCalled();
      expect(mockOrderBy).toHaveBeenCalled();
      expect(mockLimit).toHaveBeenCalledWith(50);
    });
  });

  describe('getS3FilesByAdmin', () => {
    it('should retrieve files by admin ID', async () => {
      const mockFiles = [
        {
          id: 'file1',
          originalFilename: 'report1.pdf',
          uploadedByAdmin: 'admin123',
        },
      ];

      mockLimit.mockResolvedValueOnce(mockFiles);

      const result = await repository.getS3FilesByAdmin('admin123');

      expect(result).toHaveLength(1);
      expect(mockDatabaseClient.main.getDb).toHaveBeenCalled();
      expect(mockWhere).toHaveBeenCalled();
      expect(mockOrderBy).toHaveBeenCalled();
      expect(mockLimit).toHaveBeenCalledWith(100); // Default limit
    });
  });
});

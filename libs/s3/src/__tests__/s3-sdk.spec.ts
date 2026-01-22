/* eslint-disable @typescript-eslint/no-explicit-any */
import { MainSchema } from '@blackjet/database';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  BucketNotFoundException,
  FileNotFoundException,
  FileValidationException,
} from '../exceptions/s3.exception';
import { S3SDK } from '../s3-sdk';

// Mock AWS SDK
vi.mock('@aws-sdk/client-s3', () => ({
  S3Client: vi.fn().mockImplementation(() => ({
    send: vi.fn(),
  })),
  PutObjectCommand: vi.fn(),
  GetObjectCommand: vi.fn(),
  DeleteObjectCommand: vi.fn(),
  HeadObjectCommand: vi.fn(),
  S3ServiceException: class S3ServiceException extends Error {
    constructor(message: string, public name: string) {
      super(message);
    }
  },
}));

vi.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: vi.fn().mockResolvedValue('https://signed-url.example.com'),
}));

// Mock Logger
vi.mock('@blackjet/logger', () => ({
  Logger: vi.fn().mockImplementation(() => ({
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  })),
}));

// Mock repository
const mockRepository = {
  createS3FileRecord: vi.fn(),
  getS3FileById: vi.fn(),
  deleteS3FileRecord: vi.fn(),
  updateS3FileMetadata: vi.fn(),
  getS3FilesByUser: vi.fn(),
  getS3FilesByAdmin: vi.fn(),
};

vi.mock('../repository/s3-file.repository', () => ({
  S3FileRepository: vi.fn().mockImplementation(() => mockRepository),
}));

vi.mock('@blackjet/database', () => ({
  MainSchema: {
    s3Files: {},
  },
  PaymentSchema: {
    s3Files: {},
  },
}));

describe('S3SDK', () => {
  let s3SDK: S3SDK;
  const mockMainDatabaseClient = {} as any;
  const mockS3Client = {
    send: vi.fn(),
  };

  const config = {
    region: 'us-east-1',
    buckets: {
      documents: 'test-documents-bucket',
      images: 'test-images-bucket',
    },
    database: mockMainDatabaseClient,
    schema: MainSchema,
    defaultSignedUrlExpiry: 3600,
    maxFileSize: 10 * 1024 * 1024, // 10MB
    allowedMimeTypes: ['image/jpeg', 'image/png', 'application/pdf'],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    s3SDK = new S3SDK(config);
    // Access private s3Client for mocking
    (s3SDK as any).s3Client = mockS3Client;
  });

  describe('uploadFile', () => {
    it('should upload file successfully', async () => {
      const uploadOptions = {
        body: Buffer.from('test content'),
        originalFilename: 'test.pdf',
        contentType: 'application/pdf',
        bucketKey: 'documents',
        uploadedByUser: '123e4567-e89b-12d3-a456-426614174000', // Valid UUID
      };

      const mockDbRecord = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        s3Key: 'documents/user123/2023-12-25/test.pdf',
        bucketName: 'test-documents-bucket',
        publicUrl: null,
        originalFilename: 'test.pdf',
        contentType: 'application/pdf',
        sizeBytes: '12',
        s3VersionId: 'version123',
      };

      mockS3Client.send.mockResolvedValueOnce({ VersionId: 'version123' });
      mockRepository.createS3FileRecord.mockResolvedValueOnce(mockDbRecord);

      const result = await s3SDK.uploadFile(uploadOptions);

      expect(result).toEqual(mockDbRecord);
      expect(mockS3Client.send).toHaveBeenCalled();
      expect(mockRepository.createS3FileRecord).toHaveBeenCalledWith(
        expect.objectContaining({
          originalFilename: 'test.pdf',
          bucketName: 'test-documents-bucket',
          contentType: 'application/pdf',
          uploadedByUser: '123e4567-e89b-12d3-a456-426614174000',
        }),
      );
    });

    it('should throw error for invalid bucket key', async () => {
      const uploadOptions = {
        body: Buffer.from('test'),
        originalFilename: 'test.pdf',
        contentType: 'application/pdf',
        bucketKey: 'invalid-bucket',
      };

      await expect(s3SDK.uploadFile(uploadOptions)).rejects.toThrow(BucketNotFoundException);
    });

    it('should throw error for file validation failure', async () => {
      const uploadOptions = {
        body: Buffer.from('x'.repeat(11 * 1024 * 1024)), // 11MB
        originalFilename: 'large.pdf',
        contentType: 'application/pdf',
        bucketKey: 'documents',
      };

      await expect(s3SDK.uploadFile(uploadOptions)).rejects.toThrow(FileValidationException);
    });

    it('should validate MIME type', async () => {
      const uploadOptions = {
        body: Buffer.from('test'),
        originalFilename: 'test.exe',
        contentType: 'application/x-msdownload',
        bucketKey: 'documents',
      };

      await expect(s3SDK.uploadFile(uploadOptions)).rejects.toThrow(FileValidationException);
    });
  });

  describe('getSignedUrl', () => {
    it('should generate signed URL for private file', async () => {
      const fileMetadata = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        originalFilename: 'test.pdf',
        s3Key: 'documents/test.pdf',
        bucketName: 'test-bucket',
        publicUrl: null,
      };

      mockRepository.getS3FileById.mockResolvedValueOnce(fileMetadata);

      const result = await s3SDK.getSignedUrl({ fileId: '123e4567-e89b-12d3-a456-426614174000' });

      expect(result).toBe('https://signed-url.example.com');
      expect(mockRepository.getS3FileById).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
      );
    });

    it('should return public URL if available', async () => {
      const fileMetadata = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        publicUrl: 'https://public-bucket.s3.amazonaws.com/file.pdf',
      };

      mockRepository.getS3FileById.mockResolvedValueOnce(fileMetadata);

      const result = await s3SDK.getSignedUrl({ fileId: '123e4567-e89b-12d3-a456-426614174000' });

      expect(result).toBe('https://public-bucket.s3.amazonaws.com/file.pdf');
    });

    it('should throw error for non-existent file', async () => {
      mockRepository.getS3FileById.mockResolvedValueOnce(null);

      await expect(
        s3SDK.getSignedUrl({ fileId: '987e4567-e89b-12d3-a456-426614174000' }),
      ).rejects.toThrow(FileNotFoundException);
    });

    it('should use custom expiry when provided', async () => {
      const fileMetadata = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        s3Key: 'documents/test.pdf',
        bucketName: 'test-bucket',
        publicUrl: null,
      };

      mockRepository.getS3FileById.mockResolvedValueOnce(fileMetadata);

      await s3SDK.getSignedUrl({ fileId: '123e4567-e89b-12d3-a456-426614174000', expiresIn: 7200 });

      const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');
      expect(getSignedUrl).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({ expiresIn: 7200 }),
      );
    });
  });

  describe('deleteFile', () => {
    it('should delete file from S3 and database', async () => {
      const fileMetadata = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        s3Key: 'documents/test.pdf',
        bucketName: 'test-bucket',
      };

      mockRepository.getS3FileById.mockResolvedValueOnce(fileMetadata);
      mockS3Client.send.mockResolvedValueOnce({});
      mockRepository.deleteS3FileRecord.mockResolvedValueOnce(true);

      const result = await s3SDK.deleteFile({ fileId: '123e4567-e89b-12d3-a456-426614174000' });

      expect(result).toBe(true);
      expect(mockS3Client.send).toHaveBeenCalled();
      expect(mockRepository.deleteS3FileRecord).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
      );
    });

    it('should return false for non-existent file', async () => {
      mockRepository.getS3FileById.mockResolvedValueOnce(null);

      const result = await s3SDK.deleteFile({ fileId: '987e4567-e89b-12d3-a456-426614174000' });

      expect(result).toBe(false);
      expect(mockS3Client.send).not.toHaveBeenCalled();
    });
  });

  describe('fileExists', () => {
    it('should return true for existing file', async () => {
      const fileMetadata = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        s3Key: 'documents/test.pdf',
        bucketName: 'test-bucket',
      };

      mockRepository.getS3FileById.mockResolvedValueOnce(fileMetadata);
      mockS3Client.send.mockResolvedValueOnce({});

      const result = await s3SDK.fileExists({ fileId: '123e4567-e89b-12d3-a456-426614174000' });

      expect(result).toBe(true);
    });

    it('should return false for non-existent file in database', async () => {
      mockRepository.getS3FileById.mockResolvedValueOnce(null);

      const result = await s3SDK.fileExists({ fileId: '987e4567-e89b-12d3-a456-426614174000' });

      expect(result).toBe(false);
    });

    it('should return false for file not in S3', async () => {
      const fileMetadata = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        s3Key: 'documents/test.pdf',
        bucketName: 'test-bucket',
      };

      mockRepository.getS3FileById.mockResolvedValueOnce(fileMetadata);

      const { S3ServiceException } = await import('@aws-sdk/client-s3');
      // @ts-expect-error - Mocking S3ServiceException
      const error = new S3ServiceException('Not Found');
      error.name = 'NotFound';
      mockS3Client.send.mockRejectedValueOnce(error);

      const result = await s3SDK.fileExists({ fileId: '123e4567-e89b-12d3-a456-426614174000' });

      expect(result).toBe(false);
    });
  });

  describe('getFileMetadata', () => {
    it('should retrieve file metadata', async () => {
      const fileMetadata = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        originalFilename: 'test.pdf',
      };

      mockRepository.getS3FileById.mockResolvedValueOnce(fileMetadata);

      const result = await s3SDK.getFileMetadata('123e4567-e89b-12d3-a456-426614174000');

      expect(result).toEqual(fileMetadata);
      expect(mockRepository.getS3FileById).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
      );
    });
  });

  describe('batchUpload', () => {
    it('should upload multiple files', async () => {
      const batchOptions = {
        files: [
          {
            body: Buffer.from('content1'),
            originalFilename: 'file1.pdf',
            contentType: 'application/pdf',
            bucketKey: 'documents',
          },
          {
            body: Buffer.from('content2'),
            originalFilename: 'file2.jpg',
            contentType: 'image/jpeg',
            bucketKey: 'images',
          },
        ],
        uploadedByUser: '123e4567-e89b-12d3-a456-426614174000',
      };

      const mockResults = [
        { id: 'file1', originalFilename: 'file1.pdf' },
        { id: 'file2', originalFilename: 'file2.jpg' },
      ];

      mockS3Client.send.mockResolvedValue({ VersionId: 'version123' });
      mockRepository.createS3FileRecord
        .mockResolvedValueOnce(mockResults[0])
        .mockResolvedValueOnce(mockResults[1]);

      const result = await s3SDK.batchUpload(batchOptions);

      expect(result.successful).toHaveLength(2);
      expect(result.failed).toHaveLength(0);
      expect(mockS3Client.send).toHaveBeenCalledTimes(2);
    });

    it('should handle partial failures in batch upload', async () => {
      const batchOptions = {
        files: [
          {
            body: Buffer.from('content1'),
            originalFilename: 'file1.pdf',
            contentType: 'application/pdf',
            bucketKey: 'documents',
          },
          {
            body: Buffer.from('content2'),
            originalFilename: 'file2.exe',
            contentType: 'application/x-msdownload', // Not allowed
            bucketKey: 'documents',
          },
        ],
        uploadedByUser: '123e4567-e89b-12d3-a456-426614174000',
      };

      mockS3Client.send.mockResolvedValueOnce({ VersionId: 'version123' });
      mockRepository.createS3FileRecord.mockResolvedValueOnce({
        id: 'file1',
        originalFilename: 'file1.pdf',
      });

      const result = await s3SDK.batchUpload(batchOptions);

      expect(result.successful).toHaveLength(1);
      expect(result.failed).toHaveLength(1);
      expect(result.failed[0].originalFilename).toBe('file2.exe');
    });
  });
});

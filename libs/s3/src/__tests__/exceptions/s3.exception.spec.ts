import { describe, expect, it } from 'vitest';

import {
  AuthenticationRequiredException,
  BucketNotFoundException,
  DatabaseOperationException,
  DataInconsistencyException,
  FileNotFoundException,
  FileSizeExceededException,
  FileTypeNotAllowedException,
  FileValidationException,
  isS3Exception,
  isSpecificS3Exception,
  S3Exception,
  S3OperationException,
} from '../../exceptions/s3.exception';

describe('S3 Exceptions', () => {
  describe('S3Exception', () => {
    it('should create base exception with all properties', () => {
      const exception = new S3Exception('Test error', 'TEST_ERROR', 400, { foo: 'bar' });

      expect(exception.message).toBe('Test error');
      expect(exception.code).toBe('TEST_ERROR');
      expect(exception.statusCode).toBe(400);
      expect(exception.details).toEqual({ foo: 'bar' });
      expect(exception.name).toBe('S3Exception');
    });

    it('should use default status code 500', () => {
      const exception = new S3Exception('Test error', 'TEST_ERROR');
      expect(exception.statusCode).toBe(500);
    });
  });

  describe('FileNotFoundException', () => {
    it('should create exception with file ID', () => {
      const exception = new FileNotFoundException('file123');

      expect(exception.message).toBe('File not found with ID: file123');
      expect(exception.code).toBe('FILE_NOT_FOUND');
      expect(exception.statusCode).toBe(404);
      expect(exception.details).toEqual({ fileId: 'file123' });
    });

    it('should include additional details', () => {
      const exception = new FileNotFoundException('file123', { extra: 'info' });
      expect(exception.details).toEqual({ fileId: 'file123', extra: 'info' });
    });
  });

  describe('BucketNotFoundException', () => {
    it('should create exception with bucket key', () => {
      const exception = new BucketNotFoundException('invalid-bucket');

      expect(exception.message).toBe('Bucket configuration not found for key: invalid-bucket');
      expect(exception.code).toBe('BUCKET_NOT_FOUND');
      expect(exception.statusCode).toBe(400);
      expect(exception.details).toEqual({ bucketKey: 'invalid-bucket' });
    });
  });

  describe('FileValidationException', () => {
    it('should create exception with validation errors', () => {
      const errors = ['File too large', 'Invalid type'];
      const exception = new FileValidationException(errors);

      expect(exception.message).toBe('File validation failed: File too large, Invalid type');
      expect(exception.code).toBe('FILE_VALIDATION_FAILED');
      expect(exception.statusCode).toBe(400);
      expect(exception.details).toEqual({ errors });
    });
  });

  describe('FileSizeExceededException', () => {
    it('should create exception with size details', () => {
      const exception = new FileSizeExceededException(15000000, 10000000);

      expect(exception.message).toBe(
        'File size (15000000 bytes) exceeds maximum allowed size (10000000 bytes)',
      );
      expect(exception.code).toBe('FILE_SIZE_EXCEEDED');
      expect(exception.statusCode).toBe(400);
      expect(exception.details).toEqual({ actualSize: 15000000, maxSize: 10000000 });
    });
  });

  describe('FileTypeNotAllowedException', () => {
    it('should create exception with type details', () => {
      const allowedTypes = ['image/jpeg', 'image/png'];
      const exception = new FileTypeNotAllowedException('video/mp4', allowedTypes);

      expect(exception.message).toBe(
        "File type 'video/mp4' is not allowed. Allowed types: image/jpeg, image/png",
      );
      expect(exception.code).toBe('FILE_TYPE_NOT_ALLOWED');
      expect(exception.statusCode).toBe(400);
      expect(exception.details).toEqual({ mimeType: 'video/mp4', allowedTypes });
    });
  });

  describe('S3OperationException', () => {
    it('should create exception with operation details', () => {
      const originalError = new Error('Network timeout');
      const exception = new S3OperationException('upload', originalError);

      expect(exception.message).toBe("S3 operation 'upload' failed: Network timeout");
      expect(exception.code).toBe('S3_OPERATION_FAILED');
      expect(exception.statusCode).toBe(500);
      expect(exception.details).toEqual({
        operation: 'upload',
        originalError: 'Network timeout',
      });
    });
  });

  describe('DatabaseOperationException', () => {
    it('should create exception with database operation details', () => {
      const originalError = new Error('Connection lost');
      const exception = new DatabaseOperationException('insert', originalError);

      expect(exception.message).toBe("Database operation 'insert' failed: Connection lost");
      expect(exception.code).toBe('DATABASE_OPERATION_FAILED');
      expect(exception.statusCode).toBe(500);
      expect(exception.details).toEqual({
        operation: 'insert',
        originalError: 'Connection lost',
      });
    });
  });

  describe('AuthenticationRequiredException', () => {
    it('should create authentication exception', () => {
      const exception = new AuthenticationRequiredException();

      expect(exception.message).toBe('Either uploadedByUser or uploadedByAdmin must be provided');
      expect(exception.code).toBe('AUTHENTICATION_REQUIRED');
      expect(exception.statusCode).toBe(401);
    });
  });

  describe('DataInconsistencyException', () => {
    it('should create data inconsistency exception', () => {
      const exception = new DataInconsistencyException('File exists in DB but not in S3');

      expect(exception.message).toBe(
        'Data inconsistency detected: File exists in DB but not in S3',
      );
      expect(exception.code).toBe('DATA_INCONSISTENCY');
      expect(exception.statusCode).toBe(500);
    });
  });

  describe('Type Guards', () => {
    it('should identify S3Exception instances', () => {
      const s3Exception = new FileNotFoundException('file123');
      const regularError = new Error('Regular error');

      expect(isS3Exception(s3Exception)).toBe(true);
      expect(isS3Exception(regularError)).toBe(false);
      expect(isS3Exception(null)).toBe(false);
      expect(isS3Exception(undefined)).toBe(false);
    });

    it('should identify specific S3Exception types', () => {
      const fileNotFound = new FileNotFoundException('file123');
      const bucketNotFound = new BucketNotFoundException('bucket');

      expect(isSpecificS3Exception(fileNotFound, FileNotFoundException)).toBe(true);
      expect(isSpecificS3Exception(fileNotFound, BucketNotFoundException)).toBe(false);
      expect(isSpecificS3Exception(bucketNotFound, BucketNotFoundException)).toBe(true);
      expect(isSpecificS3Exception(new Error('test'), FileNotFoundException)).toBe(false);
    });
  });
});

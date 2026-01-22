import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import {
  sanitizeFilename,
  generateUniqueFilename,
  generateDatePath,
  generateTimePath,
  generateS3Key,
  extractFilenameFromKey,
  extractBucketKeyFromKey,
} from '../../utils/key-generator';

describe('Key Generator', () => {
  describe('sanitizeFilename', () => {
    it('should sanitize filenames correctly', () => {
      expect(sanitizeFilename('My Document.pdf')).toBe('my_document.pdf');
      expect(sanitizeFilename('file@#$%name.txt')).toBe('filename.txt');
      expect(sanitizeFilename('   spaces   .doc')).toBe('spaces_.doc');
      expect(sanitizeFilename('multiple___underscores.txt')).toBe('multiple_underscores.txt');
      expect(sanitizeFilename('..leading-dots..')).toBe('leading-dots');
    });
  });

  describe('generateUniqueFilename', () => {
    it('should generate unique filename with UUID', () => {
      const result = generateUniqueFilename('document.pdf');
      expect(result).toMatch(/^document_[a-f0-9]{8}\.pdf$/);
    });

    it('should handle files without extension', () => {
      const result = generateUniqueFilename('README');
      expect(result).toMatch(/^readme_[a-f0-9]{8}$/);
    });
  });

  describe('generateDatePath', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2023-12-25'));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should generate date path in YYYY/MM/DD format', () => {
      expect(generateDatePath()).toBe('2023/12/25');
    });
  });

  describe('generateTimePath', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2023-12-25T14:30:00'));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should generate time path in YYYY/MM/DD/HH format', () => {
      expect(generateTimePath()).toBe('2023/12/25/14');
    });
  });

  describe('generateS3Key', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2023-12-25'));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should generate basic S3 key with defaults', () => {
      const key = generateS3Key({
        bucketKey: 'documents',
        filename: 'report.pdf',
      });
      expect(key).toBe('documents/anonymous/2023-12-25/report.pdf');
    });

    it('should include user ID when provided', () => {
      const key = generateS3Key({
        bucketKey: 'invoices',
        filename: 'invoice.pdf',
        userId: 'user123',
      });
      expect(key).toBe('invoices/user123/2023-12-25/invoice.pdf');
    });

    it('should include custom folder', () => {
      const key = generateS3Key({
        bucketKey: 'uploads',
        filename: 'image.png',
        userId: 'user456',
        folder: 'profile-pictures',
      });
      expect(key).toBe('uploads/user456/2023-12-25/profile-pictures/image.png');
    });

    it('should handle folder with slashes', () => {
      const key = generateS3Key({
        bucketKey: 'uploads',
        filename: 'file.txt',
        folder: '/nested/folder/',
      });
      expect(key).toBe('uploads/anonymous/2023-12-25/nested/folder/file.txt');
    });

    it('should use time path when specified', () => {
      vi.setSystemTime(new Date('2023-12-25T14:30:00'));
      const key = generateS3Key({
        bucketKey: 'logs',
        filename: 'app.log',
        useTimePath: true,
      });
      expect(key).toBe('logs/anonymous/2023/12/25/14/app.log');
    });

    it('should add timestamp prefix when specified', () => {
      const key = generateS3Key({
        bucketKey: 'backups',
        filename: 'backup.zip',
        useTimestamp: true,
      });
      expect(key).toMatch(/^backups\/anonymous\/2023-12-25\/\d+_backup\.zip$/);
    });

    it('should generate unique filename when specified', () => {
      const key = generateS3Key({
        bucketKey: 'temp',
        filename: 'data.json',
        useUniqueId: true,
      });
      expect(key).toMatch(/^temp\/anonymous\/2023-12-25\/data_[a-f0-9]{8}\.json$/);
    });

    it('should disable date path when specified', () => {
      const key = generateS3Key({
        bucketKey: 'static',
        filename: 'logo.png',
        useDatePath: false,
      });
      expect(key).toBe('static/anonymous/logo.png');
    });
  });

  describe('extractFilenameFromKey', () => {
    it('should extract filename from S3 key', () => {
      expect(extractFilenameFromKey('documents/user123/2023-12-25/report.pdf')).toBe('report.pdf');
      expect(extractFilenameFromKey('uploads/image.png')).toBe('image.png');
      expect(extractFilenameFromKey('single')).toBe('single');
      expect(extractFilenameFromKey('')).toBe('');
    });
  });

  describe('extractBucketKeyFromKey', () => {
    it('should extract bucket key from S3 key', () => {
      expect(extractBucketKeyFromKey('documents/user123/2023-12-25/report.pdf')).toBe('documents');
      expect(extractBucketKeyFromKey('uploads/image.png')).toBe('uploads');
      expect(extractBucketKeyFromKey('single')).toBe('single');
      expect(extractBucketKeyFromKey('')).toBe('');
    });
  });
});

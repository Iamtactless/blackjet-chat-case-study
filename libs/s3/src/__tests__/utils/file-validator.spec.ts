import { describe, expect, it } from 'vitest';

import {
  FILE_SIZE_LIMITS,
  formatFileSize,
  getFileExtension,
  getMimeTypeCategory,
  validateFile,
  validateFilename,
  validateFileSize,
  validateMimeType,
} from '../../utils/file-validator';

describe('File Validator', () => {
  describe('getFileExtension', () => {
    it('should extract file extension correctly', () => {
      expect(getFileExtension('test.pdf')).toBe('pdf');
      expect(getFileExtension('document.docx')).toBe('docx');
      expect(getFileExtension('image.png')).toBe('png');
      expect(getFileExtension('file.with.dots.txt')).toBe('txt');
      expect(getFileExtension('noextension')).toBe('');
    });
  });

  describe('getMimeTypeCategory', () => {
    it('should categorize MIME types correctly', () => {
      expect(getMimeTypeCategory('image/jpeg')).toBe('images');
      expect(getMimeTypeCategory('application/pdf')).toBe('documents');
      expect(getMimeTypeCategory('video/mp4')).toBe('videos');
      expect(getMimeTypeCategory('audio/mpeg')).toBe('audio');
      expect(getMimeTypeCategory('application/unknown')).toBe('other');
    });
  });

  describe('validateFileSize', () => {
    it('should validate file size with explicit max size', () => {
      const result = validateFileSize(1024 * 1024, 5 * 1024 * 1024); // 1MB file, 5MB limit
      expect(result.valid).toBe(true);
      expect(result.maxSize).toBe(5 * 1024 * 1024);
    });

    it('should reject files exceeding size limit', () => {
      const result = validateFileSize(10 * 1024 * 1024, 5 * 1024 * 1024); // 10MB file, 5MB limit
      expect(result.valid).toBe(false);
      expect(result.message).toContain('exceeds maximum allowed size');
    });

    it('should use MIME type category limits when no explicit max size', () => {
      const imageResult = validateFileSize(5 * 1024 * 1024, undefined, 'image/jpeg');
      expect(imageResult.valid).toBe(true);
      expect(imageResult.maxSize).toBe(FILE_SIZE_LIMITS.image);

      const videoResult = validateFileSize(600 * 1024 * 1024, undefined, 'video/mp4');
      expect(videoResult.valid).toBe(false);
      expect(videoResult.maxSize).toBe(FILE_SIZE_LIMITS.video);
    });

    it('should use default limit when no size or MIME type provided', () => {
      const result = validateFileSize(50 * 1024 * 1024);
      expect(result.valid).toBe(true);
      expect(result.maxSize).toBe(FILE_SIZE_LIMITS.default);
    });
  });

  describe('validateMimeType', () => {
    it('should allow any MIME type when no restrictions', () => {
      const result = validateMimeType('application/anything');
      expect(result.valid).toBe(true);
      expect(result.message).toBeUndefined();
    });

    it('should validate against allowed types', () => {
      const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];

      const validResult = validateMimeType('image/jpeg', allowedTypes);
      expect(validResult.valid).toBe(true);

      const invalidResult = validateMimeType('video/mp4', allowedTypes);
      expect(invalidResult.valid).toBe(false);
      expect(invalidResult.message).toContain('not allowed');
    });
  });

  describe('validateFilename', () => {
    it('should accept valid filenames', () => {
      const validNames = ['document.pdf', 'my-file_123.txt', 'photo (1).jpg', 'data 2023.xlsx'];

      validNames.forEach(name => {
        const result = validateFilename(name);
        expect(result.valid).toBe(true);
        expect(result.message).toBeUndefined();
      });
    });

    it('should reject empty filenames', () => {
      const result = validateFilename('');
      expect(result.valid).toBe(false);
      expect(result.message).toContain('empty');
    });

    it('should reject filenames with invalid characters', () => {
      const invalidNames = [
        'file<name>.txt',
        'file>name.txt',
        'file:name.txt',
        'file"name.txt',
        'file|name.txt',
        'file?name.txt',
        'file*name.txt',
      ];

      invalidNames.forEach(name => {
        const result = validateFilename(name);
        expect(result.valid).toBe(false);
        expect(result.message).toContain('invalid characters');
      });
    });

    it('should reject reserved system names', () => {
      const reservedNames = ['con', 'prn', 'aux', 'nul', 'com1', 'lpt1'];

      reservedNames.forEach(name => {
        const result = validateFilename(name);
        expect(result.valid).toBe(false);
        expect(result.message).toContain('reserved');
      });
    });

    it('should reject filenames that are too long', () => {
      const longName = 'a'.repeat(256) + '.txt';
      const result = validateFilename(longName);
      expect(result.valid).toBe(false);
      expect(result.message).toContain('too long');
    });
  });

  describe('formatFileSize', () => {
    it('should format file sizes correctly', () => {
      expect(formatFileSize(0)).toBe('0 Bytes');
      expect(formatFileSize(1024)).toBe('1.00 KB');
      expect(formatFileSize(1024 * 1024)).toBe('1.00 MB');
      expect(formatFileSize(1.5 * 1024 * 1024)).toBe('1.50 MB');
      expect(formatFileSize(1024 * 1024 * 1024)).toBe('1.00 GB');
    });
  });

  describe('validateFile', () => {
    it('should validate all file properties', () => {
      const options = {
        filename: 'test.pdf',
        mimeType: 'application/pdf',
        sizeInBytes: 1024 * 1024, // 1MB
        allowedMimeTypes: ['application/pdf', 'image/jpeg'],
        maxFileSize: 10 * 1024 * 1024, // 10MB
      };

      const result = validateFile(options);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should collect all validation errors', () => {
      const options = {
        filename: 'con.txt', // Reserved name
        mimeType: 'video/mp4', // Not allowed
        sizeInBytes: 20 * 1024 * 1024, // 20MB
        allowedMimeTypes: ['application/pdf', 'image/jpeg'],
        maxFileSize: 10 * 1024 * 1024, // 10MB limit
      };

      const result = validateFile(options);
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors.some(e => e.includes('reserved'))).toBe(true);
      expect(result.errors.some(e => e.includes('not allowed'))).toBe(true);
      expect(result.errors.some(e => e.includes('exceeds'))).toBe(true);
    });
  });
});

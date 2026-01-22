import { z } from 'zod';

/**
 * File validation utilities
 */

/**
 * Common MIME types grouped by category
 */
export const MIME_TYPES: {
  images: string[];
  documents: string[];
  videos: string[];
  audio: string[];
} = {
  images: [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'image/webp',
    'image/svg+xml',
    'image/bmp',
  ],
  documents: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
    'text/plain',
    'text/csv',
  ],
  videos: [
    'video/mp4',
    'video/mpeg',
    'video/quicktime',
    'video/x-msvideo', // .avi
    'video/webm',
  ],
  audio: [
    'audio/mpeg', // .mp3
    'audio/wav',
    'audio/ogg',
    'audio/webm',
    'audio/aac',
  ],
};

/**
 * File size limits in bytes
 */
export const FILE_SIZE_LIMITS = {
  image: 10 * 1024 * 1024, // 10 MB
  document: 50 * 1024 * 1024, // 50 MB
  video: 500 * 1024 * 1024, // 500 MB
  audio: 100 * 1024 * 1024, // 100 MB
  images: 10 * 1024 * 1024, // 10 MB - same as image
  documents: 50 * 1024 * 1024, // 50 MB - same as document
  videos: 500 * 1024 * 1024, // 500 MB - same as video
  default: 100 * 1024 * 1024, // 100 MB
} as const;

/**
 * Get file extension from filename
 */
export function getFileExtension(filename: string): string {
  const parts = filename.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
}

/**
 * Get MIME type category
 */
export function getMimeTypeCategory(mimeType: string): keyof typeof MIME_TYPES | 'other' {
  for (const [category, types] of Object.entries(MIME_TYPES)) {
    if (types.includes(mimeType)) {
      return category as keyof typeof MIME_TYPES;
    }
  }
  return 'other';
}

/**
 * Validate file size
 */
export function validateFileSize(
  sizeInBytes: number,
  maxSize?: number,
  mimeType?: string,
): { valid: boolean; maxSize: number; message?: string } {
  let limit = maxSize;

  if (!limit && mimeType) {
    const category = getMimeTypeCategory(mimeType);
    limit = FILE_SIZE_LIMITS[category as keyof typeof FILE_SIZE_LIMITS] || FILE_SIZE_LIMITS.default;
  }

  if (!limit) {
    limit = FILE_SIZE_LIMITS.default;
  }

  const valid = sizeInBytes <= limit;

  return {
    valid,
    maxSize: limit,
    message: valid
      ? undefined
      : `File size (${formatFileSize(sizeInBytes)}) exceeds maximum allowed size (${formatFileSize(
          limit,
        )})`,
  };
}

/**
 * Validate MIME type
 */
export function validateMimeType(
  mimeType: string,
  allowedTypes?: string[],
): { valid: boolean; message?: string } {
  if (!allowedTypes || allowedTypes.length === 0) {
    return { valid: true };
  }

  const valid = allowedTypes.includes(mimeType);

  return {
    valid,
    message: valid
      ? undefined
      : `File type '${mimeType}' is not allowed. Allowed types: ${allowedTypes.join(', ')}`,
  };
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  if (bytes === 0) return '0 Bytes';

  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const size = bytes / Math.pow(1024, i);

  return `${size.toFixed(2)} ${sizes[i]}`;
}

/**
 * Validate filename
 */
export function validateFilename(filename: string): { valid: boolean; message?: string } {
  // Check for empty filename
  if (!filename || filename.trim().length === 0) {
    return { valid: false, message: 'Filename cannot be empty' };
  }

  // Check for invalid characters
  // eslint-disable-next-line no-control-regex
  const invalidChars = /[<>:"|?*\x00-\x1f]/;
  if (invalidChars.test(filename)) {
    return { valid: false, message: 'Filename contains invalid characters' };
  }

  // Check for reserved names (Windows)
  const reservedNames = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\..*)?$/i;
  if (reservedNames.test(filename)) {
    return { valid: false, message: 'Filename uses a reserved system name' };
  }

  // Check filename length
  if (filename.length > 255) {
    return { valid: false, message: 'Filename is too long (max 255 characters)' };
  }

  return { valid: true };
}

/**
 * Comprehensive file validation
 */
export interface FileValidationOptions {
  filename: string;
  mimeType: string;
  sizeInBytes: number;
  allowedMimeTypes?: string[];
  maxFileSize?: number;
}

export interface FileValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateFile(options: FileValidationOptions): FileValidationResult {
  const errors: string[] = [];

  // Validate filename
  const filenameValidation = validateFilename(options.filename);
  if (!filenameValidation.valid && filenameValidation.message) {
    errors.push(filenameValidation.message);
  }

  // Validate MIME type
  const mimeTypeValidation = validateMimeType(options.mimeType, options.allowedMimeTypes);
  if (!mimeTypeValidation.valid && mimeTypeValidation.message) {
    errors.push(mimeTypeValidation.message);
  }

  // Validate file size
  const sizeValidation = validateFileSize(
    options.sizeInBytes,
    options.maxFileSize,
    options.mimeType,
  );
  if (!sizeValidation.valid && sizeValidation.message) {
    errors.push(sizeValidation.message);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Zod schema for file validation
 */
export const fileValidationSchema = z.object({
  filename: z.string().min(1).max(255),
  mimeType: z.string().min(1),
  sizeInBytes: z.number().positive(),
  allowedMimeTypes: z.array(z.string()).optional(),
  maxFileSize: z.number().positive().optional(),
});

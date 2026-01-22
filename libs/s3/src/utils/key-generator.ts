import { randomUUID } from 'crypto';

/**
 * Utility functions for generating S3 keys
 */

/**
 * Sanitize a filename for use in S3 keys
 * - Removes special characters except dots, dashes, and underscores
 * - Replaces spaces with underscores
 * - Converts to lowercase
 */
export function sanitizeFilename(filename: string): string {
  return filename
    .trim() // Remove leading/trailing spaces first
    .toLowerCase()
    .replace(/\s+/g, '_') // Replace spaces with underscores
    .replace(/[^a-z0-9._-]/g, '') // Remove special characters
    .replace(/_{2,}/g, '_') // Replace multiple underscores with single
    .replace(/^[._-]+|[._-]+$/g, ''); // Remove leading/trailing special chars
}

/**
 * Generate a unique filename by appending a UUID
 */
export function generateUniqueFilename(originalFilename: string): string {
  const lastDotIndex = originalFilename.lastIndexOf('.');
  const hasExtension = lastDotIndex > 0;
  const extension = hasExtension ? originalFilename.substring(lastDotIndex + 1) : '';
  const nameWithoutExt = hasExtension
    ? originalFilename.substring(0, lastDotIndex)
    : originalFilename;
  const sanitizedName = sanitizeFilename(nameWithoutExt);
  const uniqueId = randomUUID().split('-')[0]; // Use first part of UUID for brevity

  return extension ? `${sanitizedName}_${uniqueId}.${extension}` : `${sanitizedName}_${uniqueId}`;
}

/**
 * Generate a dated folder structure
 * Returns format: YYYY/MM/DD
 */
export function generateDatePath(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}/${month}/${day}`;
}

/**
 * Generate a time-based folder structure
 * Returns format: YYYY/MM/DD/HH
 */
export function generateTimePath(): string {
  const datePath = generateDatePath();
  const hour = String(new Date().getHours()).padStart(2, '0');

  return `${datePath}/${hour}`;
}

/**
 * Generate S3 key with various patterns
 */
export interface KeyGeneratorOptions {
  bucketKey: string;
  filename: string;
  userId?: string;
  folder?: string;
  useTimestamp?: boolean;
  useUniqueId?: boolean;
  useDatePath?: boolean;
  useTimePath?: boolean;
}

export function generateS3Key(options: KeyGeneratorOptions): string {
  const {
    bucketKey,
    filename,
    userId = 'anonymous',
    folder,
    useTimestamp = false,
    useUniqueId = false,
    useDatePath = true,
    useTimePath = false,
  } = options;

  const pathComponents: string[] = [bucketKey];

  // Add user ID
  pathComponents.push(userId);

  // Add date/time path
  if (useTimePath) {
    pathComponents.push(generateTimePath());
  } else if (useDatePath) {
    pathComponents.push(generateDatePath().replace(/\//g, '-')); // Use dashes for single level
  }

  // Add custom folder if provided
  if (folder) {
    const cleanFolder = folder.replace(/^\/|\/$/g, ''); // Remove leading/trailing slashes
    if (cleanFolder) {
      pathComponents.push(cleanFolder);
    }
  }

  // Process filename
  let processedFilename = filename;
  if (useUniqueId) {
    processedFilename = generateUniqueFilename(filename);
  } else {
    processedFilename = sanitizeFilename(filename);
  }

  // Add timestamp prefix if requested
  if (useTimestamp) {
    const timestamp = Date.now();
    processedFilename = `${timestamp}_${processedFilename}`;
  }

  pathComponents.push(processedFilename);

  return pathComponents.join('/');
}

/**
 * Extract filename from S3 key
 */
export function extractFilenameFromKey(s3Key: string): string {
  const parts = s3Key.split('/');
  return parts[parts.length - 1] || '';
}

/**
 * Extract bucket key from S3 key (first component)
 */
export function extractBucketKeyFromKey(s3Key: string): string {
  const parts = s3Key.split('/');
  return parts[0] || '';
}

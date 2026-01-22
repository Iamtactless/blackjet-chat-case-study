// Main SDK export
export { S3SDK } from './s3-sdk';

// Interface exports
export {
  type BatchUploadOptions,
  type BatchUploadResult,
  type DeleteFileOptions,
  deleteFileOptionsSchema,
  type FileExistsOptions,
  fileExistsOptionsSchema,
  type IS3SDK,
  // Configuration
  type S3Credentials,
  // Data types
  type S3FileMetadata,
  type S3SDKConfig,
  type SignedUrlOptions,
  signedUrlOptionsSchema,
  // Operations
  type UploadFileOptions,
  // Validation schemas
  uploadFileOptionsSchema,
  type UploadFileResult,
} from './interfaces/s3.interface';

// Repository export (for advanced usage)
export { S3FileRepository } from './repository/s3-file.repository';

// Utility exports
export {
  FILE_SIZE_LIMITS,
  type FileValidationOptions,
  type FileValidationResult,
  fileValidationSchema,
  formatFileSize,
  getFileExtension,
  getMimeTypeCategory,
  // File validation
  MIME_TYPES,
  validateFile,
  validateFilename,
  validateFileSize,
  validateMimeType,
} from './utils/file-validator';
export {
  extractBucketKeyFromKey,
  extractFilenameFromKey,
  generateDatePath,
  generateS3Key,
  generateTimePath,
  generateUniqueFilename,
  type KeyGeneratorOptions,
  // Key generation
  sanitizeFilename,
} from './utils/key-generator';

// Exception exports
export {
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
} from './exceptions/s3.exception';

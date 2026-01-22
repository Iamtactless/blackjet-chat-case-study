import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from '@aws-sdk/client-s3';
// cspell:ignore presigner
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Logger } from '@blackjet/logger';

import {
  BucketNotFoundException,
  FileNotFoundException,
  FileValidationException,
} from './exceptions/s3.exception';
import {
  BatchUploadOptions,
  BatchUploadResult,
  DeleteFileOptions,
  FileExistsOptions,
  IS3SDK,
  S3FileMetadata,
  S3SDKConfig,
  SignedUrlOptions,
  UploadFileOptions,
  UploadFileResult,
  deleteFileOptionsSchema,
  fileExistsOptionsSchema,
  signedUrlOptionsSchema,
  uploadFileOptionsSchema,
} from './interfaces/s3.interface';
import { S3FileRepository } from './repository/s3-file.repository';
import { validateFile } from './utils/file-validator';

export class S3SDK implements IS3SDK {
  private readonly logger = new Logger('S3SDK');
  private readonly s3Client: S3Client;
  private readonly repository: S3FileRepository;
  private readonly config: S3SDKConfig;

  constructor(config: S3SDKConfig) {
    this.config = {
      ...config,
      defaultSignedUrlExpiry: config.defaultSignedUrlExpiry || 604800, // 7 days
    };

    // Initialize S3 client
    this.s3Client = new S3Client({
      region: config.region,
      credentials: config.credentials,
    });

    // Initialize repository
    this.repository = new S3FileRepository(config.database, config.schema);

    this.logger.info('S3SDK initialized', {
      region: config.region,
      buckets: Object.keys(config.buckets),
    });
  }

  /**
   * Upload a file to S3 and track it in the database
   */
  async uploadFile(options: UploadFileOptions): Promise<UploadFileResult> {
    try {
      // Validate options
      const validatedOptions = uploadFileOptionsSchema.parse(options);

      const bucket = this.config.buckets[validatedOptions.bucketKey];
      if (!bucket) {
        throw new BucketNotFoundException(validatedOptions.bucketKey);
      }

      // Calculate file size
      const sizeInBytes =
        validatedOptions.body instanceof Buffer
          ? validatedOptions.body.length
          : Buffer.byteLength(validatedOptions.body);

      // Validate file
      const validation = validateFile({
        filename: validatedOptions.originalFilename,
        mimeType: validatedOptions.contentType,
        sizeInBytes,
        allowedMimeTypes: this.config.allowedMimeTypes,
        maxFileSize: this.config.maxFileSize,
      });

      if (!validation.valid) {
        throw new FileValidationException(validation.errors);
      }

      // Generate S3 key
      const s3Key = validatedOptions.s3Key || this.generateS3Key(validatedOptions);

      // Upload to S3
      const command = new PutObjectCommand({
        Bucket: bucket,
        Key: s3Key,
        Body: validatedOptions.body,
        ContentType: validatedOptions.contentType,
        Metadata: validatedOptions.metadata,
      });

      this.logger.info('Uploading file to S3', {
        bucket,
        key: s3Key,
        contentType: validatedOptions.contentType,
      });

      const response = await this.s3Client.send(command);

      // Convert size to string for database
      const sizeBytes = sizeInBytes.toString();

      // Determine if this is a public bucket (for now, we'll consider all buckets private)
      // This can be enhanced later with bucket policy checks
      const isPublicBucket = false;
      const publicUrl = isPublicBucket
        ? `https://${bucket}.s3.${this.config.region}.amazonaws.com/${s3Key}`
        : null;

      // Save to database
      const dbRecord = await this.repository.createS3FileRecord({
        originalFilename: validatedOptions.originalFilename,
        s3Key,
        bucketName: bucket,
        s3VersionId: response.VersionId,
        contentType: validatedOptions.contentType,
        sizeBytes,
        publicUrl: publicUrl ?? undefined,
        metadata: validatedOptions.metadata,
        uploadedByUser: validatedOptions.uploadedByUser,
        uploadedByAdmin: validatedOptions.uploadedByAdmin,
      });

      this.logger.info('File uploaded successfully', {
        id: dbRecord.id,
        bucket,
        key: s3Key,
      });

      return dbRecord;
    } catch (error) {
      this.logger.error('Failed to upload file', {
        error: error instanceof Error ? error.message : 'Unknown error',
        options: {
          ...options,
          body: '[REDACTED]', // Don't log file contents
        },
      });
      throw error;
    }
  }

  /**
   * @description Temporary method to find a file by S3 key and bucket name
   * In the future, we should use fileId only
   */
  async findFileByS3KeyAndBucket(
    s3Key: string,
    bucketName: string,
  ): Promise<S3FileMetadata | null> {
    return this.repository.findFileByS3KeyAndBucket(s3Key, bucketName);
  }

  /**
   * Generate a signed URL for a private file
   */
  async getSignedUrl(options: SignedUrlOptions): Promise<string> {
    try {
      // Validate options
      const validatedOptions = signedUrlOptionsSchema.parse(options);

      // Get file metadata from database
      const fileMetadata = await this.repository.getS3FileById(validatedOptions.fileId);
      if (!fileMetadata) {
        throw new FileNotFoundException(validatedOptions.fileId);
      }

      // If file has a public URL, return it directly
      if (fileMetadata.publicUrl) {
        return fileMetadata.publicUrl;
      }

      // Generate signed URL
      const command = new GetObjectCommand({
        Bucket: fileMetadata.bucketName,
        Key: fileMetadata.s3Key,
      });

      const expiresIn = validatedOptions.expiresIn || this.config.defaultSignedUrlExpiry;

      this.logger.debug('Generating signed URL', {
        fileId: validatedOptions.fileId,
        bucket: fileMetadata.bucketName,
        key: fileMetadata.s3Key,
        expiresIn,
      });

      const signedUrl = await getSignedUrl(this.s3Client, command, { expiresIn });

      return signedUrl;
    } catch (error) {
      this.logger.error('Failed to generate signed URL', {
        error: error instanceof Error ? error.message : 'Unknown error',
        options,
      });
      throw error;
    }
  }

  /**
   * Delete a file from S3 and remove its database record
   */
  async deleteFile(options: DeleteFileOptions): Promise<boolean> {
    try {
      // Validate options
      const validatedOptions = deleteFileOptionsSchema.parse(options);

      // Get file metadata from database
      const fileMetadata = await this.repository.getS3FileById(validatedOptions.fileId);
      if (!fileMetadata) {
        this.logger.warn('File not found for deletion', { fileId: validatedOptions.fileId });
        return false;
      }

      // Delete from S3
      const command = new DeleteObjectCommand({
        Bucket: fileMetadata.bucketName,
        Key: fileMetadata.s3Key,
      });

      this.logger.info('Deleting file from S3', {
        fileId: validatedOptions.fileId,
        bucket: fileMetadata.bucketName,
        key: fileMetadata.s3Key,
      });

      await this.s3Client.send(command);

      // Delete from database
      const deleted = await this.repository.deleteS3FileRecord(validatedOptions.fileId);

      if (deleted) {
        this.logger.info('File deleted successfully', { fileId: validatedOptions.fileId });
      }

      return deleted;
    } catch (error) {
      this.logger.error('Failed to delete file', {
        error: error instanceof Error ? error.message : 'Unknown error',
        options,
      });
      throw error;
    }
  }

  /**
   * Check if a file exists in S3
   */
  async fileExists(options: FileExistsOptions): Promise<boolean> {
    try {
      // Validate options
      const validatedOptions = fileExistsOptionsSchema.parse(options);

      // Get file metadata from database
      const fileMetadata = await this.repository.getS3FileById(validatedOptions.fileId);
      if (!fileMetadata) {
        return false;
      }

      // Check if file exists in S3
      const command = new HeadObjectCommand({
        Bucket: fileMetadata.bucketName,
        Key: fileMetadata.s3Key,
      });

      try {
        await this.s3Client.send(command);
        return true;
      } catch (error) {
        if (error instanceof S3ServiceException && error.name === 'NotFound') {
          // File exists in database but not in S3 - could indicate inconsistency
          this.logger.warn('File exists in database but not in S3', {
            fileId: validatedOptions.fileId,
            bucket: fileMetadata.bucketName,
            key: fileMetadata.s3Key,
          });
          return false;
        }
        throw error;
      }
    } catch (error) {
      this.logger.error('Failed to check file existence', {
        error: error instanceof Error ? error.message : 'Unknown error',
        options,
      });
      return false;
    }
  }

  /**
   * Get file metadata from the database
   */
  async getFileMetadata(fileId: string): Promise<S3FileMetadata | null> {
    try {
      return await this.repository.getS3FileById(fileId);
    } catch (error) {
      this.logger.error('Failed to get file metadata', {
        error: error instanceof Error ? error.message : 'Unknown error',
        fileId,
      });
      throw error;
    }
  }

  /**
   * Batch upload multiple files
   */
  async batchUpload(options: BatchUploadOptions): Promise<BatchUploadResult> {
    const result: BatchUploadResult = {
      successful: [],
      failed: [],
    };

    for (const file of options.files) {
      try {
        const uploadResult = await this.uploadFile({
          ...file,
          uploadedByUser: options.uploadedByUser,
          uploadedByAdmin: options.uploadedByAdmin,
        });
        result.successful.push(uploadResult);
      } catch (error) {
        result.failed.push({
          originalFilename: file.originalFilename,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    this.logger.info('Batch upload completed', {
      total: options.files.length,
      successful: result.successful.length,
      failed: result.failed.length,
    });

    return result;
  }

  /**
   * Generate S3 key for a file
   */
  private generateS3Key(options: UploadFileOptions): string {
    const timestamp = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const folder = options.folder || '';
    const userId = options.uploadedByUser || options.uploadedByAdmin || 'anonymous';

    // Remove any leading/trailing slashes from folder
    const cleanFolder = folder.replace(/^\/|\/$/g, '');

    // Build path components
    const pathComponents = [
      options.bucketKey,
      userId,
      timestamp,
      ...(cleanFolder ? [cleanFolder] : []),
      options.originalFilename,
    ].filter(Boolean);

    return pathComponents.join('/');
  }
}

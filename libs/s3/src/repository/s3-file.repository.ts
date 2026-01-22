import {
  and,
  eq,
  inArray,
  MainDatabaseClient,
  MainSchema,
  PaymentDatabaseClient,
  PaymentSchema,
} from '@blackjet/database';
import { Logger } from '@blackjet/logger';

import { S3FileMetadata, UploadFileResult } from '../interfaces/s3.interface';
import { generateUUID } from '../utils/generate-uuid';

export class S3FileRepository {
  private readonly logger = new Logger('S3FileRepository');

  constructor(
    private readonly database: MainDatabaseClient | PaymentDatabaseClient,
    private readonly schema: typeof MainSchema | typeof PaymentSchema,
  ) {}

  /**
   * Create a new S3 file record in the database
   */
  async createS3FileRecord(params: {
    originalFilename: string;
    s3Key: string;
    bucketName: string;
    s3VersionId?: string;
    contentType?: string;
    sizeBytes?: string;
    publicUrl?: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    metadata?: Record<string, any>;
    uploadedByUser?: string;
    uploadedByAdmin?: string;
  }): Promise<UploadFileResult> {
    try {
      const id = generateUUID();

      const [result] = await this.database
        .getDb()
        .insert(this.schema.s3Files)
        .values({
          id,
          originalFilename: params.originalFilename,
          s3Key: params.s3Key,
          bucketName: params.bucketName,
          s3VersionId: params.s3VersionId,
          contentType: params.contentType,
          sizeBytes: params.sizeBytes,
          publicUrl: params.publicUrl,
          metadata: params.metadata || {},
          uploadedByUser: params.uploadedByUser,
          uploadedByAdmin: params.uploadedByAdmin,
        })
        .returning();

      this.logger.info('S3 file record created', { id, s3Key: params.s3Key });

      return {
        id: result.id,
        s3Key: result.s3Key,
        bucketName: result.bucketName,
        publicUrl: result.publicUrl,
        originalFilename: result.originalFilename,
        contentType: result.contentType || '',
        sizeBytes: result.sizeBytes || '0',
        s3VersionId: result.s3VersionId || undefined,
      };
    } catch (error) {
      this.logger.error('Failed to create S3 file record', {
        error: error instanceof Error ? error.message : 'Unknown error',
        params,
      });
      throw error;
    }
  }

  /**
   * Get S3 file metadata by ID
   */
  async getS3FileById(fileId: string): Promise<S3FileMetadata | null> {
    try {
      const result = await this.database
        .getDb()
        .select()
        .from(this.schema.s3Files)
        .where(eq(this.schema.s3Files.id, fileId))
        .limit(1);

      if (result.length === 0) {
        return null;
      }

      const file = result[0];
      return {
        id: file.id,
        originalFilename: file.originalFilename,
        s3Key: file.s3Key,
        bucketName: file.bucketName,
        s3VersionId: file.s3VersionId,
        contentType: file.contentType,
        sizeBytes: file.sizeBytes,
        publicUrl: file.publicUrl,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        metadata: file.metadata as Record<string, any>,
        uploadedByUser: file.uploadedByUser,
        uploadedByAdmin: file.uploadedByAdmin,
        createdAt: file.createdAt,
        modifiedAt: file.modifiedAt,
      };
    } catch (error) {
      this.logger.error('Failed to get S3 file by ID', {
        error: error instanceof Error ? error.message : 'Unknown error',
        fileId,
      });
      throw error;
    }
  }

  /**
   * Get S3 file metadata by IDs
   */
  async getS3FileByIds(fileIds: string[]): Promise<S3FileMetadata[]> {
    try {
      const result = await this.database
        .getDb()
        .select()
        .from(MainSchema.s3Files)
        .where(inArray(MainSchema.s3Files.id, fileIds))
        .limit(1);

      if (result.length === 0) {
        return [];
      }

      const response: S3FileMetadata[] = [];
      result.forEach(file => {
        response.push({
          id: file.id,
          originalFilename: file.originalFilename,
          s3Key: file.s3Key,
          bucketName: file.bucketName,
          s3VersionId: file.s3VersionId,
          contentType: file.contentType,
          sizeBytes: file.sizeBytes,
          publicUrl: file.publicUrl,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          metadata: file.metadata as Record<string, any>,
          uploadedByUser: file.uploadedByUser,
          uploadedByAdmin: file.uploadedByAdmin,
          createdAt: file.createdAt,
          modifiedAt: file.modifiedAt,
        });
      });

      return response;
    } catch (error) {
      this.logger.error('Failed to get S3 file by ID', {
        error: error instanceof Error ? error.message : 'Unknown error',
        fileIds,
      });
      throw error;
    }
  }

  /**
   * Get S3 file metadata by S3 key and bucket name
   */
  async findFileByS3KeyAndBucket(
    s3Key: string,
    bucketName: string,
  ): Promise<S3FileMetadata | null> {
    try {
      const result = await this.database
        .getDb()
        .select()
        .from(this.schema.s3Files)
        .where(
          and(eq(this.schema.s3Files.s3Key, s3Key), eq(this.schema.s3Files.bucketName, bucketName)),
        )
        .limit(1);

      if (result.length === 0) {
        return null;
      }

      const file = result[0];
      return {
        id: file.id,
        originalFilename: file.originalFilename,
        s3Key: file.s3Key,
        bucketName: file.bucketName,
        s3VersionId: file.s3VersionId,
        contentType: file.contentType,
        sizeBytes: file.sizeBytes,
        publicUrl: file.publicUrl,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        metadata: file.metadata as Record<string, any>,
        uploadedByUser: file.uploadedByUser,
        uploadedByAdmin: file.uploadedByAdmin,
        createdAt: file.createdAt,
        modifiedAt: file.modifiedAt,
      };
    } catch (error) {
      this.logger.error('Failed to get S3 file by S3 key', {
        error: error instanceof Error ? error.message : 'Unknown error',
        s3Key,
      });
      throw error;
    }
  }

  /**
   * Delete S3 file record from database
   */
  async deleteS3FileRecord(fileId: string): Promise<boolean> {
    try {
      const result = await this.database
        .getDb()
        .delete(this.schema.s3Files)
        .where(eq(this.schema.s3Files.id, fileId))
        .returning({ id: this.schema.s3Files.id });

      if (result.length === 0) {
        this.logger.warn('S3 file record not found for deletion', { fileId });
        return false;
      }

      this.logger.info('S3 file record deleted', { fileId });
      return true;
    } catch (error) {
      this.logger.error('Failed to delete S3 file record', {
        error: error instanceof Error ? error.message : 'Unknown error',
        fileId,
      });
      throw error;
    }
  }

  /**
   * Update S3 file metadata
   */
  async updateS3FileMetadata(
    fileId: string,
    updates: {
      s3VersionId?: string;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      metadata?: Record<string, any>;
      sizeBytes?: string;
    },
  ): Promise<boolean> {
    try {
      const result = await this.database
        .getDb()
        .update(this.schema.s3Files)
        .set({
          ...updates,
          modifiedAt: new Date(),
        })
        .where(eq(this.schema.s3Files.id, fileId))
        .returning({ id: this.schema.s3Files.id });

      if (result.length === 0) {
        return false;
      }

      this.logger.info('S3 file metadata updated', { fileId, updates });
      return true;
    } catch (error) {
      this.logger.error('Failed to update S3 file metadata', {
        error: error instanceof Error ? error.message : 'Unknown error',
        fileId,
        updates,
      });
      throw error;
    }
  }

  /**
   * Get S3 files by user ID
   */
  async getS3FilesByUser(userId: string, limit = 100): Promise<S3FileMetadata[]> {
    try {
      const results = await this.database
        .getDb()
        .select()
        .from(this.schema.s3Files)
        .where(eq(this.schema.s3Files.uploadedByUser, userId))
        .orderBy(this.schema.s3Files.createdAt)
        .limit(limit);

      return results.map(file => ({
        id: file.id,
        originalFilename: file.originalFilename,
        s3Key: file.s3Key,
        bucketName: file.bucketName,
        s3VersionId: file.s3VersionId,
        contentType: file.contentType,
        sizeBytes: file.sizeBytes,
        publicUrl: file.publicUrl,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        metadata: file.metadata as Record<string, any>,
        uploadedByUser: file.uploadedByUser,
        uploadedByAdmin: file.uploadedByAdmin,
        createdAt: file.createdAt,
        modifiedAt: file.modifiedAt,
      }));
    } catch (error) {
      this.logger.error('Failed to get S3 files by user', {
        error: error instanceof Error ? error.message : 'Unknown error',
        userId,
      });
      throw error;
    }
  }

  /**
   * Get S3 files by admin ID
   */
  async getS3FilesByAdmin(adminId: string, limit = 100): Promise<S3FileMetadata[]> {
    try {
      const results = await this.database
        .getDb()
        .select()
        .from(this.schema.s3Files)
        .where(eq(this.schema.s3Files.uploadedByAdmin, adminId))
        .orderBy(this.schema.s3Files.createdAt)
        .limit(limit);

      return results.map(file => ({
        id: file.id,
        originalFilename: file.originalFilename,
        s3Key: file.s3Key,
        bucketName: file.bucketName,
        s3VersionId: file.s3VersionId,
        contentType: file.contentType,
        sizeBytes: file.sizeBytes,
        publicUrl: file.publicUrl,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        metadata: file.metadata as Record<string, any>,
        uploadedByUser: file.uploadedByUser,
        uploadedByAdmin: file.uploadedByAdmin,
        createdAt: file.createdAt,
        modifiedAt: file.modifiedAt,
      }));
    } catch (error) {
      this.logger.error('Failed to get S3 files by admin', {
        error: error instanceof Error ? error.message : 'Unknown error',
        adminId,
      });
      throw error;
    }
  }
}

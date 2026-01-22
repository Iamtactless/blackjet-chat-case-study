import {
  MainDrizzleTransactionScope,
  MainSchema,
  inArray,
} from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { S3FileMetadata } from '@blackjet/s3';
import { Injectable } from '@nestjs/common';

import { DatabaseService } from '~/shared/infrastructure/database/database.service';

@Injectable()
export class S3FileRepository {
  private readonly logger = new Logger(S3FileRepository.name);

  constructor(private readonly db: DatabaseService) {}

  async getS3FileByIds(
    fileIds: string[],
    tx?: MainDrizzleTransactionScope,
  ): Promise<S3FileMetadata[]> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const result = await db.query.s3Files.findMany({
        where: inArray(schema.s3Files.id, fileIds),
      });

      if (result.length === 0) {
        return [];
      }

      const respnose: S3FileMetadata[] = [];
      result.forEach((file) => {
        respnose.push({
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

      return respnose;
    } catch (error) {
      this.logger.error('Failed to get S3 file by ID', {
        error: error instanceof Error ? error.message : 'Unknown error',
        fileIds,
      });
      throw error;
    }
  }
}

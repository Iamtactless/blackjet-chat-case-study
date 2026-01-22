import { Logger } from '@blackjet/logger';
import { S3SDK } from '@blackjet/s3';
import { Inject, Injectable } from '@nestjs/common';
import { MainDrizzleTransactionScope } from '@blackjet/database';

import { S3FileRepository } from '../repositories/s3-file.repository';

import { S3_SDK_TOKEN } from '~/shared/infrastructure/s3/s3.provider';

export interface AttachmentUrlInput {
  id: string;
  s3FileId: string;
  fileName: string;
  fileSize: number;
  fileType: string;
}

export interface AttachmentUrlOutput {
  id: string;
  url: string | null;
  fileName: string;
  fileSize: number;
  mimeType: string;
}

@Injectable()
export class AttachmentUrlService {
  private readonly logger = new Logger(AttachmentUrlService.name);
  private readonly SIGNED_URL_EXPIRY = 3600; // 1 hour in seconds

  constructor(
    @Inject(S3_SDK_TOKEN)
    private readonly s3SDK: S3SDK,
    private readonly s3FileRepository: S3FileRepository,
  ) {}

  async getS3FileIds(
    fileIds: string[],
    tx?: MainDrizzleTransactionScope,
  ): Promise<AttachmentUrlInput[]> {
    if (!fileIds || fileIds.length === 0) {
      return [];
    }

    this.logger.debug('Fetching S3 file metadata', {
      count: fileIds.length,
    });

    const s3Files = await this.s3FileRepository.getS3FileByIds(fileIds, tx);

    return s3Files.map((file) => ({
      id: file.id,
      s3FileId: file.id,
      fileName: file.originalFilename || 'unknown',
      fileSize: parseInt(file.sizeBytes || '0', 10),
      fileType: file.contentType || 'application/octet-stream',
    }));
  }

  async generateSignedUrls(
    attachmentIds: string[],
    tx?: MainDrizzleTransactionScope,
  ): Promise<AttachmentUrlOutput[]> {
    if (!attachmentIds || attachmentIds.length === 0) {
      return [];
    }

    this.logger.debug('Generating signed URLs for attachments', {
      count: attachmentIds.length,
    });

    const attachments = await this.getS3FileIds(attachmentIds, tx);

    const startTime = Date.now();

    // Generate all URLs in parallel for best performance
    const urlPromises = attachments.map(async (attachment) => {
      try {
        // Validate S3 file ID
        if (!attachment.s3FileId) {
          this.logger.warn('Attachment missing S3 file ID', {
            attachmentId: attachment.id,
            fileName: attachment.fileName,
          });

          return this.createAttachmentOutput(attachment, null);
        }

        // Generate signed URL using S3SDK
        const signedUrl = await this.s3SDK.getSignedUrl({
          fileId: attachment.s3FileId,
          expiresIn: this.SIGNED_URL_EXPIRY,
        });

        return this.createAttachmentOutput(attachment, signedUrl);
      } catch (error) {
        // Log error but don't fail the entire batch
        this.logger.error('Failed to generate signed URL for attachment', {
          attachmentId: attachment.id,
          s3FileId: attachment.s3FileId,
          fileName: attachment.fileName,
          error: error instanceof Error ? error.message : 'Unknown error',
        });

        // Return null URL for graceful degradation
        return this.createAttachmentOutput(attachment, null);
      }
    });

    const results = await Promise.all(urlPromises);

    const endTime = Date.now();
    const duration = endTime - startTime;

    // Log performance metrics
    this.logger.info('Signed URL generation completed', {
      total: attachments.length,
      successful: results.filter((r) => r.url !== null).length,
      failed: results.filter((r) => r.url === null).length,
      durationMs: duration,
      avgPerUrlMs: Math.round(duration / attachments.length),
    });

    return results;
  }

  async generateSignedUrl(attachment: string): Promise<AttachmentUrlOutput> {
    const [result] = await this.generateSignedUrls([attachment]);
    return result;
  }

  private createAttachmentOutput(
    attachment: AttachmentUrlInput,
    url: string | null,
  ): AttachmentUrlOutput {
    return {
      id: attachment.s3FileId,
      url,
      fileName: attachment.fileName,
      fileSize: attachment.fileSize,
      mimeType: attachment.fileType,
    };
  }

  isUrlExpired(generatedAt: Date): boolean {
    const now = Date.now();
    const generatedTime = generatedAt.getTime();
    const expiryTime = generatedTime + this.SIGNED_URL_EXPIRY * 1000;

    return now > expiryTime;
  }

  getUrlExpirySeconds(): number {
    return this.SIGNED_URL_EXPIRY;
  }
}

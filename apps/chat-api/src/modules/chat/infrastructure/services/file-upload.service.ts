import { UserType } from '@blackjet/auth';
import { Logger } from '@blackjet/logger';
import { S3SDK, UploadFileResult } from '@blackjet/s3';
import { generateUUID } from '@blackjet/uuid';
import { Inject, Injectable } from '@nestjs/common';

import { DEFAULT_FILE_CHUNK_CONFIG } from '../../domain/constants/chat.constants';
import { UploadFileFailedException } from '../../domain/exceptions/upload.exception';
import { ChatFileValidationRepository } from '../repositories/chat-file-validation.repository';

import { S3_SDK_TOKEN } from '~/shared/infrastructure/s3/s3.provider';

export interface FileValidationResult {
  isValid: boolean;
  error?: string;
}

export interface UploadedFile {
  id: string;
  s3FileId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  s3Key: string;
  bucketName: string;
}

@Injectable()
export class FileUploadService {
  private readonly logger = new Logger(FileUploadService.name);
  private readonly bucketKey = 'chat-attachments';

  constructor(
    @Inject(S3_SDK_TOKEN)
    private readonly s3SDK: S3SDK,
    private readonly chatFileValidationRepository: ChatFileValidationRepository,
  ) {}

  async validateFile(
    fileBuffer: Buffer,
    fileName: string,
    mimeType: string,
  ): Promise<FileValidationResult> {
    if (!fileBuffer || fileBuffer.length === 0) {
      return { isValid: false, error: 'File is empty' };
    }

    const fileExtension = this.getFileExtension(fileName);

    // Check if file extension is allowed in database

    const validation =
      await this.chatFileValidationRepository.findByFileExtension(
        fileExtension,
      );
    if (!validation || !validation.isAllowed) {
      return {
        isValid: false,
        error: `File type '${fileExtension}' is not allowed`,
      };
    }

    // Check MIME type matches
    if (validation.mimeType !== mimeType) {
      return {
        isValid: false,
        error: 'File extension does not match the MIME type',
      };
    }

    // Check file size
    if (!validation.isValidFileSize(fileBuffer.length)) {
      const maxSizeMb =
        validation.maxSizeMb || DEFAULT_FILE_CHUNK_CONFIG.maxFileSize;
      return {
        isValid: false,
        error: `File size exceeds maximum allowed size of ${maxSizeMb}MB`,
      };
    }

    return { isValid: true };
  }

  async uploadFile(params: {
    fileBuffer: Buffer;
    fileName: string;
    mimeType: string;
    sessionId: string;
    userId?: string;
    userType?: UserType;
  }): Promise<UploadedFile> {
    const {
      fileBuffer,
      fileName,
      mimeType,
      sessionId,
      userId,
      userType = 'user',
    } = params;

    // Validate file
    const validation = await this.validateFile(fileBuffer, fileName, mimeType);
    if (!validation.isValid) {
      throw new UploadFileFailedException(validation.error);
    }

    const fileId = generateUUID();

    try {
      this.logger.info('Uploading file to S3 using S3SDK', {
        fileName,
        mimeType,
        size: fileBuffer.length,
        sessionId,
        userId,
      });

      // Upload file using S3SDK with correct uploadedBy field based on userType
      const uploadResult: UploadFileResult = await this.s3SDK.uploadFile({
        body: fileBuffer,
        originalFilename: fileName,
        contentType: mimeType,
        bucketKey: this.bucketKey,
        uploadedByUser: userType === 'user' ? userId : undefined,
        uploadedByAdmin: userType === 'admin' ? userId : undefined,
        metadata: {
          sessionId,
          uploadedAt: new Date().toISOString(),
          isPublicUser: userType === 'public' ? 'true' : 'false',
        },
      });

      this.logger.info('File uploaded successfully via S3SDK', {
        s3FileId: uploadResult.id,
        s3Key: uploadResult.s3Key,
        bucketName: uploadResult.bucketName,
        fileName: uploadResult.originalFilename,
        fileSize: parseInt(uploadResult.sizeBytes, 10),
      });

      return {
        id: fileId, // Message attachment ID
        s3FileId: uploadResult.id, // S3 file ID for signed URL generation
        fileName: uploadResult.originalFilename,
        fileSize: parseInt(uploadResult.sizeBytes, 10),
        mimeType: uploadResult.contentType,
        s3Key: uploadResult.s3Key,
        bucketName: uploadResult.bucketName,
      };
    } catch (error) {
      this.logger.error('Failed to upload file via S3SDK', {
        fileName,
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw new UploadFileFailedException('Failed to upload file to storage');
    }
  }

  async uploadMultipleFiles(
    files: Array<{
      buffer: Buffer;
      fileName: string;
      mimeType: string;
    }>,
    sessionId: string,
    userId: string,
    userType: 'user' | 'admin' = 'user',
  ): Promise<UploadedFile[]> {
    const uploadPromises = files.map((file) =>
      this.uploadFile({
        fileBuffer: file.buffer,
        fileName: file.fileName,
        mimeType: file.mimeType,
        sessionId,
        userId,
        userType,
      }),
    );

    try {
      return await Promise.all(uploadPromises);
    } catch (error) {
      this.logger.error('Failed to upload multiple files', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  private getFileExtension(fileName: string): string {
    const lastDotIndex = fileName.lastIndexOf('.');
    return lastDotIndex === -1
      ? ''
      : fileName.substring(lastDotIndex).toLowerCase();
  }

  async getAllowedFileTypes(): Promise<string[]> {
    const validations = await this.chatFileValidationRepository.findAllowed();
    return validations?.map((v) => v.fileExtension) ?? [];
  }

  async getAllowedMimeTypes(): Promise<string[]> {
    const validations = await this.chatFileValidationRepository.findAllowed();
    return [...new Set(validations?.map((v) => v.mimeType) ?? [])];
  }
}

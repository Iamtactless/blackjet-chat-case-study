import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { DEFAULT_FILE_CHUNK_CONFIG } from '../../domain/constants/chat.constants';
import {
  FileValidationFailedException,
  UploadAlreadyExistsException,
  UploadFileFailedException,
} from '../../domain/exceptions/upload.exception';
import {
  FileChunkDto,
  FileUploadProgressResponseDto,
  FileUploadValidationResponseDto,
  UploadFileChunkRequestDto,
} from '../../presentation/dtos/upload-file-chunk.dto';

import { FileValidationService } from './file-validation.service';

export interface FileChunkConfig {
  /** Maximum file size in bytes (default: 10MB) */
  maxFileSize: number;
  /** Maximum chunk size in bytes (default: 1MB) */
  maxChunkSize: number;
  /** Upload timeout in milliseconds (default: 5 minutes) */
  uploadTimeout: number;
  /** Allowed mime types (optional whitelist) */
  allowedMimeTypes?: string[];
  /** Progress update threshold percentage (default: 5%) */
  progressUpdateThreshold: number;
}

@Injectable()
export class FileChunkManagerService {
  private readonly logger = new Logger(FileChunkManagerService.name);
  private readonly activeUploads = new Map<string, FileChunkDto>();
  private readonly config: FileChunkConfig;
  private cleanupInterval: NodeJS.Timeout;

  constructor(private readonly fileValidationService: FileValidationService) {
    this.config = {
      ...DEFAULT_FILE_CHUNK_CONFIG,
      // allowedMimeTypes will be fetched from database via FileValidationService
    };

    // Clean up expired uploads every minute
    this.cleanupInterval = setInterval(
      () => this.cleanupExpiredUploads(),
      60 * 1000,
    );
  }

  onModuleDestroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
  }

  async startUpload(params: UploadFileChunkRequestDto): Promise<void> {
    const validation = await this.validateUploadParams(params);
    if (!validation.isValid) {
      throw new FileValidationFailedException(validation.error);
    }

    // If upload already exists, check if it's the same upload
    if (this.activeUploads.has(params.uploadId)) {
      const existingUpload = this.activeUploads.get(params.uploadId);
      if (
        existingUpload &&
        existingUpload.fileName === params.fileName &&
        existingUpload.fileSize === params.fileSize &&
        existingUpload.totalChunks === params.totalChunks
      ) {
        // Same upload, likely duplicate request, skip initialization
        this.logger.debug(
          'Upload session already exists, skipping initialization',
          {
            uploadId: params.uploadId,
          },
        );
        return;
      }
      throw new UploadAlreadyExistsException(
        `Upload ${params.uploadId} already exists with different parameters`,
      );
    }

    this.activeUploads.set(params.uploadId, {
      ...params,
      chunks: new Map(),
      createdAt: new Date(),
      lastProgressEmitted: 0,
    });

    this.logger.info('Started file upload', {
      uploadId: params.uploadId,
      fileName: params.fileName,
      fileSize: params.fileSize,
      totalChunks: params.totalChunks,
      mimeType: params.mimeType,
    });
  }

  addChunk(
    uploadId: string,
    chunkIndex: number,
    chunkData: string,
  ): FileUploadProgressResponseDto {
    const upload = this.activeUploads.get(uploadId);
    if (!upload) {
      this.logger.error('Upload not found', {
        uploadId,
        chunkIndex,
        activeUploads: this.activeUploads.size,
        activeUploadIds: Array.from(this.activeUploads.keys()),
      });
      throw new UploadFileFailedException(
        `Upload ${uploadId} not found or expired. Please restart the upload.`,
      );
    }

    if (chunkIndex < 0 || chunkIndex >= upload.totalChunks) {
      throw new UploadFileFailedException(
        `Invalid chunk index ${chunkIndex}. Expected 0-${
          upload.totalChunks - 1
        }`,
      );
    }

    if (upload.chunks.has(chunkIndex)) {
      // Already have this chunk, return current progress
      const progress = Math.round(
        (upload.chunks.size / upload.totalChunks) * 100,
      );
      return {
        uploadId,
        sessionId: upload.sessionId,
        progress,
        chunksReceived: upload.chunks.size,
        totalChunks: upload.totalChunks,
        status: 'uploading',
      };
    }

    const chunkBuffer = Buffer.from(chunkData, 'base64');

    // Validate chunk
    const validation = this.validateChunk(upload, chunkIndex, chunkBuffer);
    if (!validation.isValid) {
      throw new FileValidationFailedException(validation.error);
    }

    // Store chunk
    upload.chunks.set(chunkIndex, chunkBuffer);
    const progress = Math.round(
      (upload.chunks.size / upload.totalChunks) * 100,
    );

    this.logger.debug('Added chunk to upload', {
      uploadId,
      chunkIndex,
      progress,
      chunksReceived: upload.chunks.size,
      totalChunks: upload.totalChunks,
    });

    return {
      uploadId,
      sessionId: upload.sessionId,
      progress,
      chunksReceived: upload.chunks.size,
      totalChunks: upload.totalChunks,
      status: progress === 100 ? 'completed' : 'uploading',
    };
  }

  shouldEmitProgress(uploadId: string, progress: number): boolean {
    const upload = this.activeUploads.get(uploadId);
    if (!upload) {
      return false;
    }

    const lastProgress = upload.lastProgressEmitted || 0;
    const shouldEmit =
      progress === 100 ||
      progress === 0 ||
      progress - lastProgress >= this.config.progressUpdateThreshold;

    if (shouldEmit) {
      upload.lastProgressEmitted = progress;
    }

    return shouldEmit;
  }

  isUploadComplete(uploadId: string): boolean {
    const upload = this.activeUploads.get(uploadId);
    if (!upload) {
      return false;
    }

    return upload.chunks.size === upload.totalChunks;
  }

  getCompleteFile(uploadId: string): {
    buffer: Buffer;
    fileName: string;
    mimeType: string;
    sessionId: string;
  } {
    const upload = this.activeUploads.get(uploadId);
    if (!upload) {
      throw new UploadFileFailedException(`Upload ${uploadId} not found`);
    }

    if (!this.isUploadComplete(uploadId)) {
      const missingChunks: number[] = [];
      for (let i = 0; i < upload.totalChunks; i++) {
        if (!upload.chunks.has(i)) {
          missingChunks.push(i);
        }
      }
      throw new UploadFileFailedException(
        `Upload ${uploadId} is not complete. Missing chunks: ${missingChunks.join(
          ', ',
        )}`,
      );
    }

    // Combine all chunks in order
    const chunks: Buffer[] = [];
    for (let i = 0; i < upload.totalChunks; i++) {
      const chunk = upload.chunks.get(i);
      if (!chunk) {
        throw new UploadFileFailedException(
          `Missing chunk ${i} for upload ${uploadId}`,
        );
      }
      chunks.push(chunk);
    }

    const completeBuffer = Buffer.concat(chunks);

    // Validate file size
    if (completeBuffer.length !== upload.fileSize) {
      this.logger.error('File size mismatch', {
        uploadId,
        expectedSize: upload.fileSize,
        actualSize: completeBuffer.length,
      });
      throw new UploadFileFailedException(
        `File size mismatch. Expected ${upload.fileSize} bytes, got ${completeBuffer.length} bytes`,
      );
    }

    return {
      buffer: completeBuffer,
      fileName: upload.fileName,
      mimeType: upload.mimeType,
      sessionId: upload.sessionId,
    };
  }

  cancelUpload(uploadId: string): void {
    const upload = this.activeUploads.get(uploadId);
    if (upload) {
      this.activeUploads.delete(uploadId);
      this.logger.info('Cancelled upload', {
        uploadId,
        fileName: upload.fileName,
        chunksReceived: upload.chunks.size,
        totalChunks: upload.totalChunks,
      });
    }
  }

  getUploadInfo(uploadId: string): FileChunkDto | undefined {
    return this.activeUploads.get(uploadId);
  }

  getUploadProgress(
    uploadId: string,
  ): FileUploadProgressResponseDto | undefined {
    const upload = this.activeUploads.get(uploadId);
    if (!upload) {
      return undefined;
    }

    const progress = Math.round(
      (upload.chunks.size / upload.totalChunks) * 100,
    );
    return {
      uploadId,
      sessionId: upload.sessionId,
      progress,
      chunksReceived: upload.chunks.size,
      totalChunks: upload.totalChunks,
      status: progress === 100 ? 'completed' : 'uploading',
    };
  }

  private cleanupExpiredUploads(): void {
    const now = Date.now();
    const expiredUploads: string[] = [];

    for (const [uploadId, upload] of this.activeUploads.entries()) {
      const uploadAge = now - upload.createdAt.getTime();
      if (uploadAge > this.config.uploadTimeout) {
        expiredUploads.push(uploadId);
      }
    }

    for (const uploadId of expiredUploads) {
      this.cancelUpload(uploadId);
      this.logger.warn('Cleaned up expired upload', { uploadId });
    }
  }

  private async validateUploadParams(
    params: UploadFileChunkRequestDto,
  ): Promise<FileUploadValidationResponseDto> {
    // Validate expected chunk size
    const expectedChunkSize = Math.ceil(params.fileSize / params.totalChunks);
    if (expectedChunkSize > this.config.maxChunkSize) {
      return {
        isValid: false,
        error: `Expected chunk size ${expectedChunkSize} bytes exceeds maximum of ${this.config.maxChunkSize} bytes. Please use more chunks.`,
        details: {
          expectedChunkSize,
          maxAllowedSize: this.config.maxChunkSize,
        },
      };
    }

    // Use FileValidationService to validate file type and size
    const fileValidation = await this.fileValidationService.validateFile({
      fileName: params.fileName,
      fileSize: params.fileSize,
      mimeType: params.mimeType,
    });

    if (!fileValidation.isValid) {
      return {
        isValid: false,
        error: fileValidation.error,
      };
    }

    return { isValid: true };
  }

  private validateChunk(
    upload: FileChunkDto,
    chunkIndex: number,
    chunkBuffer: Buffer,
  ): FileUploadValidationResponseDto {
    // Validate chunk size
    if (chunkBuffer.length > this.config.maxChunkSize) {
      return {
        isValid: false,
        error: `Chunk size ${chunkBuffer.length} bytes exceeds maximum of ${this.config.maxChunkSize} bytes`,
        details: {
          actualChunkSize: chunkBuffer.length,
          maxAllowedSize: this.config.maxChunkSize,
        },
      };
    }

    // Validate expected vs actual size for non-final chunks
    const expectedChunkSize = Math.ceil(upload.fileSize / upload.totalChunks);
    const isLastChunk = chunkIndex === upload.totalChunks - 1;

    if (!isLastChunk && chunkBuffer.length !== expectedChunkSize) {
      this.logger.warn('Chunk size mismatch (non-critical)', {
        uploadId: upload.uploadId,
        chunkIndex,
        expected: expectedChunkSize,
        actual: chunkBuffer.length,
      });
    }

    // For the last chunk, ensure it doesn't exceed expected remaining size
    if (isLastChunk) {
      const receivedBytes = Array.from(upload.chunks.values()).reduce(
        (sum, chunk) => sum + chunk.length,
        0,
      );
      const remainingBytes = upload.fileSize - receivedBytes;

      if (chunkBuffer.length > remainingBytes) {
        return {
          isValid: false,
          error: `Last chunk size ${chunkBuffer.length} bytes exceeds expected remaining ${remainingBytes} bytes`,
          details: {
            actualChunkSize: chunkBuffer.length,
            expectedChunkSize: remainingBytes,
          },
        };
      }
    }

    return { isValid: true };
  }
}

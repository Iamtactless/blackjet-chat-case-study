import { Logger } from '@blackjet/logger';
import { Injectable, OnModuleInit } from '@nestjs/common';

import { ChatFileValidationRepository } from '../repositories/chat-file-validation.repository';

import { ConfigService } from '~/shared/config/config.service';

export interface FileValidationConfig {
  mimeTypes: string[];
  maxSizeByMimeType: Map<string, number>;
  maxSizeByExtension: Map<string, number>;
  defaultMaxSizeMb: number;
}

@Injectable()
export class FileValidationService implements OnModuleInit {
  private readonly logger = new Logger(FileValidationService.name);
  private validationConfig: FileValidationConfig | null = null;
  private lastRefreshTime: Date | null = null;
  private readonly CACHE_DURATION_MS = 5 * 60 * 1000; // 5 minutes cache

  constructor(
    private readonly config: ConfigService,
    private readonly chatFileValidationRepository: ChatFileValidationRepository,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.refreshValidationConfig();
  }

  async validateFile(params: {
    fileName: string;
    fileSize: number;
    mimeType: string;
  }): Promise<{ isValid: boolean; error?: string }> {
    await this.ensureFreshConfig();

    if (!this.validationConfig) {
      return {
        isValid: false,
        error: 'File validation configuration not available',
      };
    }

    // Check MIME type
    if (!this.validationConfig.mimeTypes.includes(params.mimeType)) {
      return {
        isValid: false,
        error: `File type '${
          params.mimeType
        }' is not allowed. Allowed types: ${this.validationConfig.mimeTypes.join(
          ', ',
        )}`,
      };
    }

    // Get file extension
    const fileExtension = this.getFileExtension(params.fileName);

    // Check size limit by extension first, then by MIME type
    const maxSizeMb =
      this.validationConfig.maxSizeByExtension.get(fileExtension) ||
      this.validationConfig.maxSizeByMimeType.get(params.mimeType) ||
      this.validationConfig.defaultMaxSizeMb;

    const maxSizeBytes = maxSizeMb * 1024 * 1024;

    if (params.fileSize > maxSizeBytes) {
      return {
        isValid: false,
        error: `File size ${this.formatFileSize(
          params.fileSize,
        )} exceeds maximum of ${maxSizeMb}MB`,
      };
    }

    return { isValid: true };
  }

  async refreshValidationConfig(): Promise<void> {
    try {
      const validations = await this.chatFileValidationRepository.findAllowed();

      if (!validations || validations.length === 0) {
        this.logger.warn(
          'No file validations found in database, using defaults',
        );
        this.useDefaultConfig();
        return;
      }

      const mimeTypes: string[] = [];
      const maxSizeByMimeType = new Map<string, number>();
      const maxSizeByExtension = new Map<string, number>();
      const defaultMaxSizeMb = this.config.get('FILE_UPLOAD_MAX_SIZE_MB'); // Default 25MB

      for (const validation of validations) {
        if (validation.isAllowed) {
          mimeTypes.push(validation.mimeType);

          const maxSizeMb = validation.maxSizeMb || defaultMaxSizeMb;
          maxSizeByMimeType.set(validation.mimeType, maxSizeMb);
          maxSizeByExtension.set(validation.fileExtension, maxSizeMb);
        }
      }

      this.validationConfig = {
        mimeTypes: Array.from(new Set(mimeTypes)), // Remove duplicates
        maxSizeByMimeType,
        maxSizeByExtension,
        defaultMaxSizeMb,
      };

      this.lastRefreshTime = new Date();

      this.logger.info('File validation config refreshed', {
        allowedMimeTypes: this.validationConfig.mimeTypes.length,
        allowedExtensions: this.validationConfig.maxSizeByExtension.size,
      });
    } catch (error) {
      this.logger.error('Failed to refresh validation config', { error });
      if (!this.validationConfig) {
        this.useDefaultConfig();
      }
    }
  }

  private useDefaultConfig(): void {
    // Default configuration matching the original ALLOWED_MIME_TYPES
    const defaultMimeTypes = [
      'application/pdf',
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp',
      'text/plain',
      'text/csv',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/zip',
      'application/x-zip-compressed',
    ];

    const maxSizeByMimeType = new Map<string, number>();
    const maxSizeByExtension = new Map<string, number>();

    // Set default sizes for each type
    defaultMimeTypes.forEach((mimeType) => {
      maxSizeByMimeType.set(mimeType, 10); // 10MB default
    });

    this.validationConfig = {
      mimeTypes: defaultMimeTypes,
      maxSizeByMimeType,
      maxSizeByExtension,
      defaultMaxSizeMb: this.config.get('FILE_UPLOAD_MAX_SIZE_MB'), // Default 25MB
    };

    this.logger.warn('Using default file validation config');
  }

  private async ensureFreshConfig(): Promise<void> {
    if (!this.validationConfig) {
      await this.refreshValidationConfig();
    }
  }

  private getFileExtension(fileName: string): string {
    const lastDot = fileName.lastIndexOf('.');
    if (lastDot === -1) {
      return '';
    }
    return fileName.substring(lastDot).toLowerCase();
  }

  private formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  }
}

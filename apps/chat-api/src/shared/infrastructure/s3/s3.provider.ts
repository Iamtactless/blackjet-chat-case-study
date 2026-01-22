import { fromSSO } from '@aws-sdk/credential-providers';
import {
  createDatabaseClient,
  ExternalDatabaseConfigs,
  MainSchema,
} from '@blackjet/database';
import { S3SDK, S3SDKConfig } from '@blackjet/s3';
import { Provider } from '@nestjs/common';

import { ConfigService } from '~/shared/config/config.service';

export const S3_SDK_TOKEN = 'S3_SDK';

export const S3SdkProvider: Provider = {
  provide: S3_SDK_TOKEN,
  inject: [ConfigService],
  useFactory: (configService: ConfigService): S3SDK => {
    // Create database client for S3SDK to track files
    const databaseConfigs: ExternalDatabaseConfigs = {
      main: {
        url: configService.get('DATABASE_URL'),
        ssl: configService.get('DATABASE_SSL') || false,
      },
      payment: {
        url: configService.get('PAYMENT_DATABASE_URL'),
        ssl: configService.get('PAYMENT_DATABASE_SSL') || false,
      },
    };

    const db = createDatabaseClient(databaseConfigs);
    const isLocal = configService.get('NODE_ENV') === 'local';

    // Configure S3SDK - Use environment variables for AWS credentials
    const s3Config: S3SDKConfig = {
      region: configService.get('S3_REGION'),
      credentials: isLocal ? fromSSO({ profile: 'bkjtawscli' }) : undefined,
      buckets: {
        'chat-attachments': configService.get('AWS_S3_CHAT_MEDIA_BUCKET'),
      },
      database: db.main,
      schema: MainSchema,
      defaultSignedUrlExpiry: 3600, // 1 hour
      maxFileSize: 25 * 1024 * 1024, // 25MB
      allowedMimeTypes: [
        // Images
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/gif',
        'image/webp',
        'image/svg+xml',
        // Documents
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        // Text
        'text/plain',
        'text/csv',
        // Archives
        'application/zip',
        'application/x-rar-compressed',
        'application/x-tar',
        'application/x-7z-compressed',
        // Videos (if needed)
        'video/mp4',
        'video/quicktime',
        'video/mpeg',
        // Audio (if needed)
        'audio/mpeg',
        'audio/wav',
        'audio/mp3',
      ],
    };

    return new S3SDK(s3Config);
  },
};

import {
  MainDatabaseClient,
  MainSchema,
  PaymentDatabaseClient,
  PaymentSchema,
} from '@blackjet/database';
import { AwsCredentialIdentity, AwsCredentialIdentityProvider } from '@smithy/types';
import { z } from 'zod';

/**
 * AWS credentials configuration
 */
export type S3Credentials = AwsCredentialIdentity | AwsCredentialIdentityProvider;

/**
 * S3 SDK configuration
 */
export interface S3SDKConfig {
  region: string;
  credentials?: S3Credentials;
  buckets: {
    [key: string]: string; // e.g., { documents: 'my-documents-bucket' }
  };
  defaultSignedUrlExpiry?: number; // in seconds, default 7 days
  database: MainDatabaseClient | PaymentDatabaseClient;
  schema: typeof MainSchema | typeof PaymentSchema;
  maxFileSize?: number; // in bytes
  allowedMimeTypes?: string[];
}

/**
 * File upload options
 */
export interface UploadFileOptions {
  body: Buffer | string;
  s3Key?: string; // Optional S3 key, if not provided will be generated
  originalFilename: string;
  contentType: string;
  bucketKey: string; // Key from config.buckets
  folder?: string; // Optional folder path
  metadata?: Record<string, string>;
  uploadedByUser?: string; // User ID
  uploadedByAdmin?: string; // Admin ID
}

/**
 * File upload result with database record
 */
export interface UploadFileResult {
  id: string; // s3Files table ID
  s3Key: string;
  bucketName: string;
  publicUrl: string | null;
  originalFilename: string;
  contentType: string;
  sizeBytes: string;
  s3VersionId?: string;
}

/**
 * Signed URL options
 */
export interface SignedUrlOptions {
  fileId: string; // s3Files table ID
  expiresIn?: number; // Override default expiry
}

/**
 * File deletion options
 */
export interface DeleteFileOptions {
  fileId: string; // s3Files table ID
}

/**
 * File existence check options
 */
export interface FileExistsOptions {
  fileId: string; // s3Files table ID
}

/**
 * S3 file metadata from database
 */
export interface S3FileMetadata {
  id: string;
  originalFilename: string;
  s3Key: string;
  bucketName: string;
  s3VersionId: string | null;
  contentType: string | null;
  sizeBytes: string | null;
  publicUrl: string | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata: Record<string, any>;
  uploadedByUser: string | null;
  uploadedByAdmin: string | null;
  createdAt: Date | null;
  modifiedAt: Date | null;
}

/**
 * Batch upload options
 */
export interface BatchUploadOptions {
  files: Array<Omit<UploadFileOptions, 'uploadedByUser' | 'uploadedByAdmin'>>;
  uploadedByUser?: string;
  uploadedByAdmin?: string;
}

/**
 * Batch upload result
 */
export interface BatchUploadResult {
  successful: UploadFileResult[];
  failed: Array<{
    originalFilename: string;
    error: string;
  }>;
}

/**
 * S3 SDK interface
 */
export interface IS3SDK {
  uploadFile(options: UploadFileOptions): Promise<UploadFileResult>;
  getSignedUrl(options: SignedUrlOptions): Promise<string>;
  deleteFile(options: DeleteFileOptions): Promise<boolean>;
  fileExists(options: FileExistsOptions): Promise<boolean>;
  getFileMetadata(fileId: string): Promise<S3FileMetadata | null>;
  batchUpload(options: BatchUploadOptions): Promise<BatchUploadResult>;
}

/**
 * Zod schemas for validation
 */
export const uploadFileOptionsSchema = z.object({
  body: z.union([z.instanceof(Buffer), z.string()]),
  originalFilename: z.string().min(1),
  contentType: z.string().min(1),
  bucketKey: z.string().min(1),
  s3Key: z.string().optional(),
  folder: z.string().optional(),
  metadata: z.record(z.string()).optional(),
  uploadedByUser: z.string().uuid().optional(),
  uploadedByAdmin: z.string().uuid().optional(),
});

export const signedUrlOptionsSchema = z.object({
  fileId: z.string().uuid(),
  expiresIn: z.number().positive().optional(),
});

export const deleteFileOptionsSchema = z.object({
  fileId: z.string().uuid(),
});

export const fileExistsOptionsSchema = z.object({
  fileId: z.string().uuid(),
});

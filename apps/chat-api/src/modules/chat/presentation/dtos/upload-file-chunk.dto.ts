import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { UPLOAD_FILE_STATUS } from '../../domain/constants/chat.constants';

export const uploadFileChunkRequestSchema = z.object({
  uploadId: z.string(),
  sessionId: z.string().uuid(),
  fileName: z.string(),
  fileSize: z.number().min(1),
  mimeType: z.string(),
  chunk: z.string().base64(),
  chunkIndex: z.number().min(0),
  totalChunks: z.number().min(1),
});

export class UploadFileChunkRequestDto extends createZodDto(
  uploadFileChunkRequestSchema,
) {}

export const uploadFileChunkResponseSchema = z.object({
  success: z.boolean(),
  progress: z.number().min(0).max(100),
  chunksReceived: z.number().min(0).optional(),
  totalChunks: z.number().min(1).optional(),
});

export class UploadFileChunkResponseDto extends createZodDto(
  uploadFileChunkResponseSchema,
) {}

export const fileChunkSchema = z.object({
  uploadId: z.string(),
  sessionId: z.string().uuid(),
  fileName: z.string(),
  fileSize: z.number().min(1),
  mimeType: z.string(),
  chunks: z.map(z.number(), z.instanceof(Buffer)), // This can stay as Buffer since it's internal storage
  totalChunks: z.number().min(1),
  createdAt: z.date(),
  lastProgressEmitted: z.number().optional(),
});

export class FileChunkDto extends createZodDto(fileChunkSchema) {}

export const fileUploadValidationResponseSchema = z.object({
  isValid: z.boolean(),
  error: z.string().optional(),
  details: z
    .object({
      expectedChunkSize: z.number().optional(),
      actualChunkSize: z.number().optional(),
      maxAllowedSize: z.number().optional(),
    })
    .optional(),
});

export class FileUploadValidationResponseDto extends createZodDto(
  fileUploadValidationResponseSchema,
) {}

export const fileUploadProgressResponseSchema = z.object({
  uploadId: z.string(),
  sessionId: z.string().uuid(),
  progress: z.number().min(0).max(100),
  chunksReceived: z.number().min(0).optional(),
  totalChunks: z.number().min(1).optional(),
  status: z.enum(Object.values(UPLOAD_FILE_STATUS) as [string, ...string[]]),
  error: z.string().optional(),
});

export class FileUploadProgressResponseDto extends createZodDto(
  fileUploadProgressResponseSchema,
) {}

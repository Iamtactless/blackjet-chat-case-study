import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const completeFileUploadRequestSchema = z.object({
  uploadId: z.string(),
  sessionId: z.string().uuid(),
});

export class CompleteFileUploadRequestDto extends createZodDto(
  completeFileUploadRequestSchema,
) {}

export const completeFileUploadResponseSchema = z.object({
  uploadId: z.string(),
  sessionId: z.string().uuid(),
  attachment: z.object({
    id: z.string().uuid(),
    s3FileId: z.string().uuid(),
    url: z.string().url(),
    signedUrl: z.string().url(),
    fileName: z.string(),
    fileSize: z.number().nonnegative(),
    mimeType: z.string(),
  }),
});

export class CompleteFileUploadResponseDto extends createZodDto(
  completeFileUploadResponseSchema,
) {}

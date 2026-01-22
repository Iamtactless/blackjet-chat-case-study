import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const readMessageRequestSchema = z.object({
  sessionId: z.string().uuid(),
  messageIds: z.array(z.string().uuid()).optional(),
});

export class ReadMessageRequestDto extends createZodDto(
  readMessageRequestSchema,
) {}

export const readMessageResponseSchema = z.object({
  sessionId: z.string().uuid(),
  userId: z.string().uuid(),
  messageIds: z.array(z.string().uuid()),
  readAt: z.string().datetime(),
  isReadAll: z.boolean(),
});

export class ReadMessageResponseDto extends createZodDto(
  readMessageResponseSchema,
) {}

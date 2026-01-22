import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const unsendMessageRequestSchema = z.object({
  messageId: z.string().uuid(),
});

export class UnsendMessageRequestDto extends createZodDto(
  unsendMessageRequestSchema,
) {}

export const unsendMessageResponseSchema = z.object({
  messageId: z.string().uuid(),
  sessionId: z.string().uuid(),
  deletedBy: z.string().uuid(),
  deletedAt: z.string().datetime(),
});

export class UnsendMessageResponseDto extends createZodDto(
  unsendMessageResponseSchema,
) {}

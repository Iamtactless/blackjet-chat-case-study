import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const editMessageRequestSchema = z.object({
  messageId: z.string().uuid(),
  newContent: z.string().min(1),
});

export class EditMessageRequestDto extends createZodDto(
  editMessageRequestSchema,
) {}

export const editMessageResponseSchema = z.object({
  messageId: z.string().uuid(),
  sessionId: z.string().uuid(),
  content: z.string(),
  originalContent: z.string(),
  editedBy: z.string().uuid(),
  editedAt: z.string().datetime(),
});

export class EditMessageResponseDto extends createZodDto(
  editMessageResponseSchema,
) {}

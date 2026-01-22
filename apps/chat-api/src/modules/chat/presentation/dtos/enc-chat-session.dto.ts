import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const endChatSessionRequestSchema = z.object({
  sessionId: z.string().uuid(),
});

export class EndChatSessionRequestDto extends createZodDto(
  endChatSessionRequestSchema,
) {}

export const endChatSessionResponseSchema = z.object({
  success: z.boolean(),
  session: z.object({
    id: z.string().uuid(),
    endChatPromptedAt: z.string().datetime(),
  }),
});

export class EndChatSessionResponseDto extends createZodDto(
  endChatSessionResponseSchema,
) {}

export const endChatPromptSchema = z.object({
  sessionId: z.string().uuid(),
  promptedAt: z.string().datetime(),
  message: z.string().optional(),
  autoCloseWarning: z.string().optional(),
});

export class EndChatPromptDto extends createZodDto(endChatPromptSchema) {}

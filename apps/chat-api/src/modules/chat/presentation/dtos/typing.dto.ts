import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { USER_TYPE } from '../../domain/constants/chat.constants';

export const typingRequestSchema = z.object({
  sessionId: z.string().uuid(),
  isTyping: z.boolean().optional().default(false),
});

export class TypingRequestDto extends createZodDto(typingRequestSchema) {}

export const typingResponseSchema = z.object({
  sessionId: z.string().uuid(),
  userId: z.string().uuid(),
  isTyping: z.boolean(),
  name: z.string(),
  senderType: z.nativeEnum(USER_TYPE),
});

export class TypingResponseDto extends createZodDto(typingResponseSchema) {}

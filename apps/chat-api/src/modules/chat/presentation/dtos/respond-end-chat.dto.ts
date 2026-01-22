import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import {
  RESPOND_END_CHAT,
  SESSION_STATUS,
} from '../../domain/constants/chat.constants';

export const respondEndChatRequestSchema = z.object({
  sessionId: z.string().uuid(),
  response: z.nativeEnum(RESPOND_END_CHAT),
});

export class RespondEndChatRequestDto extends createZodDto(
  respondEndChatRequestSchema,
) {}

export const respondEndChatResponseSchema = z.object({
  success: z.boolean(),
  session: z.object({
    id: z.string().uuid(),
    status: z.nativeEnum(SESSION_STATUS),
    endChatResponse: z.nativeEnum(RESPOND_END_CHAT),
    endChatRespondedAt: z.string().datetime(),
  }),
});

export class RespondEndChatResponseDto extends createZodDto(
  respondEndChatResponseSchema,
) {}

export const endChatResponseSchema = z.object({
  sessionId: z.string().uuid(),
  response: z.nativeEnum(RESPOND_END_CHAT),
  respondedAt: z.string().datetime(),
  newStatus: z.nativeEnum(SESSION_STATUS),
});

export class EndChatResponseDto extends createZodDto(endChatResponseSchema) {}

export const sessionClosedSchema = z.object({
  sessionId: z.string().uuid(),
  userId: z.string().uuid().nullable(),
  closedAt: z.string().datetime(),
  reason: z.string().optional(),
});

export class SessionClosedDto extends createZodDto(sessionClosedSchema) {}

import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { SESSION_PARTICIPANT_STATUS } from '../../domain/constants/chat.constants';

export const initializeChatPublicRequestSchema = z.object({
  metadata: z.record(z.unknown()).optional(),
});

export class InitializeChatPublicRequestDto extends createZodDto(
  initializeChatPublicRequestSchema,
) {}

export const initializeChatPublicResponseSchema = z.object({
  status: z.nativeEnum(SESSION_PARTICIPANT_STATUS),
  sessionId: z.string().uuid(),
  name: z.string().nullable().optional(),
  assignedAdmins: z.array(
    z.object({
      id: z.string().uuid(),
      name: z.string(),
      firstName: z.string(),
      lastName: z.string(),
      status: z.nativeEnum(SESSION_PARTICIPANT_STATUS),
    }),
  ),
  isRestored: z.boolean(),
  workingHours: z
    .object({
      start: z.string(),
      end: z.string(),
      timezone: z.string(),
    })
    .optional(),
});

export class InitializeChatPublicResponseDto extends createZodDto(
  initializeChatPublicResponseSchema,
) {}

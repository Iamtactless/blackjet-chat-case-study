import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { SESSION_PARTICIPANT_STATUS } from '~/modules/chat/domain/constants/chat.constants';

export const adminInitResponseSchema = z.object({
  success: z.boolean(),
  adminId: z.string().uuid(),
  name: z.string().nullable(),
  message: z.string().optional(),
  overview: z.object({
    onlineAdmins: z.array(
      z.object({
        id: z.string().uuid(),
        name: z.string(),
        status: z.nativeEnum(SESSION_PARTICIPANT_STATUS),
        lastSeenAt: z.string().datetime().nullable(),
        activeSessionCount: z.number(),
        isAvailable: z.boolean(),
      }),
    ),
    totalOnlineAdmins: z.number(),
    timestamp: z.string().datetime(),
  }),
});

export class AdminInitResponseDto extends createZodDto(
  adminInitResponseSchema,
) {}

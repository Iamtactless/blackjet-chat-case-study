import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { SESSION_PARTICIPANT_STATUS } from '~/modules/chat/domain/constants/chat.constants';

export const getAdminStatsResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  stats: z.object({
    activeSessionCount: z.number().int().nonnegative(),
    onlineAdminCount: z.number().int().nonnegative(),
    status: z.nativeEnum(SESSION_PARTICIPANT_STATUS),
  }),
});

export class GetAdminStatsResponseDto extends createZodDto(
  getAdminStatsResponseSchema,
) {}

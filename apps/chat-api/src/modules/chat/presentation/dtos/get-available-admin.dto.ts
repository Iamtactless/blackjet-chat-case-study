import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { SESSION_PARTICIPANT_STATUS } from '~/modules/chat/domain/constants/chat.constants';

export const getAvailableAdminRequestSchema = z.object({
  includeSupervisor: z.boolean().optional().default(false),
});

export class GetAvailableAdminRequestDto extends createZodDto(
  getAvailableAdminRequestSchema,
) {}

export const getAvailableAdminResponseSchema = z.object({
  success: z.boolean(),
  availableAdmins: z.array(
    z.object({
      id: z.string().uuid(),
      name: z.string(),
      status: z.nativeEnum(SESSION_PARTICIPANT_STATUS),
      lastSeenAt: z.string().datetime().nullable(),
      activeSessionCount: z.number(),
      isAvailable: z.boolean(),
    }),
  ),
  totalAvailableAdmins: z.number().nonnegative(),
  totalOnlineAdmins: z.number().nonnegative(),
  timestamp: z.string().datetime(),
});

export class GetAvailableAdminResponseDto extends createZodDto(
  getAvailableAdminResponseSchema,
) {}

import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { SESSION_PARTICIPANT_STATUS } from '../../domain/constants/chat.constants';

export const adminUpdateStatusRequestSchema = z.object({
  status: z.nativeEnum(SESSION_PARTICIPANT_STATUS),
});

export class AdminUpdateStatusRequestDto extends createZodDto(
  adminUpdateStatusRequestSchema,
) {}

export const adminUpdateStatusResponseSchema = z.object({
  success: z.boolean(),
  status: z.nativeEnum(SESSION_PARTICIPANT_STATUS),
});

export class AdminUpdateStatusResponseDto extends createZodDto(
  adminUpdateStatusResponseSchema,
) {}

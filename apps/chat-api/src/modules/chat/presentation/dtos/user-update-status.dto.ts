import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import {
  SESSION_PARTICIPANT_STATUS,
  USER_TYPE,
} from '../../domain/constants/chat.constants';

export const userUpdateStatusRequestSchema = z.object({
  sessionId: z.string().uuid(),
  status: z.nativeEnum(SESSION_PARTICIPANT_STATUS),
});

export class UserUpdateStatusRequestDto extends createZodDto(
  userUpdateStatusRequestSchema,
) {}

export const userUpdateStatusResponseSchema = z.object({
  sessionId: z.string().uuid(),
  userId: z.string().uuid(),
  userType: z.nativeEnum(USER_TYPE),
  userName: z.string(),
  status: z.nativeEnum(SESSION_PARTICIPANT_STATUS),
  previousStatus: z.nativeEnum(SESSION_PARTICIPANT_STATUS),
});

export class UserUpdateStatusResponseDto extends createZodDto(
  userUpdateStatusResponseSchema,
) {}

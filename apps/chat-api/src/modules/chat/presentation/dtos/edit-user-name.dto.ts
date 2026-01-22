import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { USER_TYPE } from '../../domain/constants/chat.constants';

export const editUserNameRequestSchema = z.object({
  sessionId: z.string().uuid(),
  newName: z.string().min(1),
});

export class EditUserNameRequestDto extends createZodDto(
  editUserNameRequestSchema,
) {}

export const editUserNameResponseSchema = z.object({
  sessionId: z.string().uuid(),
  previousName: z.string().optional(),
  newName: z.string(),
  userId: z.string().uuid(),
  userType: z.nativeEnum(USER_TYPE),
  updatedBy: z.string().uuid(),
  updatedAt: z.string().datetime(),
});

export class EditUserNameResponseDto extends createZodDto(
  editUserNameResponseSchema,
) {}

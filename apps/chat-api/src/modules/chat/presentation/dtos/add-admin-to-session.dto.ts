import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const addAdminToSessionRequestSchema = z.object({
  sessionId: z.string().uuid(),
  targetAdminId: z.string().uuid(),
});

export class AddAdminToSessionRequestDto extends createZodDto(
  addAdminToSessionRequestSchema,
) {}

export const addAdminToSessionResponseSchema = z.object({
  sessionId: z.string().uuid(),
  addedAdminId: z.string().uuid(),
  addedAdminName: z.string(),
  addedBy: z.string().uuid(),
  addedByName: z.string(),
  joinedAt: z.string().datetime(),
});

export class AddAdminToSessionResponseDto extends createZodDto(
  addAdminToSessionResponseSchema,
) {}

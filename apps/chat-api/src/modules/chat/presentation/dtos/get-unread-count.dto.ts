import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const getUnreadCountRequestSchema = z.object({
  sessionId: z.string().uuid(),
});

export class GetUnreadCountRequestDto extends createZodDto(
  getUnreadCountRequestSchema,
) {}

export const getUnreadCountResponseSchema = z.object({
  sessionId: z.string().uuid(),
  unreadCount: z.number().nonnegative(),
  isInitial: z.boolean().optional(),
  timestamp: z.string().datetime().optional(),
});

export class GetUnreadCountResponseDto extends createZodDto(
  getUnreadCountResponseSchema,
) {}

import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const autoEndInactiveSessionResponseSchema = z.object({
  total: z.number().int().nonnegative(),
  success: z.number().int().nonnegative(),
  failed: z.number().int().nonnegative(),
  inactivityMinutes: z.number().int().nonnegative(),
});

export class AutoEndInactiveSessionResponseDto extends createZodDto(
  autoEndInactiveSessionResponseSchema,
) {}

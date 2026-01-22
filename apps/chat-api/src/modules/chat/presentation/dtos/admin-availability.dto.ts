import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const adminAvailabilityResponseSchema = z.object({
  isAvailable: z.boolean(),
  hasOnlineAdmins: z.boolean(),
  isWithinWorkingHours: z.boolean(),
  offlineMessage: z.string().nullable(),
  workingHours: z
    .object({
      start: z.string(),
      end: z.string(),
      timezone: z.string(),
    })
    .optional(),
});

export class AdminAvailabilityResponseDto extends createZodDto(
  adminAvailabilityResponseSchema,
) {}

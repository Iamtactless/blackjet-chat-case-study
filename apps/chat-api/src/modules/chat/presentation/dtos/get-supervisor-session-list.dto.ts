import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import {
  GET_SUPERVISOR_SESSION_LIST_ASSIGNMENT_STATUS,
  GET_SUPERVISOR_SESSION_LIST_SORT_BY,
} from '../../domain/constants/chat.constants';

import {
  getAdminSessionListRequestSchema,
  getAdminSessionSchema,
} from './get-admin-session-list.dto';

export const getSupervisorSessionListRequestSchema =
  getAdminSessionListRequestSchema
    .pick({
      limit: true,
      offset: true,
      sortDirection: true,
      status: true,
    })
    .extend({
      sortBy: z
        .nativeEnum(GET_SUPERVISOR_SESSION_LIST_SORT_BY)
        .default(GET_SUPERVISOR_SESSION_LIST_SORT_BY.LAST_ACTIVITY_AT)
        .optional(),
      assignmentStatus: z
        .nativeEnum(GET_SUPERVISOR_SESSION_LIST_ASSIGNMENT_STATUS)
        .default(GET_SUPERVISOR_SESSION_LIST_ASSIGNMENT_STATUS.ALL)
        .optional(),
      search: z.string().optional(),
    });

export class GetSupervisorSessionListRequestDto extends createZodDto(
  getSupervisorSessionListRequestSchema,
) {}

export const getSupervisorSessionSchema = getAdminSessionSchema.omit({
  assignment: true,
});

export class GetSupervisorSessionDto extends createZodDto(
  getSupervisorSessionSchema,
) {}

export const getSupervisorSessionListResponseSchema = z.object({
  success: z.boolean().default(true),
  sessions: z.array(getSupervisorSessionSchema),
  pagination: z.object({
    total: z.number(),
    limit: z.number(),
    offset: z.number(),
    hasMore: z.boolean(),
  }),
});

export class GetSupervisorSessionListResponseDto extends createZodDto(
  getSupervisorSessionListResponseSchema,
) {}

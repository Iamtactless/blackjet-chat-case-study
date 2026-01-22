import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import {
  APP_VARIABLE_DEFAULT_VALUES,
  DEFAULT_PAGINATION,
  GET_ADMIN_SESSION_LIST_ASSIGNMENT_FILTER,
  GET_ADMIN_SESSION_LIST_SORT_BY,
  MEMBERSHIP_STATUS,
  SESSION_PARTICIPANT_LEFT_REASONS,
  SESSION_PARTICIPANT_STATUS,
  SESSION_STATUS,
  SORT_DIRECTION,
  USER_TYPE,
} from '../../domain/constants/chat.constants';

export const getAdminSessionListRequestSchema = z.object({
  limit: z
    .number()
    .int()
    .positive()
    .max(100)
    .default(DEFAULT_PAGINATION.LIMIT)
    .optional(),
  offset: z
    .number()
    .int()
    .nonnegative()
    .default(DEFAULT_PAGINATION.OFFSET)
    .optional(),
  status: z
    .array(z.nativeEnum(SESSION_STATUS))
    .default([SESSION_STATUS.ACTIVE])
    .optional(), // Filter by session status if needed
  sortBy: z
    .nativeEnum(GET_ADMIN_SESSION_LIST_SORT_BY)
    .default(GET_ADMIN_SESSION_LIST_SORT_BY.LAST_ACTIVITY_AT)
    .optional(),
  sortDirection: z
    .nativeEnum(SORT_DIRECTION)
    .default(SORT_DIRECTION.DESC)
    .optional(),
  assignmentFilter: z
    .nativeEnum(GET_ADMIN_SESSION_LIST_ASSIGNMENT_FILTER)
    .default(GET_ADMIN_SESSION_LIST_ASSIGNMENT_FILTER.ALL)
    .optional(),
  lookbackDays: z
    .number()
    .int()
    .nonnegative()
    .max(365)
    .default(APP_VARIABLE_DEFAULT_VALUES.ADMIN_CHAT_HISTORY_LOOKBACK_DAYS)
    .optional(),
});

export class GetAdminSessionListRequestDto extends createZodDto(
  getAdminSessionListRequestSchema,
) {}

export const adminAssignmentInfoSchema = z.object({
  isCurrentlyAssigned: z.boolean(),
  joinedAt: z.string().datetime(),
  leftAt: z.string().datetime().nullable(),
  leftReason: z.nativeEnum(SESSION_PARTICIPANT_LEFT_REASONS).nullable(),
});

export const assignedAdminInfoSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().email(),
  status: z.nativeEnum(SESSION_PARTICIPANT_STATUS),
});

export const getAdminSessionSchema = z.object({
  sessionId: z.string().uuid(),
  status: z.nativeEnum(SESSION_STATUS),
  createdAt: z.string().datetime().nullable(),
  lastActivityAt: z.string().datetime(),
  user: z
    .object({
      id: z.string().uuid(),
      name: z.string(),
      type: z.nativeEnum(USER_TYPE),
      email: z.string().email().optional(),
      avatarUrl: z.string().url().optional(),
      firstName: z.string().optional(),
      middleName: z.string().optional(),
      lastName: z.string().optional(),
      preferredName: z.string().optional(),
      isPublicUser: z.boolean(),
      membership: z.object({
        status: z
          .nativeEnum(MEMBERSHIP_STATUS)
          .nullable()
          .default(MEMBERSHIP_STATUS.PUBLIC_USER),
        name: z.string().nullable(),
        activationDate: z.coerce.date().nullable(),
      }),
      device: z.object({
        platform: z.string().nullable(),
        deviceId: z.string().nullable(),
        deviceName: z.string().nullable(),
      }),
    })
    .optional(),
  userPresence: z
    .object({
      status: z.nativeEnum(SESSION_PARTICIPANT_STATUS),
      lastSeen: z.string().datetime().nullable(),
    })
    .optional(),
  assignment: adminAssignmentInfoSchema.optional(),
  assignedAdmins: z.array(assignedAdminInfoSchema),
  joinedSupervisors: z.array(assignedAdminInfoSchema).optional(),
  unreadCount: z.number().min(0),
  totalMessages: z.number().min(0),
  lastMessage: z
    .object({
      id: z.string().uuid(),
      content: z.string(),
      preview: z.string().max(100).nullable(),
      timestamp: z.string().datetime(),
      senderType: z.nativeEnum(USER_TYPE),
      senderName: z.string(),
    })
    .nullable(),
});

export class GetAdminSessionDto extends createZodDto(getAdminSessionSchema) {}

export const getAdminSessionListResponseSchema = z.object({
  success: z.boolean().default(true),
  sessions: z.array(getAdminSessionSchema),
  pagination: z.object({
    total: z.number(),
    limit: z.number(),
    offset: z.number(),
    hasMore: z.boolean(),
  }),
});

export class GetAdminSessionListResponseDto extends createZodDto(
  getAdminSessionListResponseSchema,
) {}

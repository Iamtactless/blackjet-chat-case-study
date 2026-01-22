import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import {
  DEFAULT_PAGINATION,
  SESSION_EVENT_TYPE,
  USER_TYPE,
} from '../../domain/constants/chat.constants';

export const getAdminChatHistoryRequestSchema = z.object({
  sessionId: z.string().uuid(),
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
});

export class GetAdminChatHistoryRequestDto extends createZodDto(
  getAdminChatHistoryRequestSchema,
) {}

export const adminChatHistoryTimelineSchema = z.object({
  id: z.string().uuid(),
  type: z.enum(['MESSAGE', 'EVENT']),
  eventType: z.nativeEnum(SESSION_EVENT_TYPE),
  timestamp: z.string().datetime(),
  actor: z
    .object({
      id: z.string().uuid(),
      name: z.string(),
      type: z.nativeEnum(USER_TYPE),
    })
    .optional(),
  target: z
    .object({
      id: z.string().uuid().optional(),
      name: z.string(),
      type: z.nativeEnum(USER_TYPE),
    })
    .optional(),
  message: z
    .object({
      content: z.string(),
      status: z.string(),
      isRead: z.boolean(),
      editedAt: z.string().datetime().nullable().optional(),
      attachments: z
        .array(
          z.object({
            id: z.string().uuid(),
            url: z.string().url(),
            s3FileId: z.string().uuid(),
            fileName: z.string(),
            fileSize: z.number().nonnegative(),
            mimeType: z.string(),
          }),
        )
        .optional()
        .nullable(),
    })
    .optional(),
  eventData: z
    .object({
      description: z.string().optional(),
      reason: z.string().optional(),
      details: z.record(z.unknown()).optional(),
    })
    .optional(),
  metadata: z.record(z.unknown()).optional(),
});

export class AdminChatHistoryTimelineDto extends createZodDto(
  adminChatHistoryTimelineSchema,
) {}

export const getAdminChatHistoryResponseSchema = z.object({
  success: z.boolean().default(true),
  sessionId: z.string().uuid(),
  timeline: z.array(adminChatHistoryTimelineSchema),
  unreadCount: z.number().int().nonnegative(),
  pagination: z.object({
    total: z.number(),
    limit: z.number(),
    offset: z.number(),
    hasMore: z.boolean(),
  }),
});

export class GetAdminChatHistoryResponseDto extends createZodDto(
  getAdminChatHistoryResponseSchema,
) {}

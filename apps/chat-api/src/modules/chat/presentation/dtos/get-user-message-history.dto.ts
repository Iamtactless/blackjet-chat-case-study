import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import {
  MESSAGE_TYPE,
  SESSION_EVENT_TYPE,
  SESSION_STATUS,
  SESSION_TYPE,
  USER_TYPE,
} from '../../domain/constants/chat.constants';

export const getUserMessageHistoryRequestSchema = z.object({
  limit: z.number().min(1).max(100).optional().default(50),
  offset: z.number().min(0).optional().default(0),
  enhanced: z.boolean().optional().default(true),
});

export class GetUserMessageHistoryRequestDto extends createZodDto(
  getUserMessageHistoryRequestSchema,
) {}

export const sessionHistorySchema = z.object({
  id: z.string().uuid(),
  status: z.nativeEnum(SESSION_STATUS),
  type: z.nativeEnum(SESSION_TYPE),
  creator: z.object({
    id: z.string().uuid(),
    userType: z.nativeEnum(USER_TYPE),
    name: z.string(),
  }),
  endChatPromptedAt: z.string().datetime().nullable(),
  endedAt: z.string().datetime().nullable(),
  lastActivityAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime().nullable(),
  modifiedAt: z.string().datetime().nullable(),
  metadata: z.record(z.any()).nullable(),
  timeline: z.array(
    z.object({
      id: z.string().uuid(),
      type: z.nativeEnum(SESSION_EVENT_TYPE),
      sessionId: z.string().uuid(),
      messageType: z.nativeEnum(MESSAGE_TYPE),
      content: z.string(),
      senderId: z.string().uuid(),
      senderType: z.nativeEnum(USER_TYPE),
      senderName: z.string(),
      readInfo: z
        .object({
          readByAdmin: z.boolean(),
          readAt: z.string().datetime().nullable(),
        })
        .nullable(),
      isEdited: z.boolean(),
      isDeleted: z.boolean(),
      createdAt: z.string().datetime(),
      modifieddAt: z.string().datetime(),
      attachments: z
        .array(
          z.object({
            id: z.string().uuid(),
            url: z.string().url(),
            s3FileId: z.string(),
            name: z.string(),
            size: z.number(),
            mimeType: z.string(),
          }),
        )
        .nullable(),
    }),
  ),
  unreadCount: z.number(),
  totalMessages: z.number(),
  totalEvents: z.number(),
});

export const getUserMessageHistoryResponseSchema = z.object({
  sessions: z.array(sessionHistorySchema),
  pagination: z.object({
    total: z.number(),
    limit: z.number(),
    offset: z.number(),
    hasMore: z.boolean(),
  }),
});

export class GetUserMessageHistoryResponseDto extends createZodDto(
  getUserMessageHistoryResponseSchema,
) {}

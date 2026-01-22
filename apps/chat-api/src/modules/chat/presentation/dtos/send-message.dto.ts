import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import {
  MESSAGE_STATUS,
  MESSAGE_TYPE,
  USER_TYPE,
} from '../../domain/constants/chat.constants';

export const sendMessageRequestSchema = z
  .object({
    sessionId: z.string().uuid(),
    content: z.string().optional(),
    attachmentIds: z.array(z.string().uuid()).optional(),
  })
  .refine(
    (data) => {
      // Must have either content or attachments
      const hasContent = data.content && data.content.trim().length > 0;
      const hasAttachments =
        data.attachmentIds && data.attachmentIds.length > 0;
      return hasContent || hasAttachments;
    },
    {
      message: 'Message must have either content or at least one attachment',
    },
  );

export class SendMessageRequestDto extends createZodDto(
  sendMessageRequestSchema,
) {}

export const sendMessageResponseSchema = z.object({
  messageId: z.string().uuid(),
  sessionId: z.string().uuid(),
  senderId: z.string().uuid(),
  senderType: z.nativeEnum(USER_TYPE),
  senderName: z.string(),
  content: z.string(),
  type: z.nativeEnum(MESSAGE_TYPE),
  status: z.nativeEnum(MESSAGE_STATUS),
  createdAt: z.string().datetime(),
  isPublicUser: z.boolean(),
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
    .optional(),
});

export class SendMessageResponseDto extends createZodDto(
  sendMessageResponseSchema,
) {}

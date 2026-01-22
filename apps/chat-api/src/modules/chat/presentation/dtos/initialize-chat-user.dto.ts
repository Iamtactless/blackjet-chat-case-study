import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { initializeChatPublicResponseSchema } from './initialize-chat-public.dto';

export const initializeChatUserRequestSchema = z.object({});

export class InitializeChatUserRequestDto extends createZodDto(
  initializeChatUserRequestSchema,
) {}

export const initializeChatUserResponseSchema =
  initializeChatPublicResponseSchema.extend({
    offlineMessage: z.string().optional(),
  });

export class InitializeChatUserResponseDto extends createZodDto(
  initializeChatUserResponseSchema,
) {}

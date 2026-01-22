import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import {
  RESPOND_END_CHAT,
  SESSION_PARTICIPANT_STATUS,
  SESSION_STATUS,
  USER_TYPE,
} from '../../domain/constants/chat.constants';
import {
  SESSION_LIST_UPDATE_TYPE,
  SessionListUpdateType,
} from '../../domain/constants/event.constants';

const baseSchema = z.object({
  timestamp: z.string().datetime().optional(),
});

export class BaseChangesDto extends createZodDto(baseSchema) {}

export type GenericChangesDto = BaseChangesDto & {
  [key: string]: unknown;
};

export const userTypingChangesSchema = baseSchema.extend({
  sessionId: z.string().uuid(),
  userId: z.string().uuid(),
  isTyping: z.boolean(),
  name: z.string().optional(),
  senderType: z.nativeEnum(USER_TYPE).optional(),
});

export class UserTypingChangesDto extends createZodDto(
  userTypingChangesSchema,
) {}

export const userStatusChangesSchema = baseSchema.extend({
  userId: z.string().uuid(),
  status: z.nativeEnum(SESSION_PARTICIPANT_STATUS),
  previousStatus: z.nativeEnum(SESSION_PARTICIPANT_STATUS).optional(),
  trigger: z.string().optional(),
  triggerDetails: z
    .object({
      reason: z.string().optional(),
      automaticAfterMs: z.number().optional(),
    })
    .optional(),
  isPublicUser: z.boolean(),
  sessionId: z.string().uuid(),
});

export class UserStatusChangesDto extends createZodDto(
  userStatusChangesSchema,
) {}

export const messageEditedChagnesSchema = baseSchema.extend({
  messageId: z.string().uuid(),
  content: z.string(),
  editedAt: z.string().datetime(),
  editedBy: z.string().uuid(),
  originalContent: z.string().optional(),
});

export class MessageEditedChangesDto extends createZodDto(
  messageEditedChagnesSchema,
) {}

export const messageUnsentChangesSchema = baseSchema.extend({
  messageId: z.string().uuid(),
  deletedAt: z.string().datetime(),
  deletedBy: z.string().uuid(),
});

export class MessageUnsentChangesDto extends createZodDto(
  messageUnsentChangesSchema,
) {}

export const messageReceivedChangesSchema = baseSchema.extend({
  messageId: z.string().uuid(),
  content: z.string(),
  senderType: z.nativeEnum(USER_TYPE),
  createdAt: z.string().datetime(),
});

export class MessageReceivedChangesDto extends createZodDto(
  messageReceivedChangesSchema,
) {}

export const adminAssignmentChangesSchema = baseSchema.extend({
  adminId: z.string().uuid(),
  assignedAt: z.string().datetime(),
});

export class AdminAssignmentChangesDto extends createZodDto(
  adminAssignmentChangesSchema,
) {}

export const messageReadChangesSchema = baseSchema.extend({
  userId: z.string().uuid(),
  messageIds: z.array(z.string().uuid()),
  readAt: z.string().datetime(),
  readCount: z.number().optional(),
});

export class MessageReadChangesDto extends createZodDto(
  messageReadChangesSchema,
) {}

export const userNameUpdatedChangesSchema = baseSchema.extend({
  previousName: z.string(),
  newName: z.string(),
  updatedBy: z.string().uuid(),
  sessionId: z.string().uuid(),
});

export class UserNameUpdatedChangesDto extends createZodDto(
  userNameUpdatedChangesSchema,
) {}

export const endChatInitiatedChangesSchema = baseSchema.extend({
  promptedBy: z.string().uuid(),
  promptedAt: z.string().datetime(),
  message: z.string().optional(),
});

export class EndChatInitiatedChangesDto extends createZodDto(
  endChatInitiatedChangesSchema,
) {}

export const endChatResponseChangesSchema = baseSchema.extend({
  response: z.nativeEnum(RESPOND_END_CHAT),
  respondedAt: z.string().datetime(),
  newStatus: z.nativeEnum(SESSION_STATUS).optional(),
  sessionClosed: z.boolean().optional(),
});

export class EndChatResponseChangesDto extends createZodDto(
  endChatResponseChangesSchema,
) {}

export const sessionAddedChangesSchema = baseSchema.extend({
  adminId: z.string().uuid(),
  userId: z.string().uuid(),
  sessionId: z.string().uuid(),
  assignedAt: z.string().datetime(),
});

export class SessionAddedChangesDto extends createZodDto(
  sessionAddedChangesSchema,
) {}

export const sessionRemovedChangesSchema = baseSchema.extend({
  adminId: z.string().uuid(),
  sessionId: z.string().uuid(),
  removedAt: z.string().datetime(),
});

export class SessionRemovedChangesDto extends createZodDto(
  sessionRemovedChangesSchema,
) {}

export type SessionListUpdateChanges<T extends SessionListUpdateType> =
  T extends typeof SESSION_LIST_UPDATE_TYPE.USER_TYPING
    ? UserTypingChangesDto
    : T extends
        | typeof SESSION_LIST_UPDATE_TYPE.STATUS_CHANGED
        | typeof SESSION_LIST_UPDATE_TYPE.USER_PRESENCE_CHANGED
    ? UserStatusChangesDto
    : T extends typeof SESSION_LIST_UPDATE_TYPE.MESSAGE_EDITED
    ? MessageEditedChangesDto
    : T extends typeof SESSION_LIST_UPDATE_TYPE.MESSAGE_UNSENT
    ? MessageUnsentChangesDto
    : T extends typeof SESSION_LIST_UPDATE_TYPE.MESSAGE_RECEIVED
    ? MessageReceivedChangesDto
    : T extends
        | typeof SESSION_LIST_UPDATE_TYPE.ADMIN_ASSIGNED
        | typeof SESSION_LIST_UPDATE_TYPE.ADMIN_UNASSIGNED
    ? AdminAssignmentChangesDto
    : T extends typeof SESSION_LIST_UPDATE_TYPE.MESSAGE_READ
    ? MessageReadChangesDto
    : T extends typeof SESSION_LIST_UPDATE_TYPE.USER_NAME_UPDATED
    ? UserNameUpdatedChangesDto
    : T extends typeof SESSION_LIST_UPDATE_TYPE.END_CHAT_INITIATED
    ? EndChatInitiatedChangesDto
    : T extends typeof SESSION_LIST_UPDATE_TYPE.END_CHAT_RESPONDED
    ? EndChatResponseChangesDto
    : T extends typeof SESSION_LIST_UPDATE_TYPE.SESSION_ADDED
    ? SessionAddedChangesDto
    : T extends typeof SESSION_LIST_UPDATE_TYPE.SESSION_REMOVED
    ? SessionRemovedChangesDto
    : GenericChangesDto;

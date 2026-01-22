import { UserType } from '@blackjet/auth';
import { MainSchema } from '@blackjet/database';
import { generateUUID } from '@blackjet/uuid';

import {
  MAX_EDIT_MESSAGE_DURATION_MS,
  MESSAGE_STATUS,
  MessageStatus,
  MessageType,
  USER_TYPE,
} from '../constants/chat.constants';

import { MessageSenderTypeNotFoundException } from '~/modules/chat/domain/exceptions/message.exception';

export class Message implements MainSchema.NewMessage {
  constructor(
    public readonly id: string,
    public readonly sessionId: string,
    public readonly senderUserId: string | null,
    public readonly senderAdminId: string | null,
    public readonly publicUserIdentifier: string | null,
    public readonly messageType: MessageType,
    public readonly content: string | null,
    public readonly status: MessageStatus,
    public readonly originalContent: string | null,
    public readonly deletedAt: Date | null,
    public readonly canEditUntil: Date | null,
    public readonly createdAt: Date | null,
    public readonly editedAt: Date | null,
    public readonly sequenceNumber: number,
  ) {}

  static fromDb(data: MainSchema.Message): Message {
    return new Message(
      data.id,
      data.sessionId,
      data.senderUserId,
      data.senderAdminId,
      data.publicUserIdentifier,
      data.messageType,
      data.content,
      data.status,
      data.originalContent,
      data.deletedAt,
      data.canEditUntil,
      data.createdAt,
      data.editedAt,
      data.sequenceNumber,
    );
  }

  static create(payload: {
    userId: string;
    userType: UserType;
    sessionId: string;
    messageType: MessageType;
    content?: string;
    originalContent?: string;
  }): Message {
    const now = new Date();
    const id = generateUUID();
    const maxEditMessageTime = new Date(
      now.getTime() + MAX_EDIT_MESSAGE_DURATION_MS,
    );

    return new Message(
      id,
      payload.sessionId,
      payload.userType === USER_TYPE.USER ? payload.userId : null,
      payload.userType === USER_TYPE.ADMIN ? payload.userId : null,
      payload.userType === USER_TYPE.PUBLIC ? payload.userId : null,
      payload.messageType,
      payload.content ?? null,
      MESSAGE_STATUS.SENT,
      payload.originalContent ?? null,
      null, // deletedAt
      maxEditMessageTime, // canEditUntil
      now, // createdAt
      null, // editedAt
      0, // sequenceNumber
    );
  }

  get senderType(): UserType {
    if (this.senderUserId) return USER_TYPE.USER;
    if (this.senderAdminId) return USER_TYPE.ADMIN;
    if (this.publicUserIdentifier) return USER_TYPE.PUBLIC;
    throw new MessageSenderTypeNotFoundException();
  }
}

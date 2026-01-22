import { UserType } from '@blackjet/auth';
import { MainSchema } from '@blackjet/database';
import { generateUUID } from '@blackjet/uuid';

import { USER_TYPE } from '../constants/chat.constants';

export class MessageReadReceipt implements MainSchema.NewMessageReadReceipt {
  constructor(
    public readonly id: string,
    public readonly messageId: string,
    public readonly userId: string | null,
    public readonly adminId: string | null,
    public readonly publicUserIdentifier: string | null,
    public readonly readAt: Date,
  ) {}

  static fromDb(data: MainSchema.MessageReadReceipt): MessageReadReceipt {
    return new MessageReadReceipt(
      data.id,
      data.messageId,
      data.userId,
      data.adminId,
      data.publicUserIdentifier,
      data.readAt,
    );
  }

  static create(payload: {
    messageId: string;
    userId: string;
    userType: UserType;
  }): MessageReadReceipt {
    return new MessageReadReceipt(
      generateUUID(),
      payload.messageId,
      payload.userType === USER_TYPE.USER ? payload.userId : null,
      payload.userType === USER_TYPE.ADMIN ? payload.userId : null,
      payload.userType === USER_TYPE.PUBLIC ? payload.userId : null,
      new Date(),
    );
  }
}

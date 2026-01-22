import { UserType } from '@blackjet/auth';
import { MainSchema } from '@blackjet/database';
import { generateUUID } from '@blackjet/uuid';

import {
  SESSION_PARTICIPANT_STATUS,
  SessionParticipantLeftReason,
  SessionParticipantRole,
  SessionParticipantStatus,
} from '~/modules/chat/domain/constants/chat.constants';

export class SessionParticipant implements MainSchema.NewSessionParticipant {
  constructor(
    public readonly id: string,
    public readonly sessionId: string,
    public readonly userId: string | null,
    public readonly adminId: string | null,
    public readonly publicUserIdentifier: string | null,
    public readonly role: SessionParticipantRole,
    public readonly status: SessionParticipantStatus,
    public readonly socketId: string | null,
    public readonly isCurrentlyAssigned: boolean,
    public readonly joinedAt: Date,
    public readonly leftAt: Date | null,
    public readonly leftReason: SessionParticipantLeftReason | null,
    public readonly lastSeenAt: Date | null,
    public readonly createdAt: Date | null,
    public readonly modifiedAt: Date | null,
    public readonly unreadCount: number,
    public readonly lastReadAt: Date | null,
    public readonly lastReadMessageId: string | null,
    public readonly messagesHandled: number,
    public readonly firstResponseAt: Date | null,
  ) {}

  static fromDb(data: MainSchema.SessionParticipant): SessionParticipant {
    return new SessionParticipant(
      data.id,
      data.sessionId,
      data.userId,
      data.adminId,
      data.publicUserIdentifier,
      data.role,
      data.status,
      data.socketId,
      data.isCurrentlyAssigned,
      data.joinedAt,
      data.leftAt,
      data.leftReason,
      data.lastSeenAt,
      data.createdAt,
      data.modifiedAt,
      data.unreadCount,
      data.lastReadAt,
      data.lastReadMessageId,
      data.messagesHandled,
      data.firstResponseAt,
    );
  }

  static create(params: {
    sessionId: string;
    userId: string;
    userType: UserType;
    role: SessionParticipantRole;
    socketId?: string;
    isCurrentlyAssigned?: boolean;
  }): SessionParticipant {
    const now = new Date();
    const id = generateUUID();

    return new SessionParticipant(
      id,
      params.sessionId,
      params.userType === 'user' ? params.userId : null,
      params.userType === 'admin' ? params.userId : null,
      params.userType === 'public' ? params.userId : null,
      params.role,
      SESSION_PARTICIPANT_STATUS.ONLINE,
      params.socketId ?? null,
      params.isCurrentlyAssigned ?? false, // isCurrentlyAssigned
      now, // joinedAt
      null, // leftAt
      null, // leftReason
      now, // lastSeenAt
      now, // createdAt
      now, // modifiedAt
      0, // unreadCount
      null, // lastReadAt
      null, // lastReadMessageId
      0, // messagesHandled
      null, // firstResponseAt
    );
  }

  static updateSocketId(
    participant: SessionParticipant,
    socketId: string,
  ): SessionParticipant {
    return new SessionParticipant(
      participant.id,
      participant.sessionId,
      participant.userId,
      participant.adminId,
      participant.publicUserIdentifier,
      participant.role,
      participant.status,
      socketId,
      participant.isCurrentlyAssigned,
      participant.joinedAt,
      participant.leftAt,
      participant.leftReason,
      participant.lastSeenAt,
      participant.createdAt,
      new Date(), // modifiedAt
      participant.unreadCount,
      participant.lastReadAt,
      participant.lastReadMessageId,
      participant.messagesHandled,
      participant.firstResponseAt,
    );
  }
}

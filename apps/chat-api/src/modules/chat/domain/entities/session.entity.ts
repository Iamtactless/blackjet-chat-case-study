import { UserType } from '@blackjet/auth';
import { MainSchema } from '@blackjet/database';
import { generateUUID } from '@blackjet/uuid';

import { SessionParticipant } from './session-participant.entity';

import {
  SESSION_STATUS,
  SESSION_TYPE,
  SessionStatus,
  SessionType,
} from '~/modules/chat/domain/constants/chat.constants';
import { generatePublicUserName } from '~/shared/utils/generate-public-user-name';

export interface SessionWithRelations extends MainSchema.Session {
  participants?: MainSchema.SessionParticipant[];
}

export class Session implements MainSchema.NewSession {
  private _participants: SessionParticipant[] = [];

  constructor(
    public readonly id: string,
    public readonly sessionType: SessionType,
    public readonly createdByUserId: string | null,
    public readonly createdByAdminId: string | null,
    public readonly status: SessionStatus,
    public readonly isPublicUser: boolean | null,
    public readonly publicUserName: string | null,
    public readonly publicUserIdentifier: string | null,
    public readonly lastActivityAt: Date,
    public readonly endChatPromptedAt: Date | null,
    public readonly endChatRespondedAt: Date | null,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public readonly metadata: any,
    public readonly createdAt: Date | null,
    public readonly modifiedAt: Date | null,
    public readonly deletedAt: Date | null,
    public readonly totalMessages: number,
    public readonly lastMessageId: string | null,
    public readonly lastMessageAt: Date | null,
    public readonly lastMessagePreview: string | null,
    public readonly lastMessageSenderType: string | null,
    public readonly lastMessageSenderName: string | null,
    public readonly countersVerifiedAt: Date | null,
    public readonly customerUnreadCount: number,
    public readonly primaryAdminId: string | null,
    public readonly primaryAdminAssignedAt: Date | null,
    public readonly firstAdminId: string | null,
    public readonly firstAdminAssignedAt: Date | null,
    public readonly assignedAdminCount: number,
    public readonly assignedAdminIds: string[],
  ) {}

  get participants(): SessionParticipant[] {
    return this._participants;
  }

  addParticipant(participant: SessionParticipant): void {
    this._participants.push(participant);
  }

  removeParticipant(participantId: string): void {
    this._participants = this._participants.filter(
      (participant) => participant.id !== participantId,
    );
  }

  clearParticipants(): void {
    this._participants = [];
  }

  static fromDb(data: SessionWithRelations): Session {
    const entity = new Session(
      data.id,
      data.sessionType,
      data.createdByUserId,
      data.createdByAdminId,
      data.status,
      data.isPublicUser,
      data.publicUserName,
      data.publicUserIdentifier,
      data.lastActivityAt,
      data.endChatPromptedAt,
      data.endChatRespondedAt,
      data.metadata,
      data.createdAt,
      data.modifiedAt,
      data.deletedAt,
      data.totalMessages,
      data.lastMessageId,
      data.lastMessageAt,
      data.lastMessagePreview,
      data.lastMessageSenderType,
      data.lastMessageSenderName,
      data.countersVerifiedAt,
      data.customerUnreadCount,
      data.primaryAdminId,
      data.primaryAdminAssignedAt,
      data.firstAdminId,
      data.firstAdminAssignedAt,
      data.assignedAdminCount,
      data.assignedAdminIds,
    );

    // Clear existing participants to ensure fresh data
    entity.clearParticipants();

    if (data.participants) {
      const participants = data.participants.map((participant) =>
        SessionParticipant.fromDb(participant),
      );
      participants.forEach((participant) => entity.addParticipant(participant));
    }

    return entity;
  }

  static create(params: {
    userId: string;
    userType: UserType;
    publicUserName?: string;
    metadata?: object;
  }): Session {
    const now = new Date();
    const id = generateUUID();

    return new Session(
      id,
      SESSION_TYPE.CUSTOMER,
      params.userType === 'user' ? params.userId : null,
      params.userType === 'admin' ? params.userId : null,
      SESSION_STATUS.ACTIVE,
      params.userType === 'public' ? true : false,
      params.userType === 'public'
        ? params.publicUserName ?? generatePublicUserName(id)
        : null,
      params.userType === 'public' ? params.userId : null,
      now,
      null,
      null,
      params.metadata ?? {},
      now,
      now,
      null,
      0, // totalMessages
      null, // lastMessageId
      null, // lastMessageAt
      null, // lastMessagePreview
      null, // lastMessageSenderType
      null, // lastMessageSenderName
      null, // countersVerifiedAt
      0, // customerUnreadCount
      null, // primaryAdminId
      null, // primaryAdminAssignedAt
      null, // firstAdminId
      null, // firstAdminAssignedAt
      0, // assignedAdminCount
      [], // assignedAdminIds
    );
  }

  static promptEndChat(session: Session): Session {
    return new Session(
      session.id,
      session.sessionType,
      session.createdByUserId,
      session.createdByAdminId,
      session.status,
      session.isPublicUser,
      session.publicUserName,
      session.publicUserIdentifier,
      session.lastActivityAt,
      new Date(),
      session.endChatRespondedAt,
      session.metadata,
      session.createdAt,
      new Date(),
      session.deletedAt,
      session.totalMessages,
      session.lastMessageId,
      session.lastMessageAt,
      session.lastMessagePreview,
      session.lastMessageSenderType,
      session.lastMessageSenderName,
      session.countersVerifiedAt,
      session.customerUnreadCount,
      session.primaryAdminId,
      session.primaryAdminAssignedAt,
      session.firstAdminId,
      session.firstAdminAssignedAt,
      session.assignedAdminCount,
      session.assignedAdminIds,
    );
  }

  static endChat(session: Session): Session {
    return new Session(
      session.id,
      session.sessionType,
      session.createdByUserId,
      session.createdByAdminId,
      SESSION_STATUS.RESOLVED,
      session.isPublicUser,
      session.publicUserName,
      session.publicUserIdentifier,
      session.lastActivityAt,
      session.endChatPromptedAt,
      new Date(),
      session.metadata,
      session.createdAt,
      new Date(),
      session.deletedAt,
      session.totalMessages,
      session.lastMessageId,
      session.lastMessageAt,
      session.lastMessagePreview,
      session.lastMessageSenderType,
      session.lastMessageSenderName,
      session.countersVerifiedAt,
      session.customerUnreadCount,
      session.primaryAdminId,
      session.primaryAdminAssignedAt,
      session.firstAdminId,
      session.firstAdminAssignedAt,
      session.assignedAdminCount,
      session.assignedAdminIds,
    );
  }

  static cancelEndChatPrompt(session: Session): Session {
    return new Session(
      session.id,
      session.sessionType,
      session.createdByUserId,
      session.createdByAdminId,
      session.status,
      session.isPublicUser,
      session.publicUserName,
      session.publicUserIdentifier,
      session.lastActivityAt,
      null,
      session.endChatRespondedAt,
      session.metadata,
      session.createdAt,
      new Date(),
      session.deletedAt,
      session.totalMessages,
      session.lastMessageId,
      session.lastMessageAt,
      session.lastMessagePreview,
      session.lastMessageSenderType,
      session.lastMessageSenderName,
      session.countersVerifiedAt,
      session.customerUnreadCount,
      session.primaryAdminId,
      session.primaryAdminAssignedAt,
      session.firstAdminId,
      session.firstAdminAssignedAt,
      session.assignedAdminCount,
      session.assignedAdminIds,
    );
  }

  static updatePublicUserName(session: Session, newName: string): Session {
    return new Session(
      session.id,
      session.sessionType,
      session.createdByUserId,
      session.createdByAdminId,
      session.status,
      session.isPublicUser,
      newName,
      session.publicUserIdentifier,
      new Date(),
      session.endChatPromptedAt,
      session.endChatRespondedAt,
      session.metadata,
      session.createdAt,
      new Date(),
      session.deletedAt,
      session.totalMessages,
      session.lastMessageId,
      session.lastMessageAt,
      session.lastMessagePreview,
      session.lastMessageSenderType,
      session.lastMessageSenderName,
      session.countersVerifiedAt,
      session.customerUnreadCount,
      session.primaryAdminId,
      session.primaryAdminAssignedAt,
      session.firstAdminId,
      session.firstAdminAssignedAt,
      session.assignedAdminCount,
      session.assignedAdminIds,
    );
  }

  getCustomerParticipant(): SessionParticipant | null {
    for (const participant of this._participants) {
      if (
        participant.userId !== null ||
        participant.publicUserIdentifier !== null
      ) {
        return participant;
      }
    }
    return null;
  }
}

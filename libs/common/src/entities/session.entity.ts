import { MainSchema } from '@blackjet/database';

import { SessionStatus, SessionType } from '../constants';

export class Session implements MainSchema.NewSession {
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
  ) {}

  static fromDb(data: MainSchema.Session): Session {
    return new Session(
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
    );
  }

  updateMetadata(session: Session, metadata: object): Session {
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
      session.endChatPromptedAt,
      session.endChatRespondedAt,
      metadata,
      session.createdAt,
      session.modifiedAt,
      session.deletedAt,
    );
  }
}

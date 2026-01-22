import { MainSchema } from '@blackjet/database';

import { AdminStatus } from '~/modules/chat/domain/constants/chat.constants';
import { generateUUID } from '~/shared/utils/generate-uuid';

export class AdminChatStatus implements MainSchema.NewAdminChatStatus {
  constructor(
    public readonly id: string,
    public readonly adminId: string,
    public readonly status: AdminStatus | undefined,
    public readonly socketId: string | null,
    public readonly lastActivityAt: Date | null,
    public readonly firebaseDeviceToken: string | null,
    public readonly createdAt: Date | null,
    public readonly modifiedAt: Date | null,
  ) {}

  static fromDb(data: MainSchema.AdminChatStatus): AdminChatStatus {
    return new AdminChatStatus(
      data.id,
      data.adminId,
      data.status as AdminStatus | undefined,
      data.socketId,
      data.lastActivityAt,
      data.firebaseDeviceToken,
      data.createdAt,
      data.modifiedAt,
    );
  }

  static create(params: {
    adminId: string;
    status: AdminStatus;
    socketId: string | null;
    firebaseDeviceToken?: string;
  }): AdminChatStatus {
    const now = new Date();
    return new AdminChatStatus(
      generateUUID(),
      params.adminId,
      params.status,
      params.socketId,
      now, // lastActivityAt
      params.firebaseDeviceToken || null,
      now, // createdAt
      now, // modifiedAt
    );
  }

  static setOnline(adminId: string, socketId: string): AdminChatStatus {
    const now = new Date();
    return new AdminChatStatus(
      generateUUID(),
      adminId,
      'ONLINE',
      socketId,
      now, // lastActivityAt
      null, // firebaseDeviceToken
      now, // createdAt
      now, // modifiedAt
    );
  }

  static setOffline(adminId: string): AdminChatStatus {
    const now = new Date();
    return new AdminChatStatus(
      generateUUID(),
      adminId,
      'OFFLINE',
      null,
      now, // lastActivityAt
      null, // firebaseDeviceToken
      now, // createdAt
      now, // modifiedAt
    );
  }
}

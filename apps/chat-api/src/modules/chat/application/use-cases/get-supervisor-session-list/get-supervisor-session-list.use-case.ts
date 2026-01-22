import { UserType } from '@blackjet/auth';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import {
  DEFAULT_PAGINATION,
  MEMBERSHIP_STATUS,
  SESSION_PARTICIPANT_STATUS,
  USER_TYPE,
} from '~/modules/chat/domain/constants/chat.constants';
import {
  AdminParticipantRow,
  SupervisorSessionListRow,
} from '~/modules/chat/domain/types/session-list.type';
import { AdminSessionManagementService } from '~/modules/chat/infrastructure/services/admin-session-management.service';
import {
  PresenceService,
  PresenceStatus,
} from '~/modules/chat/infrastructure/services/presence.service';
import {
  GetSupervisorSessionDto,
  GetSupervisorSessionListRequestDto,
  GetSupervisorSessionListResponseDto,
} from '~/modules/chat/presentation/dtos/get-supervisor-session-list.dto';

type UserObject = NonNullable<GetSupervisorSessionDto['user']>;

@Injectable()
export class GetSupervisorSessionListUseCase {
  private readonly logger = new Logger(GetSupervisorSessionListUseCase.name);

  constructor(
    private readonly presenceService: PresenceService,
    private readonly adminSessionManagementService: AdminSessionManagementService,
  ) {}

  /**
   * Get the list of sessions assigned to the admin
   */
  async execute(
    payload: GetSupervisorSessionListRequestDto,
    adminId: string,
  ): Promise<GetSupervisorSessionListResponseDto> {
    this.logger.info(`Getting supervisor session list for admin`, {
      adminId,
      payload,
    });

    const limit = payload.limit ?? DEFAULT_PAGINATION.LIMIT;
    const offset = payload?.offset ?? DEFAULT_PAGINATION.OFFSET;

    const {
      sessions: rows,
      total,
      adminParticipantsMap,
    } = await this.adminSessionManagementService.getSupervisorSessionList(
      adminId,
      payload,
    );

    if (rows.length === 0) {
      this.logger.info(`No sessions found for supervisor`, { adminId });
      return {
        success: true,
        sessions: [],
        pagination: {
          total: 0,
          limit,
          offset,
          hasMore: false,
        },
      };
    }

    // Get admin presence for all assigned admins (batch)
    const allAdminIds = this.collectAllAdminIds(adminParticipantsMap);
    const adminPresenceMap = await this.getAdminPresenceMap(allAdminIds);

    // Transform rows to DTOs
    const sessions = rows.map((row) =>
      this.transformRowToDto(row, adminParticipantsMap, adminPresenceMap),
    );

    return {
      success: true,
      sessions,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    };
  }

  private collectAllAdminIds(
    adminParticipantsMap: Map<string, AdminParticipantRow[]>,
  ): string[] {
    const adminIds = new Set<string>();
    adminParticipantsMap.forEach((participants) => {
      participants.forEach((p) => adminIds.add(p.adminId));
    });
    return Array.from(adminIds);
  }

  private async getAdminPresenceMap(
    adminIds: string[],
  ): Promise<Map<string, PresenceStatus>> {
    const presenceMap = new Map<string, PresenceStatus>();

    const presencePromises = adminIds.map(async (adminId) => {
      const presence = await this.presenceService.getUserPresence(
        adminId,
        USER_TYPE.ADMIN,
        false,
      );
      if (presence) {
        presenceMap.set(adminId, presence);
      }
    });

    await Promise.all(presencePromises);
    return presenceMap;
  }

  private transformRowToDto(
    row: SupervisorSessionListRow,
    adminParticipantsMap: Map<string, AdminParticipantRow[]>,
    adminPresenceMap: Map<string, PresenceStatus>,
  ): GetSupervisorSessionDto {
    return {
      sessionId: row.sessionId,
      status: row.sessionStatus,
      createdAt: row.sessionCreatedAt?.toISOString() ?? null,
      lastActivityAt: row.lastActivityAt.toISOString(),
      user: this.buildUserInfo(row),
      userPresence: this.buildUserPresence(row),
      assignedAdmins: this.buildAssignedAdmins(
        row.sessionId,
        adminParticipantsMap,
        adminPresenceMap,
      ),
      totalMessages: row.totalMessages,
      unreadCount: row.unreadCount,
      lastMessage: this.buildLastMessage(row),
    };
  }

  private buildUserInfo(
    row: SupervisorSessionListRow,
  ): GetSupervisorSessionDto['user'] {
    const membership = this.buildMembershipInfo(row);
    const device = {
      platform: row.devicePlatform,
      deviceId: row.deviceId,
      deviceName: row.deviceName,
    };

    // Public user
    if (row.isPublicUser) {
      return {
        id: row.publicUserIdentifier ?? '',
        name: row.publicUserName ?? 'Public User',
        type: USER_TYPE.PUBLIC,
        isPublicUser: true,
        membership,
        device,
      };
    }

    // Authenticated user
    if (row.userId) {
      const name = this.buildUserDisplayName(row);
      return {
        id: row.userId,
        name,
        type: USER_TYPE.USER,
        email: row.userEmail ?? undefined,
        firstName: row.userFirstName ?? undefined,
        middleName: row.userMiddleName ?? undefined,
        lastName: row.userLastName ?? undefined,
        preferredName: row.userPreferredName ?? undefined,
        isPublicUser: false,
        membership,
        device,
      };
    }

    // Fallback
    return {
      id: row.createdByUserId ?? 'unknown',
      name: 'Unknown User',
      type: USER_TYPE.USER,
      isPublicUser: false,
      membership,
      device,
    };
  }

  private buildUserDisplayName(row: SupervisorSessionListRow): string {
    if (row.userPreferredName?.trim()) {
      return row.userLastName
        ? `${row.userPreferredName} ${row.userLastName}`.trim()
        : row.userPreferredName.trim();
    }

    if (row.userFirstName?.trim()) {
      const parts = [row.userFirstName, row.userMiddleName, row.userLastName]
        .filter((p) => p?.trim())
        .join(' ');
      return parts || 'User';
    }

    return 'User';
  }

  private buildMembershipInfo(
    row: SupervisorSessionListRow,
  ): UserObject['membership'] {
    if (row.isPublicUser) {
      return {
        status: MEMBERSHIP_STATUS.PUBLIC_USER,
        name: null,
        activationDate: null,
      };
    }

    if (!row.membershipName || row.membershipEndedAt) {
      return {
        status: MEMBERSHIP_STATUS.FREE_MEMBER,
        name: 'Free Preview',
        activationDate: null,
      };
    }

    return {
      status: MEMBERSHIP_STATUS.ACTIVE,
      name: row.membershipName,
      activationDate: row.membershipActivationDate,
    };
  }

  private buildUserPresence(
    row: SupervisorSessionListRow,
  ): GetSupervisorSessionDto['userPresence'] {
    return {
      status: row.customerStatus ?? SESSION_PARTICIPANT_STATUS.OFFLINE,
      lastSeen: row.customerLastSeenAt?.toISOString() ?? null,
    };
  }

  private buildAssignedAdmins(
    sessionId: string,
    adminParticipantsMap: Map<string, AdminParticipantRow[]>,
    adminPresenceMap: Map<string, PresenceStatus>,
  ): GetSupervisorSessionDto['assignedAdmins'] {
    const participants = adminParticipantsMap.get(sessionId) ?? [];

    return participants.map((participant) => {
      const presence = adminPresenceMap.get(participant.adminId);
      const fullName = participant.lastName
        ? `${participant.firstName} ${participant.lastName}`.trim()
        : participant.firstName;

      return {
        id: participant.adminId,
        name: fullName,
        email: participant.email,
        status: presence?.status ?? SESSION_PARTICIPANT_STATUS.OFFLINE,
        joinedAt: participant.joinedAt.toISOString(),
      };
    });
  }

  private buildLastMessage(
    row: SupervisorSessionListRow,
  ): GetSupervisorSessionDto['lastMessage'] {
    if (!row.lastMessageId || !row.lastMessagePreview) {
      return null;
    }

    return {
      id: row.lastMessageId,
      content: row.lastMessagePreview,
      preview:
        row.lastMessagePreview.length > 100
          ? `${row.lastMessagePreview.substring(0, 97)}...`
          : row.lastMessagePreview,
      timestamp: row.lastMessageAt?.toISOString() ?? new Date().toISOString(),
      senderType: (row.lastMessageSenderType as UserType) ?? USER_TYPE.USER,
      senderName: row.lastMessageSenderName ?? 'Unknown',
    };
  }
}

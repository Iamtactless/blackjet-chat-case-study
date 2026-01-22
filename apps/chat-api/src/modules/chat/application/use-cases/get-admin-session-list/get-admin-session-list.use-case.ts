import { UserType } from '@blackjet/auth';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import {
  DEFAULT_PAGINATION,
  MEMBERSHIP_STATUS,
  SESSION_PARTICIPANT_STATUS,
  SORT_DIRECTION,
  USER_TYPE,
} from '~/modules/chat/domain/constants/chat.constants';
import { Admin } from '~/modules/chat/domain/entities/admin.entity';
import { SessionListRow } from '~/modules/chat/domain/types/session-list.type';
import { AdminSessionManagementService } from '~/modules/chat/infrastructure/services/admin-session-management.service';
import {
  PresenceService,
  PresenceStatus,
} from '~/modules/chat/infrastructure/services/presence.service';
import {
  GetAdminSessionDto,
  GetAdminSessionListRequestDto,
  GetAdminSessionListResponseDto,
} from '~/modules/chat/presentation/dtos/get-admin-session-list.dto';

type UserObject = NonNullable<GetAdminSessionDto['user']>;

@Injectable()
export class GetAdminSessionListUseCase {
  private readonly logger = new Logger(GetAdminSessionListUseCase.name);

  constructor(
    private readonly presenceService: PresenceService,
    private readonly adminSessionManagementService: AdminSessionManagementService,
  ) {}

  /**
   * Get the list of sessions assigned to the admin
   */
  async execute(
    payload: GetAdminSessionListRequestDto,
    adminId: string,
  ): Promise<GetAdminSessionListResponseDto> {
    this.logger.info(`Getting admin session list`, { payload, adminId });

    const limit = payload.limit ?? DEFAULT_PAGINATION.LIMIT;
    const offset = payload?.offset ?? DEFAULT_PAGINATION.OFFSET;
    const sortDirection = payload.sortDirection ?? SORT_DIRECTION.DESC;

    const {
      sessions: rows,
      total,
      adminInfoMap,
    } = await this.adminSessionManagementService.getAdminSessionList(adminId, {
      ...payload,
      limit,
      offset,
      sortDirection,
    });

    if (rows.length === 0) {
      this.logger.info(`No sessions found for admin`, { adminId });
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

    const adminPresenceMap = await this.getAdminPresenceMap(adminInfoMap);

    const sessions = rows.map((row) =>
      this.transformRowToDto(row, adminInfoMap, adminPresenceMap),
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

  private async getAdminPresenceMap(
    adminInfoMap: Map<string, Admin>,
  ): Promise<Map<string, PresenceStatus>> {
    const presenceMap = new Map<string, PresenceStatus>();

    const presencePromises = Array.from(adminInfoMap.keys()).map(
      async (adminId) => {
        const presence = await this.presenceService.getUserPresence(
          adminId,
          USER_TYPE.ADMIN,
        );
        if (presence) {
          presenceMap.set(adminId, presence);
        }
      },
    );

    await Promise.all(presencePromises);
    return presenceMap;
  }

  private transformRowToDto(
    row: SessionListRow,
    adminInfoMap: Map<string, Admin>,
    adminPresenceMap: Map<string, PresenceStatus>,
  ): GetAdminSessionDto {
    return {
      sessionId: row.sessionId,
      status: row.sessionStatus,
      createdAt: row.sessionCreatedAt
        ? new Date(row.sessionCreatedAt).toISOString()
        : null,
      lastActivityAt: row.lastActivityAt.toISOString(),
      user: this.buildUserInfo(row),
      userPresence: this.buildUserPresence(row),
      assignment: this.buildAssignmentInfo(row),
      assignedAdmins: this.buildAssignedAdmins(
        row.assignedAdminIds,
        adminInfoMap,
        adminPresenceMap,
      ),
      unreadCount: row.unreadCount,
      totalMessages: row.totalMessages,
      lastMessage: this.buildLastMessage(row),
    };
  }

  private buildUserInfo(row: SessionListRow): GetAdminSessionDto['user'] {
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

  private buildUserDisplayName(row: SessionListRow): string {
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

  private buildMembershipInfo(row: SessionListRow): UserObject['membership'] {
    // Public user - no membership
    if (row.isPublicUser) {
      return {
        status: MEMBERSHIP_STATUS.PUBLIC_USER,
        name: null,
        activationDate: null,
      };
    }

    // No active membership
    if (!row.membershipName || row.membershipEndedAt) {
      return {
        status: MEMBERSHIP_STATUS.FREE_MEMBER,
        name: 'Free Member',
        activationDate: null,
      };
    }

    // Active membership
    return {
      status: MEMBERSHIP_STATUS.ACTIVE,
      name: row.membershipName,
      activationDate: row.membershipActivationDate,
    };
  }

  private buildUserPresence(
    row: SessionListRow,
  ): GetAdminSessionDto['userPresence'] {
    return {
      status: row.customerStatus ?? SESSION_PARTICIPANT_STATUS.OFFLINE,
      lastSeen: row.customerLastSeenAt
        ? new Date(row.customerLastSeenAt).toISOString()
        : null,
    };
  }

  private buildAssignmentInfo(
    row: SessionListRow,
  ): GetAdminSessionDto['assignment'] {
    return {
      isCurrentlyAssigned: row.isCurrentlyAssigned,
      joinedAt: row.joinedAt.toISOString(),
      leftAt: row.leftAt ? new Date(row.leftAt).toISOString() : null,
      leftReason: row.leftReason,
    };
  }

  private buildAssignedAdmins(
    assignedAdminIds: string[] | null,
    adminInfoMap: Map<string, Admin>,
    adminPresenceMap: Map<string, PresenceStatus>,
  ): GetAdminSessionDto['assignedAdmins'] {
    if (!assignedAdminIds || assignedAdminIds.length === 0) {
      return [];
    }

    return assignedAdminIds
      .map((adminId) => {
        const adminInfo = adminInfoMap.get(adminId);
        if (!adminInfo) return null;

        const presence = adminPresenceMap.get(adminId);
        const fullName = adminInfo.lastName
          ? `${adminInfo.firstName} ${adminInfo.lastName}`.trim()
          : adminInfo.firstName;

        return {
          id: adminInfo.id,
          name: fullName,
          email: adminInfo.email,
          status: presence?.status ?? SESSION_PARTICIPANT_STATUS.OFFLINE,
        };
      })
      .filter((admin): admin is NonNullable<typeof admin> => admin !== null);
  }

  private buildLastMessage(
    row: SessionListRow,
  ): GetAdminSessionDto['lastMessage'] {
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
      timestamp: row.lastMessageAt
        ? new Date(row.lastMessageAt).toISOString()
        : new Date().toISOString(),
      senderType: (row.lastMessageSenderType as UserType) ?? USER_TYPE.USER,
      senderName: row.lastMessageSenderName ?? 'Unknown',
    };
  }
}

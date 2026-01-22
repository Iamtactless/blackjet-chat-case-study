import { UserType } from '@blackjet/auth';
import { MainDrizzleTransactionScope } from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import {
  CACHE_KEY,
  SESSION_PARTICIPANT_LEFT_REASONS,
  SESSION_PARTICIPANT_ROLES,
  SESSION_PARTICIPANT_STATUS,
  SessionParticipantLeftReason,
  SessionParticipantStatus,
  USER_TYPE,
} from '~/modules/chat/domain/constants/chat.constants';
import { AdminChatStatus } from '~/modules/chat/domain/entities/admin-chat-status.entity';
import { AdminChatStatusRepository } from '~/modules/chat/infrastructure/repositories/admin-chat-status.repository';
import { AdminRepository } from '~/modules/chat/infrastructure/repositories/admin.repository';
import { SessionParticipantRepository } from '~/modules/chat/infrastructure/repositories/session-participant.repository';
import { SessionRepository } from '~/modules/chat/infrastructure/repositories/session.repository';
import { UserRepository } from '~/modules/chat/infrastructure/repositories/user.repository';
import {
  AdminPermission,
  AdminPermissionService,
} from '~/modules/chat/infrastructure/services/admin-permission.service';
import { CacheService } from '~/shared/infrastructure/cache/cache.service';
import { generatePublicUserName } from '~/shared/utils/generate-public-user-name';

export interface PresenceStatus {
  userId: string;
  name: string;
  userType: UserType;
  status: SessionParticipantStatus;
  lastSeen: Date;
  isTyping: boolean;
  sessionId?: string;
  activeSessionCount?: number;
  assignedSessionIds?: string[];
  socketId?: string;
  metadata?: Record<string, unknown>;
  permissions?: AdminPermission[];
}

@Injectable()
export class PresenceService {
  private readonly logger = new Logger(PresenceService.name);
  private readonly PRESENCE_KEY = CACHE_KEY.PRESENCE;
  private readonly OFFLINE_PRESENCE_TTL = 1800; // 30 minutes in seconds

  constructor(
    private readonly cacheService: CacheService,
    private readonly sessionParticipantRepository: SessionParticipantRepository,
    private readonly adminChatStatusRepository: AdminChatStatusRepository,
    private readonly adminPermissionService: AdminPermissionService,
    private readonly adminRepository: AdminRepository,
    private readonly userRepository: UserRepository,
    private readonly sessionRepository: SessionRepository,
  ) {}

  async setUserOnline(
    params: {
      userId: string;
      socketId: string;
      userType: UserType;
      sessionId?: string;
      metadata?: Record<string, unknown>;
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<PresenceStatus> {
    const { userId, socketId, userType, sessionId, metadata } = params;
    const key = `${this.PRESENCE_KEY}:${userType}:${userId}`;

    const [permissions, name] = await Promise.all([
      this.getPermissionsForUser(userId, userType, tx),
      this.resolveUserName(userId, userType, tx),
    ]);

    const presence: PresenceStatus = {
      userId,
      name,
      userType,
      status: SESSION_PARTICIPANT_STATUS.ONLINE,
      lastSeen: new Date(),
      sessionId,
      socketId,
      isTyping: false,
      activeSessionCount: 0,
      assignedSessionIds: [],
      metadata,
      permissions,
    };

    // For now, no TTL is set to allow long-lived presence until they go offline
    await this.cacheService.set(key, JSON.stringify(presence));

    await this.updatePresenceDatabase(presence as Required<PresenceStatus>, tx);

    return presence;
  }

  async setUserOffline(
    userId: string,
    userType: UserType,
    tx?: MainDrizzleTransactionScope,
  ): Promise<PresenceStatus | null> {
    const key = `${this.PRESENCE_KEY}:${userType}:${userId}`;

    // Get current presence
    const presence = await this.getUserPresence(userId, userType);
    if (!presence) {
      this.logger.warn('No presence found to set offline', {
        userId,
        userType,
      });
      return null;
    }

    // Update cache to offline status with shorter TTL
    const offlinePresence: PresenceStatus = {
      ...presence,
      status: 'OFFLINE',
      socketId: undefined,
      lastSeen: new Date(),
    };

    // Set with shorter TTL for offline users (e.g., 5 minutes instead of 1 hour)
    // This keeps recent activity visible but cleans up old offline users
    await this.cacheService.set(
      key,
      JSON.stringify(offlinePresence),
      this.OFFLINE_PRESENCE_TTL,
    );

    this.logger.info(
      'Set user offline in cache (automatically removed after 5 minutes)',
      {
        userId,
        userType,
        ttl: this.OFFLINE_PRESENCE_TTL,
      },
    );

    await this.updatePresenceDatabase(
      {
        userId,
        userType,
        status: SESSION_PARTICIPANT_STATUS.OFFLINE,
        socketId: '',
      },
      tx,
    );

    return offlinePresence;
  }

  async getUserPresence(
    userId: string,
    userType: UserType,
    onlineOnly: boolean = true,
  ): Promise<PresenceStatus | null> {
    const cached = await this.cacheService.get(
      `${this.PRESENCE_KEY}:${userType}:${userId}`,
    );
    if (!cached) {
      return null;
    }

    const presence = JSON.parse(cached) as PresenceStatus;

    // If onlineOnly is true, return null for offline users (current behavior)
    // If false, return the presence even if offline (useful for getting admin info)
    if (onlineOnly && !presence.socketId) {
      return null;
    }

    return presence;
  }

  async getUsersPresence(
    users: { userId: string; userType: UserType }[],
  ): Promise<PresenceStatus[]> {
    const presenceList: PresenceStatus[] = [];
    for (const { userId, userType } of users) {
      const presence = await this.getUserPresence(userId, userType);
      if (presence) {
        presenceList.push(presence);
      }
    }
    return presenceList;
  }

  async getOnlineUsers(userType: UserType): Promise<string[]> {
    const keys = await this.cacheService.keys(
      `${this.PRESENCE_KEY}:${userType}:*`,
    );
    return keys.map((key) => key.split(':').pop() as string);
  }

  async getOnlineAdmins(excludeAdminIds?: string[]): Promise<PresenceStatus[]> {
    const pattern = `${this.PRESENCE_KEY}:admin:*`;
    const keys = await this.cacheService.keys(pattern);

    const admins: PresenceStatus[] = [];
    for (const key of keys) {
      const data = await this.cacheService.get(key);
      if (data) {
        const presence: PresenceStatus = JSON.parse(data);
        if (presence.status === SESSION_PARTICIPANT_STATUS.ONLINE) {
          admins.push(presence);
        }
      }
    }

    // Filter out excluded admins
    const filteredAdmins =
      excludeAdminIds && excludeAdminIds.length > 0
        ? admins.filter((admin) => !excludeAdminIds.includes(admin.userId))
        : admins;

    this.logger.debug('Retrieved online admins from cache', {
      totalAdmins: filteredAdmins.length,
      totalBeforeFilter: admins.length,
      adminIds: filteredAdmins.map((a) => a.userId),
      excludedCount: admins.length - filteredAdmins.length,
    });

    return filteredAdmins;
  }

  async getAllActivePresences(): Promise<PresenceStatus[]> {
    const pattern = `${this.PRESENCE_KEY}:*: *`;
    const keys = await this.cacheService.keys(pattern);

    const presences: PresenceStatus[] = [];
    for (const key of keys) {
      const data = await this.cacheService.get(key);
      if (data) {
        const presence: PresenceStatus = JSON.parse(data);
        if (presence.status === SESSION_PARTICIPANT_STATUS.ONLINE) {
          presences.push(presence);
        }
      }
    }

    this.logger.debug('Retrieved all active presences from cache', {
      totalPresences: presences.length,
    });

    return presences;
  }

  async refreshAdminPermissions(
    adminId: string,
  ): Promise<AdminPermission[] | undefined> {
    const presence = await this.getUserPresence(adminId, 'admin');
    if (!presence) {
      return;
    }

    const permissions = await this.adminPermissionService.getAdminPermissions(
      adminId,
    );
    presence.permissions = permissions;

    await this.cacheService.set(
      `${this.PRESENCE_KEY}:admin:${adminId}`,
      JSON.stringify(presence),
    );

    return permissions;
  }

  async updateLastSeen(
    userId: string,
    userType: UserType,
    sessionId?: string,
  ): Promise<void> {
    const key = `${this.PRESENCE_KEY}:${userType}:${userId}`;

    // Get current presence from cache
    const presence = await this.getUserPresence(userId, userType);
    if (!presence) {
      this.logger.warn('No presence found to update lastSeen', {
        userId,
        userType,
      });
      return;
    }

    // Update only the lastSeen in cache
    const updatedPresence: PresenceStatus = {
      ...presence,
      lastSeen: new Date(),
    };

    await this.cacheService.set(key, JSON.stringify(updatedPresence));

    this.logger.debug('Updated last seen for user', { userId, userType });

    // Update database as well
    await this.updateLastSeenDatabase(
      userId,
      userType,
      presence.socketId!,
      sessionId,
    );
  }

  async setUserTyping(
    userId: string,
    userType: UserType,
    isTyping: boolean,
    sessionId?: string,
  ): Promise<void> {
    const key = `${this.PRESENCE_KEY}:${userType}:${userId}`;
    const presence = await this.getUserPresence(userId, userType);
    if (!presence) {
      this.logger.warn('No presence found to update typing status', {
        userId,
        userType,
        isTyping,
      });
      return;
    }

    // Update typing status and lastSeen
    const updatedPresence: PresenceStatus = {
      ...presence,
      isTyping,
      lastSeen: new Date(), // Also update lastSeen when typing
    };

    await this.cacheService.set(key, JSON.stringify(updatedPresence));

    this.logger.debug('Updated typing status for user', {
      userId,
      userType,
      isTyping,
      sessionId,
    });
  }

  async isUserTyping(userId: string, userType: UserType): Promise<boolean> {
    const presence = await this.getUserPresence(userId, userType);
    return presence?.isTyping ?? false;
  }

  async getTypingUsersInSession(sessionId: string): Promise<PresenceStatus[]> {
    const typingUsers: PresenceStatus[] = [];
    const userTypes: UserType[] = ['user', 'admin', 'public'];

    for (const userType of userTypes) {
      const pattern = `${this.PRESENCE_KEY}:${userType}:*`;
      const keys = await this.cacheService.keys(pattern);

      for (const key of keys) {
        const data = await this.cacheService.get(key);
        if (data) {
          const presence: PresenceStatus = JSON.parse(data);

          // Check if user is in the session and typing
          if (
            presence.sessionId === sessionId &&
            presence.isTyping &&
            presence.status === SESSION_PARTICIPANT_STATUS.ONLINE
          ) {
            typingUsers.push(presence);
          }
        }
      }
    }

    this.logger.debug('Retrieved typing users for session', {
      sessionId,
      count: typingUsers.length,
      users: typingUsers.map((u) => ({
        userId: u.userId,
        userType: u.userType,
      })),
    });

    return typingUsers;
  }

  async updatePresenceName(
    userId: string,
    userType: UserType,
    newName: string,
  ): Promise<{ presence: PresenceStatus | null; previousName: string | null }> {
    const key = `${this.PRESENCE_KEY}:${userType}:${userId}`;

    // Get current presence
    const presence = await this.getUserPresence(userId, userType, false);
    if (!presence) {
      this.logger.warn('No presence found to update name', {
        userId,
        userType,
      });
      return { presence: null, previousName: null };
    }

    // Update name in cache
    const updatedPresence: PresenceStatus = {
      ...presence,
      name: newName,
    };

    await this.cacheService.set(key, JSON.stringify(updatedPresence));

    this.logger.info('Updated user name in presence cache', {
      userId,
      userType,
      newName,
    });

    return { presence: updatedPresence, previousName: presence.name };
  }

  async setUserIdle(
    userId: string,
    userType: UserType,
    tx?: MainDrizzleTransactionScope,
  ): Promise<PresenceStatus | null> {
    const key = `${this.PRESENCE_KEY}:${userType}:${userId}`;

    // Get current presence
    const presence = await this.getUserPresence(userId, userType);
    if (!presence) {
      this.logger.warn('No presence found to set idle', {
        userId,
        userType,
      });
      return null;
    }

    // Update cache to idle status
    const idlePresence: PresenceStatus = {
      ...presence,
      status: SESSION_PARTICIPANT_STATUS.IDLE,
      lastSeen: new Date(),
    };

    await this.cacheService.set(key, JSON.stringify(idlePresence));

    this.logger.info('Set user idle in cache', {
      userId,
      userType,
    });

    await this.updatePresenceDatabase(
      {
        userId,
        userType,
        status: SESSION_PARTICIPANT_STATUS.IDLE,
        socketId: presence.socketId!,
        sessionId: presence.sessionId,
      },
      tx,
    );

    return idlePresence;
  }

  private async updatePresenceDatabase(
    params: {
      userId: string;
      userType: UserType;
      socketId: string;
      status: SessionParticipantStatus;
      sessionId?: string;
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<void> {
    // Admin user
    if (params.userType === USER_TYPE.ADMIN) {
      const payload =
        params.status === SESSION_PARTICIPANT_STATUS.OFFLINE
          ? AdminChatStatus.setOffline(params.userId)
          : AdminChatStatus.setOnline(params.userId, params.socketId);

      await this.adminChatStatusRepository.upsert(payload, tx);
      await this.updatePresenceSessionParticipant({ ...params }, tx);
    } else {
      // Authenticated user or public user
      const hasJoinedSession =
        await this.sessionParticipantRepository.findByUserId(
          params.userId,
          params.userType,
        );
      if (hasJoinedSession) {
        await this.updatePresenceSessionParticipant(
          {
            ...params,
            sessionId: hasJoinedSession.sessionId,
          },
          tx,
        );
      }
    }
  }

  private async updatePresenceSessionParticipant(
    params: {
      userId: string;
      userType: UserType;
      socketId: string;
      status: SessionParticipantStatus;
      sessionId?: string;
      leftReason?: SessionParticipantLeftReason;
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<void> {
    const isGoingOffline = params.status === SESSION_PARTICIPANT_STATUS.OFFLINE;
    const hasSessionId =
      params?.sessionId !== undefined && params?.sessionId !== null;
    const isAdmin = params.userType === USER_TYPE.ADMIN;

    this.logger.debug('Updating session participant presence in database', {
      params,
    });

    await this.sessionParticipantRepository.updateUserPresence(
      {
        userId: params.userId,
        socketId: isGoingOffline ? null : params.socketId,
        sessionId: params.sessionId,
        userType: params.userType,
        status: params.status,
        role: isAdmin
          ? SESSION_PARTICIPANT_ROLES.ADMIN
          : SESSION_PARTICIPANT_ROLES.CUSTOMER,
        isCurrentlyAssigned:
          isAdmin && hasSessionId && !isGoingOffline ? true : undefined,
      },
      tx,
    );

    if (params.sessionId) {
      await this.sessionRepository.updateLastActivity([params.sessionId], tx);
    }
  }

  // eslint-disable-next-line max-params-no-constructor/max-params-no-constructor
  private async updateLastSeenDatabase(
    userId: string,
    userType: UserType,
    socketId: string,
    sessionId?: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<void> {
    // For admin users, update admin_chat_status
    if (userType === USER_TYPE.ADMIN) {
      await this.adminChatStatusRepository.updateLastActivity(userId, tx);

      // Also update session participants if sessionId provided
      if (sessionId) {
        await this.sessionParticipantRepository.updateUserPresence(
          {
            userId,
            userType,
            socketId,
            status: SESSION_PARTICIPANT_STATUS.ONLINE,
            role: SESSION_PARTICIPANT_ROLES.ADMIN,
          },
          tx,
        );
      }
    }
    // For authenticated or public users
    else {
      // Find their active session
      const participant = await this.sessionParticipantRepository.findByUserId(
        userId,
        userType,
      );
      if (participant) {
        await this.sessionParticipantRepository.updateUserPresence(
          {
            userId,
            sessionId: participant.sessionId,
            userType,
            socketId,
            status: SESSION_PARTICIPANT_STATUS.ONLINE,
            role: SESSION_PARTICIPANT_ROLES.ADMIN,
          },
          tx,
        );
      }
    }
  }

  private async getPermissionsForUser(
    userId: string,
    userType: UserType,
    tx?: MainDrizzleTransactionScope,
  ): Promise<AdminPermission[] | undefined> {
    if (userType === USER_TYPE.ADMIN) {
      return this.adminPermissionService.getAdminPermissions(userId, tx);
    }
    return undefined;
  }

  private async resolveUserName(
    userId: string,
    userType: UserType,
    tx?: MainDrizzleTransactionScope,
  ): Promise<string> {
    switch (userType) {
      case USER_TYPE.ADMIN: {
        const admin = await this.adminRepository.findById(userId, tx);
        return admin?.getFullName() ?? 'Admin';
      }
      case USER_TYPE.USER: {
        const user = await this.userRepository.findById(userId, tx);
        return user?.displayName() ?? 'User';
      }
      case USER_TYPE.PUBLIC: {
        const session = await this.sessionRepository.findByPubicUserIdentifier(
          userId,
          tx,
        );
        if (!session) {
          return 'Public User';
        }
        return session?.publicUserName ?? generatePublicUserName(session.id);
      }
      default:
        return 'Unknown User';
    }
  }
}

import { Logger } from '@blackjet/logger';
import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { MainDrizzleTransactionScope } from '@blackjet/database';

import {
  ADMIN_PERMISSION,
  GATEWAY_NAMESPACE,
  USER_TYPE,
} from '../../domain/constants/chat.constants';
import {
  ADMIN_LISTENER_EVENTS,
  SESSION_LIST_UPDATE_TYPE,
  SessionListUpdateType,
} from '../../domain/constants/event.constants';
import { AdminNotFoundException } from '../../domain/exceptions/admin.exception';
import { GetAdminChatHistoryResponseDto } from '../../presentation/dtos/get-admin-chat-history.dto';
import { SessionListUpdateChanges } from '../../presentation/dtos/session-list-update.dto';

import { AdminPermission } from './admin-permission.service';
import { BroadcastSessionListService } from './broadcast-session-list.service';
import { PresenceService, PresenceStatus } from './presence.service';
import { SessionManagementService } from './session-management.service';
import { SupervisorService } from './supervisor.service';

import { CrossNamespaceService } from '~/shared/infrastructure/cross-namespace/cross-namespace.service';
import { getFirstName } from '~/shared/utils/display-name';

@Injectable()
export class AdminEmitEventService {
  private readonly logger = new Logger(AdminEmitEventService.name);

  constructor(
    private readonly crossNamespaceService: CrossNamespaceService,
    private readonly presenceService: PresenceService,
    private readonly sessionManagementService: SessionManagementService,
    @Inject(forwardRef(() => BroadcastSessionListService))
    private readonly broadcastSessionListService: BroadcastSessionListService,
    private readonly supervisorService: SupervisorService,
  ) {}

  async connectionSessionBroadcast(
    sessionId: string,
    adminId: string,
    type: 'join' | 'leave',
  ): Promise<void> {
    const admin = await this.getAdminInfo(adminId);

    this.logger.debug('Broadcasting admin connection session event', {
      sessionId,
      admin,
    });

    await this.crossNamespaceService.emitToSession({
      event:
        type === 'join'
          ? ADMIN_LISTENER_EVENTS.ADMIN_JOINED
          : ADMIN_LISTENER_EVENTS.ADMIN_LEFT,
      sessionId,
      namespace: GATEWAY_NAMESPACE.USER,
      data: {
        sessionId,
        adminId,
        adminName: getFirstName(admin.name),
        message: this.connectionMessage(admin.name, type),
        joinedAt: type === 'join' ? new Date().toISOString() : undefined,
        leftAt: type === 'leave' ? new Date().toISOString() : undefined,
      },
    });
  }

  async sessionUnassigned(
    sessionIds: string[],
    adminId: string,
  ): Promise<void> {
    const admin = await this.getAdminInfo(adminId);
    for (const sessionId of sessionIds) {
      await this.crossNamespaceService.emitToAdmins({
        event: ADMIN_LISTENER_EVENTS.SESSION_UNASSIGNED,
        data: {
          sessionId,
          adminId: admin.userId,
          adminName: getFirstName(admin.name),
        },
      });
    }
  }

  async newSessionAssigned(
    sessionId: string,
    adminId: string,
    assignedAdmins?: PresenceStatus[],
    tx?: MainDrizzleTransactionScope,
  ): Promise<void> {
    const hasAssignedAdmins = assignedAdmins && assignedAdmins.length > 0;
    const newAssignedAdmins = hasAssignedAdmins
      ? assignedAdmins
      : await this.getAssignedAdmins(sessionId, tx);

    const session = await this.sessionManagementService.getSessionById(
      sessionId,
      tx,
    );
    if (!session) {
      this.logger.warn(`Session not found for new session assigned event`, {
        sessionId,
      });
      return;
    }

    this.logger.debug('Fetched session for new session assigned event', {
      sessionId,
      session,
    });

    const isPublicUser = session.isPublicUser;
    const userId = isPublicUser
      ? session.publicUserIdentifier
      : session.createdByUserId;
    if (!userId) {
      this.logger.warn(`User ID not found for new session assigned event`, {
        sessionId,
        isPublicUser,
      });
      return;
    }

    const user = await this.presenceService.getUserPresence(
      userId,
      isPublicUser ? USER_TYPE.PUBLIC : USER_TYPE.USER,
      false,
    );
    if (!user) {
      this.logger.warn(
        `User presence not found for new session assigned event`,
        {
          userId,
          isPublicUser,
        },
      );
      return;
    }

    const admin = await this.presenceService.getUserPresence(
      adminId,
      USER_TYPE.ADMIN,
    );
    if (!admin) {
      this.logger.warn(`Admin not found for new session assigned event`, {
        adminId,
      });
      return;
    }

    this.logger.debug('Emitting new session assigned event to admin socket', {
      session,
      admin,
      assignedAdminIds: newAssignedAdmins.map((a) => a.userId),
    });

    // Emit event to the specific admin who got assigned the session
    await this.crossNamespaceService.emitToSocket({
      socketId: admin.socketId!,
      event: ADMIN_LISTENER_EVENTS.NEW_SESSION_ASSIGNED,
      namespace: GATEWAY_NAMESPACE.ADMIN,
      data: {
        sessionId,
        userId,
        userName: user.name,
        userType: isPublicUser ? 'public' : 'user',
        assignedAt: session.lastActivityAt,
        assignedAdmins: newAssignedAdmins.map((admin) => ({
          ...admin,
          assignedSessionIds: undefined,
          permissions: undefined,
        })),
      },
    });
    await this.broadcastSessionListUpdate(
      sessionId,
      SESSION_LIST_UPDATE_TYPE.SESSION_ADDED,
      {
        adminId,
        userId,
        sessionId,
        assignedAt: session.lastActivityAt.toISOString(),
      },
      tx,
    );
  }

  async availabilityUpdate(admins?: PresenceStatus[]): Promise<void> {
    const availableAdmins =
      admins && admins.length > 0
        ? admins
        : await this.presenceService.getOnlineAdmins();

    const formattedAdmins = availableAdmins.map((admin) => ({
      ...admin,
      isSupervisor: this.isSupervisor(admin.permissions),
      // Remove these fields to reduce payload size
      assignedSessionIds: undefined,
      sessionId: undefined,
      metadata: undefined,
      permissions: undefined,
    }));

    await this.crossNamespaceService.emitToAdmins({
      event: ADMIN_LISTENER_EVENTS.ADMIN_AVAILABILITY_UPDATED,
      data: { availableAdmins: formattedAdmins },
    });
  }

  async adminChatHistory(
    socketId: string,
    data: GetAdminChatHistoryResponseDto,
  ): Promise<void> {
    await this.crossNamespaceService.emitToSocket({
      socketId,
      event: ADMIN_LISTENER_EVENTS.ADMIN_CHAT_HISTORY,
      namespace: GATEWAY_NAMESPACE.ADMIN,
      data,
    });
  }

  async broadcastSessionListUpdate<T extends SessionListUpdateType>(
    sessionId: string,
    updateType: T,
    changes?: SessionListUpdateChanges<T>,
    tx?: MainDrizzleTransactionScope,
  ): Promise<void> {
    await this.broadcastSessionListService.broadcast(
      sessionId,
      updateType,
      changes,
      tx,
    );
  }

  // eslint-disable-next-line max-params-no-constructor/max-params-no-constructor
  async broadcastSessionListUpdateToAdmins<T extends SessionListUpdateType>(
    sessionId: string,
    updateType: T,
    adminIds: string[],
    changes?: SessionListUpdateChanges<T>,
    tx?: MainDrizzleTransactionScope,
  ): Promise<void> {
    await this.broadcastSessionListService.broadcast(
      sessionId,
      updateType,
      changes,
      tx,
      {
        selectedAdminIds: adminIds,
      },
    );
  }

  async sendToSupervisors(event: string, data: unknown): Promise<void> {
    const supervisors = await this.supervisorService.getOnlineSupervisors();

    const broadcastPromises = supervisors.map(async (supervisor) => {
      if (!supervisor.socketId) {
        this.logger.warn(`Supervisor has no socketId for broadcasting event`, {
          supervisorId: supervisor.userId,
          event,
        });
        return;
      }

      try {
        await this.crossNamespaceService.emitToSocket({
          socketId: supervisor.socketId,
          event,
          namespace: GATEWAY_NAMESPACE.ADMIN,
          data,
        });
        this.logger.info('Broadcasted event to supervisor', {
          supervisorId: supervisor.userId,
          event,
        });
      } catch (err) {
        this.logger.error('Failed to broadcast event to supervisor', {
          supervisorId: supervisor.userId,
          event,
          error: err instanceof Error ? err.message : err,
          stack: err instanceof Error ? err.stack : undefined,
        });
      }
    });

    await Promise.all(broadcastPromises);
  }

  private async getAssignedAdmins(
    sessionId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<PresenceStatus[]> {
    return await this.sessionManagementService.getAssignedAdminsForSession(
      sessionId,
      tx,
    );
  }

  private async getAdminInfo(adminId: string): Promise<PresenceStatus> {
    const admin = await this.presenceService.getUserPresence(
      adminId,
      'admin',
      false,
    ); // get offline admins as well
    if (!admin) {
      this.logger.warn(`Admin presence not found`, { adminId });
      throw new AdminNotFoundException();
    }
    return admin;
  }

  private connectionMessage(name: string, type: 'join' | 'leave'): string {
    switch (type) {
      case 'join':
        return `${getFirstName(name)} has joined the chat`;
      case 'leave':
        return `${getFirstName(name)} has left the chat`;
    }
  }

  private isSupervisor(permissions?: AdminPermission[]): boolean {
    return (
      permissions?.some((p) =>
        p.featureId.includes(ADMIN_PERMISSION.SUPERVISOR),
      ) ?? false
    );
  }
}

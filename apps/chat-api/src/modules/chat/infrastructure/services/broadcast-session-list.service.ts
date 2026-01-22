import { Logger } from '@blackjet/logger';
import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { MainDrizzleTransactionScope } from '@blackjet/database';

import {
  ADMIN_LISTENER_EVENTS,
  SessionListUpdateType,
} from '../../domain/constants/event.constants';
import { SessionListUpdateChanges } from '../../presentation/dtos/session-list-update.dto';
import { GetAdminSessionDto } from '../../presentation/dtos/get-admin-session-list.dto';
import { SessionRepository } from '../repositories/session.repository';
import { SessionParticipantRepository } from '../repositories/session-participant.repository';
import {
  GATEWAY_NAMESPACE,
  SESSION_PARTICIPANT_ROLES,
  USER_TYPE,
} from '../../domain/constants/chat.constants';
import {
  ParticipantQueryResult,
  SessionQueryResult,
} from '../../domain/types/broadcast-session.type';

import { SessionManagementService } from './session-management.service';
import { PresenceService, PresenceStatus } from './presence.service';
import { AdminEmitEventService } from './admin-emit-event.service';

import { buildUserObject } from '~/shared/utils/build-user-object';
import { CrossNamespaceService } from '~/shared/infrastructure/cross-namespace/cross-namespace.service';

@Injectable()
export class BroadcastSessionListService {
  private readonly logger = new Logger(BroadcastSessionListService.name);

  constructor(
    private readonly crossNamespaceService: CrossNamespaceService,
    private readonly presenceService: PresenceService,
    private readonly sessionManagementService: SessionManagementService,
    private readonly sessionRepository: SessionRepository,
    private readonly sessionParticipantRepository: SessionParticipantRepository,
    @Inject(forwardRef(() => AdminEmitEventService))
    private readonly adminEmitEventService: AdminEmitEventService,
  ) {}

  // eslint-disable-next-line max-params-no-constructor/max-params-no-constructor
  async broadcast<T extends SessionListUpdateType>(
    sessionId: string,
    updateType: T,
    changes?: SessionListUpdateChanges<T>,
    tx?: MainDrizzleTransactionScope,
    { selectedAdminIds }: { selectedAdminIds?: string[] } = {},
  ): Promise<void> {
    this.logger.info(`Broadcasting session list update`, {
      sessionId,
      updateType,
      changes,
      selectedAdminIds,
    });

    const session = await this.sessionManagementService.getSessionById(
      sessionId,
      tx,
    );
    if (!session) {
      this.logger.warn(
        `Session not found for broadcasting session list update`,
        { sessionId },
      );
      return;
    }

    // if specific admin IDs are provided, only get those admins
    // otherwise, get all assigned admins
    const assignedAdmins =
      selectedAdminIds && selectedAdminIds.length > 0
        ? await this.getSpecificAdmins(selectedAdminIds)
        : await this.getAssignedAdmins(sessionId, tx);

    if (assignedAdmins.length > 0) {
      const [session, participants] = await Promise.all([
        this.sessionRepository.findSessionForBroadcast(sessionId, tx),
        this.sessionParticipantRepository.findParticipantForBroadcast(
          sessionId,
          tx,
        ),
      ]);

      for (const admin of assignedAdmins) {
        // Get full session data with correct unread count for this specific admin
        if (!admin.userId) {
          this.logger.warn(
            `Admin has no userId for broadcasting session list update`,
            {
              adminSocketId: admin.socketId,
            },
          );
          continue;
        }

        try {
          const fullSessionData = await this.getFullSessionData(
            admin.userId,
            session,
            participants,
          );

          this.logger.debug(`Full session data prepared for admin`, {
            adminId: admin.userId,
            sessionId,
            updateType,
            fullSessionData,
          });

          const updateEvent = {
            type: updateType,
            sessionId,
            timestamp: new Date().toISOString(),
            changes: changes || {},
            fullSession: fullSessionData,
          };

          if (!admin.socketId) {
            this.logger.warn(
              `Admin has no socketId for broadcasting session list update`,
              {
                adminId: admin.userId,
              },
            );
            continue;
          }

          await this.crossNamespaceService.emitToSocket({
            socketId: admin.socketId,
            event: ADMIN_LISTENER_EVENTS.SESSION_LIST_UPDATE,
            namespace: GATEWAY_NAMESPACE.ADMIN,
            data: updateEvent,
          });

          await this.adminEmitEventService.sendToSupervisors(
            ADMIN_LISTENER_EVENTS.SUPERVISOR_SESSION_LIST_UPDATE,
            updateEvent,
          );

          this.logger.info('Broadcasted session list update for admin', {
            adminId: admin.userId,
            sessionId,
            updateType,
          });
        } catch (err) {
          this.logger.error(
            'Failed to broadcast session list update for admin',
            {
              adminId: admin.userId,
              error: err instanceof Error ? err.message : err,
              stack: err instanceof Error ? err.stack : undefined,
            },
          );
        }
      }
    }
  }

  private async getFullSessionData(
    adminId: string,
    session: SessionQueryResult | null,
    participants: ParticipantQueryResult[],
  ): Promise<GetAdminSessionDto | null> {
    const sessionId = session?.sessionId;
    if (!session) {
      this.logger.warn(`Session not found for full session data`, {
        sessionId,
        adminId,
      });
      return null;
    }

    const customerParticipant = participants.find(
      (p) => p.role === SESSION_PARTICIPANT_ROLES.CUSTOMER,
    );
    const adminParticipants = participants.filter((p) => p.adminId !== null);
    const currentAdmin = participants.find((p) => p.adminId === adminId);

    const userPresence = await this.getUserPresence(
      session,
      customerParticipant,
    );

    return {
      sessionId: session.sessionId,
      status: session.status,
      createdAt: session.createdAt?.toISOString() ?? null,
      lastActivityAt: session.lastActivityAt.toISOString(),
      user: buildUserObject(session),
      userPresence,
      assignedAdmins: adminParticipants.map((admin) => ({
        id: admin.adminId!,
        name:
          [admin.adminFirstName, admin.adminLastName]
            .filter(Boolean)
            .join(' ') || 'Admin',
        email: admin.adminEmail!,
        status: admin.status,
      })),
      unreadCount: currentAdmin?.unreadCount ?? 0,
      totalMessages: session.totalMessages,
      lastMessage: session.lastMessageId
        ? {
            id: session.lastMessageId,
            content: session.lastMessagePreview ?? '',
            preview: session.lastMessagePreview,
            timestamp: session.lastMessageAt!.toISOString(),
            senderType: session.lastMessageSenderType as
              | 'user'
              | 'admin'
              | 'public',
            senderName: session.lastMessageSenderName ?? 'Unknown',
          }
        : null,
    };
  }

  private async getSpecificAdmins(
    adminIds: string[],
  ): Promise<PresenceStatus[]> {
    const admins: PresenceStatus[] = [];

    for (const adminId of adminIds) {
      const admin = await this.presenceService.getUserPresence(
        adminId,
        'admin',
        false,
      );
      if (admin) {
        admins.push(admin);
      } else {
        this.logger.warn(`Admin not found for specific admin broadcast`, {
          adminId,
        });
      }
    }

    return admins;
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

  private async getUserPresence(
    session: SessionQueryResult,
    participant?: ParticipantQueryResult,
  ): Promise<GetAdminSessionDto['userPresence'] | undefined> {
    if (session.isPublicUser && session.publicUserIdentifier) {
      const presence = await this.presenceService.getUserPresence(
        session.publicUserIdentifier,
        USER_TYPE.PUBLIC,
        false,
      );
      if (presence) {
        return {
          status: presence.status,
          lastSeen: presence.lastSeen
            ? new Date(presence.lastSeen).toISOString()
            : null,
        };
      }
    } else if (session.userId) {
      const presence = await this.presenceService.getUserPresence(
        session.userId,
        USER_TYPE.USER,
        false,
      );
      if (presence) {
        return {
          status: presence.status,
          lastSeen: presence.lastSeen
            ? new Date(presence.lastSeen).toISOString()
            : null,
        };
      }
    }

    // Fallback to participant data if no cached presence found
    if (participant) {
      return {
        status: participant.status,
        lastSeen: participant.lastSeenAt
          ? participant.lastSeenAt?.toISOString()
          : null,
      };
    }
  }
}

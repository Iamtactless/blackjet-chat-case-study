import { UserType } from '@blackjet/auth';
import { MainDrizzleTransactionScope } from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { forwardRef, Inject, Injectable } from '@nestjs/common';

import {
  PublicUserIdentifierNotFoundException,
  PublicUserNameNotFoundException,
  SessionNotFoundException,
} from '../../domain/exceptions/session.exception';
import { SESSION_LIST_UPDATE_TYPE } from '../../domain/constants/event.constants';
import { AdminIsSupervisorException } from '../../domain/exceptions/admin.exception';

import { AdminEmitEventService } from './admin-emit-event.service';
import { SessionRoomService } from './session-room.service';
import { SupervisorService } from './supervisor.service';

import {
  GATEWAY_NAMESPACE,
  SESSION_PARTICIPANT_ROLES,
  SessionParticipantLeftReason,
  USER_TYPE,
} from '~/modules/chat/domain/constants/chat.constants';
import { SessionParticipant } from '~/modules/chat/domain/entities/session-participant.entity';
import { Session } from '~/modules/chat/domain/entities/session.entity';
import { SessionParticipantRepository } from '~/modules/chat/infrastructure/repositories/session-participant.repository';
import { SessionRepository } from '~/modules/chat/infrastructure/repositories/session.repository';
import {
  PresenceService,
  PresenceStatus,
} from '~/modules/chat/infrastructure/services/presence.service';
import { SessionMetricsService } from '~/modules/chat/infrastructure/services/session-metrics.service';
import { SocketStateService } from '~/shared/infrastructure/socket-state/socket-state.service';

@Injectable()
export class SessionManagementService {
  private readonly logger = new Logger(SessionManagementService.name);

  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly sessionParticipantRepository: SessionParticipantRepository,
    private readonly socketStateService: SocketStateService,
    private readonly presenceService: PresenceService,
    private readonly sessionMetricsService: SessionMetricsService,
    private readonly sessionRoomService: SessionRoomService,
    @Inject(forwardRef(() => AdminEmitEventService))
    private readonly adminEmitEventService: AdminEmitEventService,
    private readonly supervisorService: SupervisorService,
  ) {}

  async checkOrCreateSessionForUser(
    params: {
      userId: string;
      userType: UserType;
      socketId: string;
      publicUserName?: string;
      metadata?: object;
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<{
    session: Session;
    participant: SessionParticipant;
    restored: boolean;
  }> {
    const { userId, userType, socketId, publicUserName, metadata } = params;
    let session = await this.checkExistingSessionForUser(userId, userType, tx);
    let participant: SessionParticipant;

    if (session) {
      participant =
        (await this.sessionParticipantRepository.findBySessionAndUser(
          session.id,
          userId,
          userType,
          tx,
        )) as SessionParticipant;

      await this.sessionRepository.updateLastActivity([session.id], tx);
      await this.sessionParticipantRepository.upsert(
        SessionParticipant.updateSocketId(participant, socketId),
        tx,
      );

      return { session, participant, restored: true };
    }

    const createdSession = await this.createSessionWithParticipant(
      { userId, userType, socketId, publicUserName, metadata },
      tx,
    );
    session = createdSession.session;
    participant = createdSession.participant;

    return { session, participant, restored: false };
  }

  async getSessionById(
    sessionId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<Session | null> {
    return await this.sessionRepository.findById(sessionId, tx);
  }

  async checkExistingSessionForUser(
    userId: string,
    userType: UserType,
    tx?: MainDrizzleTransactionScope,
  ): Promise<Session | null> {
    let session: Session | null = null;
    if (userType === USER_TYPE.PUBLIC) {
      session = await this.sessionRepository.findByPubicUserIdentifier(
        userId,
        tx,
      );
    } else if (userType === USER_TYPE.USER) {
      session = await this.sessionRepository.findByUserId(userId, tx);
    }

    if (session) {
      this.logger.info('Existing active session found for user', {
        userId,
        userType,
        sessionId: session.id,
      });

      // Join the user's sockets to the session room
      await this.sessionRoomService.joinSessionRoom(session.id, userId);

      return session;
    }

    this.logger.info('No existing active session found for user', {
      userId,
      userType,
    });
    return null;
  }

  async createSessionWithParticipant(
    params: {
      userId: string;
      userType: UserType;
      socketId: string;
      publicUserName?: string;
      metadata?: object;
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<{ session: Session; participant: SessionParticipant }> {
    const { userId, userType, socketId, publicUserName, metadata } = params;

    const session = await this.sessionRepository.create(
      Session.create({
        userId,
        userType,
        publicUserName,
        metadata,
      }),
      tx,
    );

    const participant = await this.sessionParticipantRepository.upsert(
      SessionParticipant.create({
        sessionId: session.id,
        userId,
        userType,
        role: SESSION_PARTICIPANT_ROLES.CUSTOMER,
        socketId,
      }),
      tx,
    );

    // Join the user's sockets to the session room
    await this.sessionRoomService.joinSessionRoom(session.id, userId);

    this.logger.info('Created session with participant', {
      sessionId: session.id,
      participantId: participant.id,
    });

    return { session, participant };
  }

  async assignSessionToAdmin(
    params: {
      sessionId: string;
      excludeAdminIds?: string[];
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<PresenceStatus | null> {
    const { sessionId, excludeAdminIds } = params;

    const onlineAdmins =
      await this.supervisorService.getOnlineAdminsExcludingSupervisors(
        excludeAdminIds,
      );
    if (onlineAdmins.length === 0) {
      this.logger.warn('No available admins to assign session', {
        sessionId,
      });
      return null;
    }

    const assignedAdmins = await this.getAssignedAdminsForSession(
      sessionId,
      tx,
    );
    if (assignedAdmins && assignedAdmins.length > 0) {
      this.logger.info('Session already has assigned admins', {
        sessionId,
      });
      return null;
    }

    const assignedAdminId =
      await this.sessionMetricsService.getAdminWithLeastSessions(
        onlineAdmins.map((admin) => admin.userId),
      );
    if (!assignedAdminId) {
      this.logger.warn('Could not determine admin with least sessions', {
        sessionId,
      });
      return null;
    }

    await this.addAdminToSession(sessionId, assignedAdminId, tx);

    // Refetch online admins to get updated assigned sessions
    const updatedOnlineAdmins = await this.presenceService.getOnlineAdmins();
    const assignedAdmin = updatedOnlineAdmins.find(
      (admin) => admin.userId === assignedAdminId,
    ) as PresenceStatus;

    return assignedAdmin;
  }

  async assignAdminToSession(
    adminId: string,
    sessionId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<void> {
    const isSupervisor = await this.supervisorService.isSupervisor(adminId);
    if (isSupervisor) {
      this.logger.info(
        'Admin is a supervisor, skipping assignment to session',
        {
          adminId,
          sessionId,
        },
      );
      throw new AdminIsSupervisorException();
    }

    await this.addAdminToSession(sessionId, adminId, tx);
  }

  async getUnassignedSessions(
    tx?: MainDrizzleTransactionScope,
  ): Promise<
    Array<Session & { latestMessageAt: Date; unreadMessageCount: number }>
  > {
    return await this.sessionRepository.findUnassignedSessionsWithUnreadMessages(
      tx,
    );
  }

  async getAssignedAdminsForSession(
    sessionId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<PresenceStatus[]> {
    const participants =
      await this.sessionParticipantRepository.findAdminsBySessionId(
        sessionId,
        tx,
      );
    const adminIds = participants.map((participant) => participant.adminId);
    const onlineAdmins = await this.presenceService.getOnlineAdmins();

    return onlineAdmins.filter((admin) => adminIds.includes(admin.userId));
  }

  async getAdminAssignedSessions(
    adminId: string,
    { isCurrentlyAssigned = true }: { isCurrentlyAssigned?: boolean } = {},
    tx?: MainDrizzleTransactionScope,
  ): Promise<Session[]> {
    const result = await this.sessionRepository.findSessionsByAdminId(
      adminId,
      { isCurrentlyAssigned },
      tx,
    );
    return result ?? [];
  }

  async isMultipleAdminAssigned(sessionId: string): Promise<boolean> {
    const session = await this.sessionRepository.findById(sessionId);
    if (session) {
      this.logger.info('Checking multiple admin assignment for session', {
        sessionId,
        assignedAdminCount: session.assignedAdminCount,
      });
      return session.assignedAdminCount > 1;
    }
    this.logger.warn(
      'Session not found when checking multiple admin assignment',
      { sessionId },
    );
    return false;
  }

  async removeAdminFromSessions(
    sessionIds: string[],
    adminId: string,
    tx?: MainDrizzleTransactionScope,
    options: {
      enableBroadcast?: boolean;
      leftReason?: SessionParticipantLeftReason;
    } = {},
  ): Promise<void> {
    this.logger.info('Removing admin from sessions', {
      sessionIds,
      adminId,
    });

    const presence = await this.presenceService.getUserPresence(
      adminId,
      USER_TYPE.ADMIN,
      false,
    ); // get offline presence as well
    if (!presence) {
      this.logger.warn('Admin presence not found, skipping broadcasts', {
        adminId,
        sessionIds,
      });
    }

    // Send admin leave broadcast to sessions only if admin is online
    if (presence) {
      for (const sessionId of sessionIds) {
        await this.adminEmitEventService.connectionSessionBroadcast(
          sessionId,
          adminId,
          'leave',
        );
        await this.adminEmitEventService.sessionUnassigned(
          [sessionId],
          adminId,
        );
        if (options.enableBroadcast) {
          await this.adminEmitEventService.broadcastSessionListUpdate(
            sessionId,
            SESSION_LIST_UPDATE_TYPE.SESSION_REMOVED,
            {
              adminId,
              sessionId,
              removedAt: new Date().toISOString(),
            },
            tx,
          );
        }
      }
    }

    await this.sessionParticipantRepository.removeAdminFromSessions(
      adminId,
      sessionIds,
      options.leftReason,
      tx,
    );
    await this.sessionRepository.updateLastActivity(sessionIds, tx);
    await this.sessionMetricsService.decrementAdminSessionCount(
      adminId,
      sessionIds,
    );

    if (presence) {
      await this.sessionRoomService.leaveSessionRooms(
        sessionIds,
        adminId,
        GATEWAY_NAMESPACE.ADMIN,
      );
    }

    this.logger.info('Removed admin from sessions', {
      sessionIds,
      adminId,
    });
  }

  async reassignSessionsToAvailableAdmin(
    params: {
      sessionIds: string[];
      excludeAdminIds?: string[];
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<number> {
    let reassignedCount = 0;
    const { sessionIds, excludeAdminIds } = params;

    for (const sessionId of sessionIds) {
      const assignedAdmin = await this.assignSessionToAdmin(
        { sessionId, excludeAdminIds },
        tx,
      );
      if (assignedAdmin) {
        this.logger.info('Reassigned session to available admin', {
          sessionId,
          adminId: assignedAdmin.userId,
        });
        reassignedCount++;
      } else {
        this.logger.warn('Could not reassign session - no available admins', {
          sessionId,
        });
      }
    }

    return reassignedCount;
  }

  async promptEndChat(
    sessionId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<Session> {
    const session = await this.sessionRepository.findById(sessionId);
    if (!session) {
      this.logger.warn('Session not found for prompt end chat', { sessionId });
      throw new SessionNotFoundException();
    }

    const updatedSession = await this.sessionRepository.update(
      Session.promptEndChat(session),
      tx,
    );
    this.logger.info('Prompted end chat for session', { sessionId });

    return updatedSession;
  }

  async respondToEndChatPrompt(
    sessionId: string,
    accept: boolean,
    tx?: MainDrizzleTransactionScope,
  ): Promise<Session> {
    const session = await this.sessionRepository.findById(sessionId);
    if (!session) {
      this.logger.warn('Session not found for respond to end chat prompt', {
        sessionId,
      });
      throw new SessionNotFoundException();
    }

    let updatedSession: Session;
    if (accept) {
      updatedSession = await this.sessionRepository.update(
        Session.endChat(session),
        tx,
      );
      this.logger.info('Ended chat for session as per prompt response', {
        sessionId,
      });
    } else {
      updatedSession = await this.sessionRepository.update(
        Session.cancelEndChatPrompt(session),
        tx,
      );
      this.logger.info('Cancelled end chat prompt for session', { sessionId });
    }

    return updatedSession;
  }

  async editPublicUserName(
    sessionId: string,
    newName: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<{
    session: Session;
    presence: PresenceStatus;
    previousName: string;
  }> {
    const session = await this.sessionRepository.findById(sessionId);
    if (!session) {
      this.logger.warn('Session not found for edit public user name', {
        sessionId,
      });
      throw new SessionNotFoundException();
    }

    if (!session.publicUserIdentifier) {
      this.logger.warn(
        'Session does not have a public user identifier for edit public user name',
        {
          sessionId,
        },
      );
      throw new PublicUserIdentifierNotFoundException();
    }

    const updatedSession = await this.sessionRepository.update(
      Session.updatePublicUserName(session, newName),
      tx,
    );

    const { presence, previousName } =
      await this.presenceService.updatePresenceName(
        session.publicUserIdentifier,
        USER_TYPE.PUBLIC,
        newName,
      );

    if (!presence) {
      this.logger.warn('Public user presence not found after name update', {
        userId: session.publicUserIdentifier,
      });
      throw new PublicUserIdentifierNotFoundException();
    }

    if (!previousName) {
      this.logger.warn(
        'Previous name not found in presence after name update',
        {
          userId: session.publicUserIdentifier,
        },
      );
      throw new PublicUserNameNotFoundException();
    }

    this.logger.info('Updated public user name for session', {
      sessionId,
      newName,
    });

    return { session: updatedSession, presence, previousName };
  }

  async getAllActiveSessions(): Promise<Session[]> {
    return await this.sessionRepository.findAllActiveSessions();
  }

  /**
   * Adds an admin to a session as a participant
   * Flows:
   * 1. Upsert session participant record for the admin
   * 2. Update session last activity timestamp
   * 3. Increment admin session count metric
   * 4. Join admin's sockets to the session room
   * 5. Broadcast new_session_assigned to the assigned admin
   */
  private async addAdminToSession(
    sessionId: string,
    adminId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<void> {
    const existingParticipant =
      await this.sessionParticipantRepository.findExistingAdminParticipant(
        sessionId,
        adminId,
        tx,
      );
    const socketId =
      this.socketStateService.getPrimarySocketId(adminId) ?? null;

    if (existingParticipant) {
      await this.sessionParticipantRepository.reassignAdmin(
        sessionId,
        adminId,
        socketId,
        tx,
      );
      this.logger.info('Reassigned existing admin participant to session', {
        sessionId,
        adminId,
        previouslyLeftAt: existingParticipant.leftAt,
      });
    } else {
      await this.sessionParticipantRepository.upsert(
        SessionParticipant.create({
          sessionId,
          userId: adminId,
          userType: USER_TYPE.ADMIN,
          role: SESSION_PARTICIPANT_ROLES.ADMIN,
          socketId: socketId ?? undefined,
          isCurrentlyAssigned: true,
        }),
        tx,
      );
    }

    await this.sessionRepository.updateLastActivity([sessionId], tx);
    await this.sessionMetricsService.incrementAdminSessionCount(
      adminId,
      sessionId,
    );
    await this.sessionRoomService.joinSessionRoom(sessionId, adminId);

    const allAssignedAdmins = await this.getAssignedAdminsForSession(
      sessionId,
      tx,
    );
    await this.adminEmitEventService.newSessionAssigned(
      sessionId,
      adminId,
      allAssignedAdmins,
      tx,
    );

    await this.adminEmitEventService.connectionSessionBroadcast(
      sessionId,
      adminId,
      'join',
    );

    this.logger.info('Added admin to session', {
      sessionId,
      adminId,
    });
  }
}

import { UserType } from '@blackjet/auth';
import { MainDrizzleTransactionScope } from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { SESSION_EVENT_TYPE } from '../../domain/constants/chat.constants';
import { SessionEvent } from '../../domain/entities/session-event.entity';
import { SessionEventRepository } from '../repositories/session-event.repository';

export interface AdminJoinedContext {
  assignmentType: 'automatic' | 'manual' | 'reassignment';
  wasSessionAssigned: boolean;
  isSupervisor: boolean;
}

export interface AdminLeftContext {
  remainingAdminsCount: number;
  willSessionBecomeUnassigned: boolean;
  isSupervisor: boolean;
  wasSessionAssigned: boolean;
}

@Injectable()
export class SessionEventTrackingService {
  private readonly logger = new Logger(SessionEventTrackingService.name);

  constructor(
    private readonly sessionEventRepository: SessionEventRepository,
  ) {}

  async trackUserJoin(
    params: {
      sessionId: string;
      userId: string;
      userName: string;
      reason: 'new_session' | 'reconnect';
      actorType: UserType;
      metadata?: Record<string, unknown>;
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<SessionEvent> {
    const {
      sessionId,
      userId,
      userName,
      actorType,
      reason = 'new_session',
      metadata,
    } = params;

    const event = await this.sessionEventRepository.create(
      SessionEvent.create({
        sessionId,
        eventType: SESSION_EVENT_TYPE.USER_JOIN,
        actorUserId: userId,
        actorName: userName,
        actorType,
        eventData: {
          joinedAt: new Date().toISOString(),
          userId,
          userName,
          reason,
          isPublicUser: actorType === 'public',
        },
        metadata,
      }),
      tx,
    );

    this.logger.debug('Tracked user join event', {
      sessionId,
      userId,
      userName,
      reason,
      eventId: event.id,
    });

    return event;
  }

  async trackUserLeft(
    params: {
      sessionId: string;
      userId: string;
      userName: string;
      actorType: UserType;
      reason?: string;
      metadata?: Record<string, unknown>;
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<SessionEvent> {
    const {
      sessionId,
      userId,
      userName,
      actorType,
      reason = 'user_initiated',
      metadata,
    } = params;

    const event = await this.sessionEventRepository.create(
      SessionEvent.create({
        sessionId,
        eventType: SESSION_EVENT_TYPE.USER_LEFT,
        actorUserId: userId,
        actorName: userName,
        actorType,
        eventData: {
          leftAt: new Date().toISOString(),
          userId,
          userName,
          reason,
          isPublicUser: actorType === 'public',
        },
        metadata,
      }),
      tx,
    );

    this.logger.debug('Tracked user left event', {
      sessionId,
      userId,
      userName,
      reason,
      eventId: event.id,
    });

    return event;
  }

  async trackAdminJoined(
    params: {
      sessionId: string;
      adminId: string;
      adminName: string;
      assignmentMethod?: 'manual' | 'automatic' | 'transfer';
      context?: AdminJoinedContext;
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<SessionEvent | null> {
    const { sessionId, adminId, adminName, assignmentMethod, context } = params;

    const event = await this.sessionEventRepository.create(
      SessionEvent.create({
        sessionId,
        eventType: SESSION_EVENT_TYPE.ADMIN_JOINED,
        actorAdminId: adminId,
        actorName: adminName,
        actorType: 'admin',
        eventData: {
          joinedAt: new Date().toISOString(),
          adminId,
          adminName,
          assignmentMethod,
          context,
          isPublicUser: false,
        },
      }),
      tx,
    );

    this.logger.debug('Tracked admin joined event', {
      sessionId,
      adminId,
      adminName,
      assignmentMethod,
      eventId: event.id,
    });

    return event;
  }

  async trackAdminLeft(
    params: {
      sessionId: string;
      adminId: string;
      adminName: string;
      reason?: string;
      context?: AdminLeftContext;
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<SessionEvent | null> {
    const { sessionId, adminId, adminName, reason, context } = params;

    const event = await this.sessionEventRepository.create(
      SessionEvent.create({
        sessionId,
        eventType: 'ADMIN_LEFT',
        actorAdminId: adminId,
        actorName: adminName,
        actorType: 'admin',
        eventData: {
          leftAt: new Date().toISOString(),
          adminId,
          adminName,
          reason,
          context,
          isPublicUser: false,
        },
      }),
      tx,
    );

    this.logger.debug('Tracked admin left event', {
      sessionId,
      adminId,
      adminName,
      reason,
      eventId: event.id,
    });

    return event;
  }

  async trackAddNewAdmin(
    params: {
      sessionId: string;
      addedAdminId: string;
      addedAdminName: string;
      addedBy: string;
      addedByName: string;
      reason?: string;
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<SessionEvent | null> {
    const {
      sessionId,
      addedAdminId,
      addedAdminName,
      addedBy,
      addedByName,
      reason,
    } = params;

    const event = await this.sessionEventRepository.create(
      SessionEvent.create({
        sessionId,
        eventType: SESSION_EVENT_TYPE.ADDED_NEW_ADMIN,
        actorAdminId: addedBy,
        actorName: addedByName,
        targetAdminId: addedAdminId,
        targetName: addedAdminName,
        actorType: 'admin',
        targetType: 'admin',
        eventData: {
          sessionId,
          addedAdminId,
          addedAdminName,
          addedBy,
          addedByName,
          joinedAt: new Date().toISOString(),
          reason,
          isPublicUser: false,
        },
      }),
      tx,
    );

    this.logger.debug('Tracked add new admin event', {
      sessionId,
      addedAdminId,
      addedBy,
      reason,
      eventId: event.id,
    });

    return event;
  }

  async trackMessageSent(
    options: {
      sessionId: string;
      messageId: string;
      senderId: string | null;
      senderName: string;
      senderType: UserType;
      messageType: 'TEXT' | 'ATTACHMENT';
      content?: string;
      attachmentData?: {
        s3FileId: string;
      };
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<SessionEvent> {
    const {
      sessionId,
      messageId,
      senderId,
      senderName,
      senderType,
      messageType,
      content,
      attachmentData,
    } = options;

    const event = await this.sessionEventRepository.create(
      SessionEvent.create({
        sessionId,
        eventType: messageType,
        messageId,
        actorAdminId: senderType === 'admin' && senderId ? senderId : undefined,
        actorUserId: senderType === 'user' && senderId ? senderId : undefined,
        actorName: senderName,
        actorType: senderType,
        eventData: {
          sentAt: new Date().toISOString(),
          messageId,
          senderId,
          senderName,
          senderType,
          isPublicUser: senderType === 'public',
          content,
          messageType,
          ...(attachmentData && {
            s3FileId: attachmentData.s3FileId,
          }),
        },
      }),
      tx,
    );

    this.logger.debug('Tracked message sent event', {
      sessionId,
      messageId,
      senderId,
      senderType,
      messageType,
      eventId: event.id,
    });

    return event;
  }

  async trackChatEnd(
    options: {
      sessionId: string;
      endedBy: string | null;
      endedByName: string;
      endedByType: UserType | 'system';
      reason?: string;
      sessionDuration?: number;
      messageCount?: number;
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<SessionEvent> {
    const {
      sessionId,
      endedBy,
      endedByName,
      endedByType,
      reason,
      sessionDuration,
      messageCount,
    } = options;

    // Remove any existing END_CHAT_INITIATED events for this session
    await this.sessionEventRepository.deleteByEventType(
      sessionId,
      SESSION_EVENT_TYPE.END_CHAT_INITIATED,
      tx,
    );

    const event = await this.sessionEventRepository.create(
      SessionEvent.create({
        sessionId,
        eventType: 'END_CHAT_SESSION',
        actorAdminId: endedByType === 'admin' && endedBy ? endedBy : undefined,
        actorUserId: endedByType === 'user' && endedBy ? endedBy : undefined,
        actorName: endedByName,
        actorType: endedByType,
        eventData: {
          endedAt: new Date().toISOString(),
          endedBy: endedBy || undefined,
          endedByName,
          endedByType,
          reason,
          sessionDuration,
          messageCount,
          isPublicUser: endedByType === 'public',
        },
      }),
      tx,
    );

    this.logger.info('Tracked chat end event', {
      sessionId,
      endedBy,
      endedByType,
      reason,
      eventId: event.id,
    });

    return event;
  }

  async trackChatEndInitiated(
    options: {
      sessionId: string;
      initiatedBy: string | null;
      initiatedByName: string;
      initiatedByType: UserType | 'system';
      reason?: string;
      initiatedMethod?:
        | 'user_request'
        | 'admin_action'
        | 'system_timeout'
        | 'inactivity';
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<SessionEvent> {
    const {
      sessionId,
      initiatedBy,
      initiatedByName,
      initiatedByType,
      reason,
      initiatedMethod,
    } = options;

    const event = await this.sessionEventRepository.create(
      SessionEvent.create({
        sessionId,
        eventType: 'END_CHAT_INITIATED',
        actorAdminId:
          initiatedByType === 'admin' && initiatedBy ? initiatedBy : undefined,
        actorUserId:
          initiatedByType === 'user' && initiatedBy ? initiatedBy : undefined,
        actorName: initiatedByName,
        actorType: initiatedByType,
        eventData: {
          initiatedAt: new Date().toISOString(),
          initiatedBy: initiatedBy || undefined,
          initiatedByName,
          initiatedByType,
          reason,
          initiatedMethod,
          isPublicUser: initiatedByType === 'public',
        },
      }),
      tx,
    );

    this.logger.debug('Tracked chat end initiated event', {
      sessionId,
      initiatedBy,
      initiatedByType,
      reason,
      initiatedMethod,
      eventId: event.id,
    });

    return event;
  }

  async trackChatEndCanceled(
    options: {
      sessionId: string;
      canceledBy: string | null;
      canceledByName: string;
      canceledByType: UserType | 'system';
      reason?: string;
      originalInitiationId?: string; // Reference to the original initiation event
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<SessionEvent> {
    const {
      sessionId,
      canceledBy,
      canceledByName,
      canceledByType,
      reason,
      originalInitiationId,
    } = options;

    // Remove any existing END_CHAT_INITIATED events for this session
    await this.sessionEventRepository.deleteByEventType(
      sessionId,
      SESSION_EVENT_TYPE.END_CHAT_INITIATED,
      tx,
    );

    const event = await this.sessionEventRepository.create(
      SessionEvent.create({
        sessionId,
        eventType: 'END_CHAT_CANCELED',
        actorAdminId:
          canceledByType === 'admin' && canceledBy ? canceledBy : undefined,
        actorUserId:
          canceledByType === 'user' && canceledBy ? canceledBy : undefined,
        actorName: canceledByName,
        actorType: canceledByType,
        eventData: {
          canceledAt: new Date().toISOString(),
          canceledBy: canceledBy || undefined,
          canceledByName,
          canceledByType,
          reason,
          originalInitiationId,
          isPublicUser: canceledByType === 'public',
        },
      }),
      tx,
    );

    this.logger.debug('Tracked chat end canceled event', {
      sessionId,
      canceledBy,
      canceledByType,
      reason,
      originalInitiationId,
      eventId: event.id,
    });

    return event;
  }
}

import { UserType } from '@blackjet/auth';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import {
  AdminChatHistoryProhibitedException,
  OutsideWorkingHoursException,
  SessionAlreadyClosedException,
  SessionNotFoundException,
  SessionParticipantNotFoundException,
} from '../../domain/exceptions/session.exception';
import {
  APP_VARIABLE_NAMES,
  SESSION_STATUS,
  USER_TYPE,
} from '../../domain/constants/chat.constants';
import { NoAdminAvailableException } from '../../domain/exceptions/admin.exception';
import { PresenceNotFoundException } from '../../domain/exceptions/presence.exception';
import { Message } from '../../domain/entities/message.entity';
import {
  EditMessageFailedException,
  UserOfflineLongTimeAgoException,
} from '../../domain/exceptions/message.exception';
import { ERROR_MESSAGE } from '../../domain/constants/message.constants';
import { Session } from '../../domain/entities/session.entity';
import { AppVariableRepository } from '../repositories/app-variable.repository';

import { PresenceService, PresenceStatus } from './presence.service';
import { UserEmitEventService } from './user-emit-event.service';
import { AdminAvailabilityService } from './admin-availability.service';
import { SessionManagementService } from './session-management.service';

import { SocketStateService } from '~/shared/infrastructure/socket-state/socket-state.service';

@Injectable()
export class ValidationService {
  private readonly logger = new Logger(ValidationService.name);

  constructor(
    private readonly sessionManagementService: SessionManagementService,
    private readonly adminAvailabilityService: AdminAvailabilityService,
    private readonly socketStateService: SocketStateService,
    private readonly userEmitEventService: UserEmitEventService,
    private readonly presenceService: PresenceService,
    private readonly appVariableRepository: AppVariableRepository,
  ) {}

  async validateUser(
    userId: string,
    userType: UserType,
    sessionId?: string,
  ): Promise<PresenceStatus> {
    this.logger.info(
      `Validating session for sessionId: ${sessionId} and userType: ${userType}`,
    );

    const presence = await this.presenceService.getUserPresence(
      userId,
      userType,
    );
    if (!presence) {
      this.logger.warn(
        `No presence found for userId: ${userId}, userType: ${userType}`,
      );
      throw new PresenceNotFoundException();
    }

    let sessionIdToValidate = sessionId;
    if (!sessionIdToValidate) {
      sessionIdToValidate = presence.sessionId;
      this.logger.info(
        `No sessionId provided, using session ID from presence: ${sessionIdToValidate}`,
      );
    }

    if (sessionIdToValidate) {
      await this.validateSession(sessionIdToValidate);
    }

    const socketId = this.socketStateService.getPrimarySocketId(userId);
    if (!socketId) {
      this.logger.warn(`Socket not found for userId: ${userId}`);
    }

    if (userType === USER_TYPE.PUBLIC && socketId) {
      const availability =
        await this.adminAvailabilityService.checkAvailability();
      if (!availability.isAvailable) {
        this.logger.warn(`No admins available for public chat initialization`, {
          userId,
          availability,
        });
        await this.userEmitEventService.serviceOffline(
          { socketId },
          availability,
        );
        throw new NoAdminAvailableException(availability.offlineMessage);
      }
    }

    this.logger.info(
      `Session validated successfully for sessionId: ${sessionId}`,
    );

    return presence;
  }

  async validateSession(
    sessionId: string,
    allowClosed = false,
  ): Promise<Session> {
    const session = await this.sessionManagementService.getSessionById(
      sessionId,
    );
    if (!session) {
      this.logger.warn(`Session not found: ${sessionId}`);
      throw new SessionNotFoundException();
    }

    if (session.status === SESSION_STATUS.RESOLVED && !allowClosed) {
      this.logger.warn(`Session is resolved and cannot be used: ${sessionId}`);
      throw new SessionAlreadyClosedException();
    }

    this.logger.info(
      `Session validated successfully for sessionId: ${sessionId}`,
    );

    return session;
  }

  validateMessageOwnership(
    message: Message,
    userId: string,
    userType: UserType,
  ): void {
    const messageId = message.id;
    const ownershipChecks: Record<UserType, () => boolean> = {
      admin: () => message.senderAdminId === userId,
      user: () => message.senderUserId === userId,
      public: () => message.publicUserIdentifier === userId,
    };

    const isOwner = ownershipChecks[userType]?.();

    if (!isOwner) {
      this.logger.warn(
        `${userType} userId: ${userId} is not authorized to edit messageId: ${messageId}`,
        {
          userId,
          userType,
          messageId,
          senderAdminId: message.senderAdminId,
          senderUserId: message.senderUserId,
          publicUserIdentifier: message.publicUserIdentifier,
        },
      );
      throw new EditMessageFailedException(
        ERROR_MESSAGE.UNAUTHORIZED_MESSAGE_EDIT,
      );
    }

    this.logger.debug(
      `Message ownership validated for userId: ${userId}, userType: ${userType}`,
    );
  }

  validateEditWindow(message: Message): void {
    const now = new Date();
    const messageId = message.id;

    if (message.canEditUntil && message.canEditUntil < now) {
      this.logger.warn(`Edit window has expired for messageId: ${messageId}`, {
        messageId,
        canEditUntil: message.canEditUntil.toISOString(),
        currentTime: now.toISOString(),
      });
      throw new EditMessageFailedException(
        ERROR_MESSAGE.MESSAGE_EDIT_WINDOW_EXPIRED,
      );
    }

    this.logger.debug(`Edit window validated for messageId: ${messageId}`);
  }

  async validateAdminChatHistoryAccess(sessionId: string): Promise<void> {
    const session = await this.validateSession(sessionId, true);

    const now = new Date();
    const lookbackDays = await this.appVariableRepository.findByName(
      APP_VARIABLE_NAMES.ADMIN_CHAT_HISTORY_LOOKBACK_DAYS,
    );
    if (lookbackDays) {
      const lookbackPeriod = Number.parseInt(lookbackDays.value); // in days
      // Calculate the cutoff date by subtracting the lookback period from the current date
      const cutoffDate = new Date(
        now.getTime() - lookbackPeriod * 24 * 60 * 60 * 1000,
      ); // lookbackPeriod in milliseconds
      const sessionLastActivity = new Date(session.lastActivityAt);
      if (sessionLastActivity < cutoffDate) {
        this.logger.warn(
          `Session last activity is outside of admin chat history lookback period`,
          {
            sessionId: session.id,
            lastActivityAt: sessionLastActivity.toISOString(),
            cutoffDate: cutoffDate.toISOString(),
            lookbackDays: lookbackPeriod,
          },
        );
        throw new AdminChatHistoryProhibitedException(
          `session activity is outside of the allowed lookback period (${lookbackPeriod} days)`,
        );
      }
      this.logger.info(`Admin chat history lookback period validated`, {
        currentTime: now.toISOString(),
        cutoffDate: cutoffDate.toISOString(),
        lookbackDays: lookbackPeriod,
      });
    } else {
      this.logger.info(
        `No admin chat history lookback days variable set; skipping validation.`,
      );
    }
  }

  async validateMessageThreshold(sessionId: string): Promise<void> {
    const session = await this.validateSession(sessionId);
    const customerParticipant = session.getCustomerParticipant();
    if (!customerParticipant) {
      this.logger.warn(
        `No customer participant found for sessionId: ${sessionId}`,
      );
      throw new SessionParticipantNotFoundException();
    }

    const messageThresholdMins = await this.appVariableRepository.findByName(
      APP_VARIABLE_NAMES.CUSTOMER_CHAT_OFFLINE_SEND_THRESHOLD_MINS,
    );
    if (messageThresholdMins) {
      const thresholdMins = Number.parseInt(messageThresholdMins.value);
      const now = new Date();
      const customerLastSeenAt = customerParticipant.lastSeenAt
        ? new Date(customerParticipant.lastSeenAt)
        : null;

      if (customerLastSeenAt) {
        const diffMins =
          (now.getTime() - customerLastSeenAt.getTime()) / (1000 * 60); // difference in minutes
        if (diffMins >= thresholdMins) {
          this.logger.warn(
            `Customer last seen is outside of offline send threshold`,
            {
              sessionId: session.id,
              customerLastSeenAt: customerLastSeenAt.toISOString(),
              currentTime: now.toISOString(),
              thresholdMins,
              diffMins,
            },
          );
          throw new UserOfflineLongTimeAgoException(diffMins);
        }
        this.logger.info(`Customer offline send threshold validated`, {
          currentTime: now.toISOString(),
          customerLastSeenAt: customerLastSeenAt.toISOString(),
          thresholdMins,
          diffMins,
        });
      } else {
        this.logger.info(
          `Customer participant has no last seen timestamp; skipping offline send threshold validation.`,
          {
            sessionId: session.id,
          },
        );
      }
    } else {
      this.logger.info(
        `No customer chat offline send threshold variable set; skipping validation.`,
      );
    }
  }
}

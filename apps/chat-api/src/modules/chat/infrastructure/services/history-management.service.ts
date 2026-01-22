import { UserType } from '@blackjet/auth';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import {
  DEFAULT_PAGINATION,
  MessageType,
  SessionEventType,
  USER_TYPE,
} from '../../domain/constants/chat.constants';
import {
  AdminChatHistoryProhibitedException,
  SessionNotFoundException,
} from '../../domain/exceptions/session.exception';
import { GetAdminChatHistoryRequestDto } from '../../presentation/dtos/get-admin-chat-history.dto';
import {
  GetUserMessageHistoryRequestDto,
  GetUserMessageHistoryResponseDto,
} from '../../presentation/dtos/get-user-message-history.dto';
import { AdminRepository } from '../repositories/admin.repository';
import { MessageAttachmentRepository } from '../repositories/message-attachment.repository';
import { MessageReadReceiptRepository } from '../repositories/message-read-receipt.repository';
import { SessionEventRepository } from '../repositories/session-event.repository';
import { SessionRepository } from '../repositories/session.repository';
import { UserRepository } from '../repositories/user.repository';
import { SessionParticipantRepository } from '../repositories/session-participant.repository';
import { GetAdminChatHistoryResult } from '../../domain/types/admin-chat-history.type';

import { AttachmentUrlService } from './attachment-url.service';

@Injectable()
export class HistoryManagementService {
  private readonly logger = new Logger(HistoryManagementService.name);

  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly sessionEventRepository: SessionEventRepository,
    private readonly adminRepository: AdminRepository,
    private readonly messageAttachmentRepository: MessageAttachmentRepository,
    private readonly messageReadReceiptRepository: MessageReadReceiptRepository,
    private readonly userRepository: UserRepository,
    private readonly sessionParticipantRepository: SessionParticipantRepository,
    private readonly attachmentUrlService: AttachmentUrlService,
  ) {}

  async getUserMessageHistory(
    payload: GetUserMessageHistoryRequestDto,
    userId: string,
    userType: UserType,
  ): Promise<GetUserMessageHistoryResponseDto> {
    const { limit = 50, offset = 0 } = payload;

    this.logger.debug('Getting user message history', {
      userId,
      userType,
      limit,
      offset,
    });

    // Find all sessions for the user with pagination
    const { sessions: userSessions, total } =
      await this.sessionRepository.findByUserAndPublicUser(
        userId,
        userType,
        limit,
        offset,
      );

    if (userSessions.length === 0) {
      this.logger.debug('No sessions found for user', { userId, userType });
      return {
        sessions: [],
        pagination: {
          total: 0,
          limit,
          offset,
          hasMore: false,
        },
      };
    }

    this.logger.debug('Found sessions for user', {
      userId,
      sessionCount: userSessions.length,
      total,
    });

    // Process each session
    const sessionsWithTimeline = await Promise.all(
      userSessions.map(async (session) => {
        // Get timeline items for this session
        const timelineLimit = 1000; // Limit timeline items to prevent overload
        const { items: timelineItems } =
          await this.sessionEventRepository.findTimelineItems(
            session.id,
            timelineLimit,
            0,
          );

        // Count messages and events separately
        const messageCount = timelineItems.filter(
          (item) => item.itemType === 'message',
        ).length;
        const eventCount = timelineItems.filter(
          (item) => item.itemType === 'event',
        ).length;

        // Get unread count
        const unreadCount =
          await this.messageReadReceiptRepository.countUnreadMessagesBySession(
            session.id,
            userType,
          );

        // Extract message IDs
        const messageIds = timelineItems
          .filter((item) => item.itemType === 'message')
          .map((item) => item.id);

        // Batch fetch related data for this session
        const [attachmentsMap, readReceiptsMap, creatorInfo] =
          await Promise.all([
            this.messageAttachmentRepository.findAttachmentsByMessageIds(
              messageIds,
            ),
            this.messageReadReceiptRepository.findReadReceiptsByMessageIds(
              messageIds,
            ),
            this.sessionRepository.findSessionCreatorInfo(session.id),
          ]);

        // Collect unique user and admin IDs for name lookup
        const userIds = new Set<string>();
        const adminIds = new Set<string>();

        for (const item of timelineItems) {
          if (item.senderId) {
            if (item.senderType === 'user') {
              userIds.add(item.senderId);
            } else if (item.senderType === 'admin') {
              adminIds.add(item.senderId);
            }
          }
        }

        // Batch fetch sender names
        const [userNamesMap, adminNamesMap] = await Promise.all([
          this.userRepository.findUserNamesByIds(Array.from(userIds)),
          this.adminRepository.findAdminNamesByIds(Array.from(adminIds)),
        ]);

        // Build timeline response
        const timeline = await Promise.all(
          timelineItems.map(async (item) => {
            let senderName = 'Unknown';

            if (item.actorName) {
              senderName = item.actorName;
            } else if (item.senderId) {
              if (item.senderType === 'user') {
                senderName = userNamesMap.get(item.senderId) || 'User';
              } else if (item.senderType === 'admin') {
                senderName = adminNamesMap.get(item.senderId) || 'Admin';
              } else if (item.senderType === 'public') {
                senderName = session.publicUserName || 'Guest';
              }
            }

            const readInfo =
              item.itemType === 'message'
                ? {
                    readByAdmin:
                      readReceiptsMap.get(item.id)?.readByAdmin || false,
                    readAt:
                      readReceiptsMap.get(item.id)?.readAt?.toISOString() ||
                      null,
                  }
                : null;

            // Get attachments for this message
            const messageAttachments = attachmentsMap.get(item.id);
            let attachmentsWithUrls: Array<{
              id: string;
              url: string;
              s3FileId: string;
              name: string;
              size: number;
              mimeType: string;
            }> | null = null;

            // Generate signed URLs for attachments if they exist
            if (messageAttachments && messageAttachments.length > 0) {
              const attachmentIds = messageAttachments.map(
                (att) => att.s3FileId,
              );
              const signedUrls =
                await this.attachmentUrlService.generateSignedUrls(
                  attachmentIds,
                );

              // Create a map for quick lookup
              const signedUrlsMap = new Map(
                signedUrls.map((url) => [url.id, url.url]),
              );

              // Merge signed URLs with existing attachment data
              attachmentsWithUrls = messageAttachments.map((att) => ({
                id: att.id,
                url: signedUrlsMap.get(att.s3FileId) ?? att.url ?? '',
                s3FileId: att.s3FileId,
                name: att.name,
                size: att.size,
                mimeType: att.mimeType,
              }));
            }

            return {
              id: item.id,
              type: (item.eventType || item.messageType) as SessionEventType,
              sessionId: item.sessionId,
              messageType: item.messageType as MessageType,
              content: item.content || '',
              senderId: item.senderId || '',
              senderType: item.senderType as UserType,
              senderName,
              readInfo,
              isEdited: item.editedAt !== null,
              isDeleted: item.deletedAt !== null,
              createdAt: item.createdAt.toISOString(),
              modifieddAt: item.modifiedAt.toISOString(),
              attachments: attachmentsWithUrls,
            };
          }),
        );

        return {
          id: session.id,
          status: session.status,
          type: session.sessionType,
          creator: {
            id: creatorInfo.creatorId!,
            userType: creatorInfo.creatorType as UserType,
            name: creatorInfo.creatorName!,
          },
          endChatPromptedAt: session.endChatPromptedAt?.toISOString() ?? null,
          endedAt: session.endChatRespondedAt?.toISOString() ?? null,
          lastActivityAt: session.lastActivityAt?.toISOString() ?? null,
          createdAt: session.createdAt?.toISOString() ?? null,
          modifiedAt: session.modifiedAt?.toISOString() ?? null,
          metadata: session.metadata,
          timeline,
          unreadCount,
          totalMessages: messageCount,
          totalEvents: eventCount,
        };
      }),
    );

    const hasMore = offset + limit < total;

    this.logger.info('User message history retrieved', {
      userId,
      sessionsCount: sessionsWithTimeline.length,
      total,
      hasMore,
    });

    return {
      sessions: sessionsWithTimeline,
      pagination: {
        total,
        limit,
        offset,
        hasMore,
      },
    };
  }

  async getAdminChatHistory(
    payload: GetAdminChatHistoryRequestDto,
    adminId: string,
    isSupervisor: boolean,
  ): Promise<GetAdminChatHistoryResult> {
    const {
      sessionId,
      limit = DEFAULT_PAGINATION.LIMIT,
      offset = DEFAULT_PAGINATION.OFFSET,
    } = payload;

    this.logger.debug('Getting admin chat history', {
      sessionId,
      adminId,
      limit,
      offset,
    });

    // Verify session exists
    const session = await this.sessionRepository.findById(sessionId);
    if (!session) {
      this.logger.warn('Session not found for admin chat history', {
        sessionId,
        adminId,
      });
      throw new SessionNotFoundException();
    }

    const assignmentInfo =
      await this.sessionParticipantRepository.findBySessionAndUser(
        sessionId,
        adminId,
        USER_TYPE.ADMIN,
      );
    if (!assignmentInfo && !isSupervisor) {
      this.logger.warn('Admin not assigned to session for chat history', {
        sessionId,
        adminId,
      });
      throw new AdminChatHistoryProhibitedException(
        'admin not assigned to session',
      );
    }

    // Supervisors can see all history, assigned admins are limited by their assignment period
    const cutoffTime =
      isSupervisor || !assignmentInfo
        ? null
        : assignmentInfo.isCurrentlyAssigned
        ? null
        : assignmentInfo.leftAt;

    const [timeline, total, unreadCount] = await Promise.all([
      this.sessionEventRepository.findAdminChatHistory(
        sessionId,
        adminId,
        cutoffTime,
        limit,
        offset,
      ),
      this.sessionEventRepository.countTimeline(sessionId, cutoffTime),
      this.sessionEventRepository.countUnread(sessionId, adminId, cutoffTime),
    ]);

    const messageIds = timeline
      .filter((row) => row.messageId !== null)
      .map((row) => row.messageId as string);

    const attachmentsMap =
      await this.messageAttachmentRepository.findAttachmentsByMessageIds(
        messageIds,
      );

    return {
      timeline,
      total,
      unreadCount,
      assignmentInfo,
      attachmentsMap,
    };
  }
}

import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';
import { UserType } from '@blackjet/auth';

import { AdminEmitEventService } from '~/modules/chat/infrastructure/services/admin-emit-event.service';
import {
  AdminChatHistoryTimelineDto,
  GetAdminChatHistoryRequestDto,
  GetAdminChatHistoryResponseDto,
} from '~/modules/chat/presentation/dtos/get-admin-chat-history.dto';
import { ValidationService } from '~/modules/chat/infrastructure/services/validation.service';
import {
  AttachmentUrlOutput,
  AttachmentUrlService,
} from '~/modules/chat/infrastructure/services/attachment-url.service';
import { HistoryManagementService } from '~/modules/chat/infrastructure/services/history-management.service';
import {
  DEFAULT_PAGINATION,
  MESSAGE_EVENT_TYPE,
  SESSION_EVENT_TYPE,
  USER_TYPE,
} from '~/modules/chat/domain/constants/chat.constants';
import {
  AttachmentRow,
  TimelineRow,
} from '~/modules/chat/domain/types/admin-chat-history.type';
import { SupervisorService } from '~/modules/chat/infrastructure/services/supervisor.service';

type MessageObject = NonNullable<AdminChatHistoryTimelineDto['message']>;

@Injectable()
export class GetAdminChatHistoryUseCase {
  private readonly logger = new Logger(GetAdminChatHistoryUseCase.name);

  constructor(
    private readonly adminEmitEventService: AdminEmitEventService,
    private readonly validationService: ValidationService,
    private readonly historyManagementService: HistoryManagementService,
    private readonly attachmentUrlService: AttachmentUrlService,
    private readonly supervisorService: SupervisorService,
  ) {}

  /**
   * Get admin chat history
   */
  async execute(
    payload: GetAdminChatHistoryRequestDto,
    socketId: string,
    adminId: string,
  ): Promise<GetAdminChatHistoryResponseDto> {
    const sessionId = payload.sessionId;
    const limit = payload.limit ?? DEFAULT_PAGINATION.LIMIT;
    const offset = payload.offset ?? DEFAULT_PAGINATION.OFFSET;

    this.logger.info(`Getting admin chat history`, { adminId, payload });

    await this.validationService.validateAdminChatHistoryAccess(
      payload.sessionId,
    );

    const isSupervisor = await this.supervisorService.isSupervisor(adminId);

    const {
      timeline: rows,
      total,
      unreadCount,
      assignmentInfo,
      attachmentsMap,
    } = await this.historyManagementService.getAdminChatHistory(
      payload,
      adminId,
      isSupervisor,
    );

    if (!assignmentInfo && !isSupervisor) {
      this.logger.warn('Admin not assigned to session', {
        sessionId: payload.sessionId,
        adminId,
      });
      return {
        success: true,
        sessionId: payload.sessionId,
        timeline: [],
        unreadCount: 0,
        pagination: { total: 0, limit, offset, hasMore: false },
      };
    }

    // Collect all s3FileIds for signed URL generation
    const allS3FileIds = this.collectAllS3FileIds(attachmentsMap);

    // Generate signed URLs in batch
    const signedUrls =
      allS3FileIds.length > 0
        ? await this.attachmentUrlService.generateSignedUrls(allS3FileIds)
        : [];

    // Transform rows to DTOs
    const timeline = rows.map((row) =>
      this.transformRowToDto(row, attachmentsMap, signedUrls),
    );

    const result = {
      success: true,
      sessionId,
      timeline,
      unreadCount,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    };

    await this.adminEmitEventService.adminChatHistory(socketId, result);

    return result;
  }

  private collectAllS3FileIds(
    attachmentsMap: Map<string, AttachmentRow[]>,
  ): string[] {
    const s3FileIds: string[] = [];
    attachmentsMap.forEach((attachments) => {
      attachments.forEach((attachment) => {
        s3FileIds.push(attachment.s3FileId);
      });
    });
    return s3FileIds;
  }

  private transformRowToDto(
    row: TimelineRow,
    attachmentsMap: Map<string, AttachmentRow[]>,
    signedUrls: AttachmentUrlOutput[],
  ): AdminChatHistoryTimelineDto {
    const isMessageEvent =
      row.eventType === SESSION_EVENT_TYPE.TEXT ||
      row.eventType === SESSION_EVENT_TYPE.ATTACHMENT;

    const dto: AdminChatHistoryTimelineDto = {
      id: row.id,
      type: isMessageEvent
        ? MESSAGE_EVENT_TYPE.MESSAGE
        : MESSAGE_EVENT_TYPE.EVENT,
      eventType: row.eventType,
      timestamp: row.createdAt.toISOString(),
    };

    // Build actor info
    const actor = this.buildActorInfo(row);
    if (actor) {
      dto.actor = actor;
    }

    // Build target info
    const target = this.buildTargetInfo(row);
    if (target) {
      dto.target = target;
    }

    // Build message info for message events
    if (isMessageEvent && row.messageId) {
      const attachments = this.buildAttachments(
        row.messageId,
        attachmentsMap,
        signedUrls,
      );

      dto.message = {
        content: row.messageContent ?? '',
        status: row.messageStatus ?? 'SENT',
        isRead: row.isRead,
        editedAt: row.messageEditedAt?.toISOString() ?? null,
        attachments: attachments && attachments.length > 0 ? attachments : null,
      };
    }

    // Build event data for non-message events
    if (!isMessageEvent && row.eventData) {
      dto.eventData = {
        description: this.getEventDescription(row),
        reason: row.eventData?.reason as string | undefined,
        details: row.eventData,
      };
    }

    // Include metadata if present
    if (row.metadata) {
      dto.metadata = row.metadata;
    }

    return dto;
  }

  private buildActorInfo(
    row: TimelineRow,
  ): AdminChatHistoryTimelineDto['actor'] | undefined {
    // Admin actor
    if (row.actorAdminId) {
      const name = this.buildAdminName(
        row.actorAdminFirstName,
        row.actorAdminLastName,
        row.actorName,
      );
      return {
        id: row.actorAdminId,
        name,
        type: USER_TYPE.ADMIN,
      };
    }

    // User actor
    if (row.actorUserId) {
      const name = this.buildUserName(
        row.actorUserFirstName,
        row.actorUserLastName,
        row.actorUserPreferredName,
        row.actorName,
      );
      return {
        id: row.actorUserId,
        name,
        type: USER_TYPE.USER,
      };
    }

    // Public user or system actor (use stored name)
    if (row.actorName) {
      return {
        id:
          row.actorUserId ?? row.actorType === USER_TYPE.PUBLIC ? '' : 'system',
        name: row.actorName,
        type: (row.actorType as UserType) ?? USER_TYPE.PUBLIC,
      };
    }

    return undefined;
  }

  private buildTargetInfo(
    row: TimelineRow,
  ): AdminChatHistoryTimelineDto['target'] | undefined {
    // Admin target
    if (row.targetAdminId) {
      const name = this.buildAdminName(
        row.targetAdminFirstName,
        row.targetAdminLastName,
        row.targetName,
      );
      return {
        id: row.targetAdminId,
        name,
        type: USER_TYPE.ADMIN,
      };
    }

    // User target
    if (row.targetUserId) {
      const name = this.buildUserName(
        row.targetUserFirstName,
        row.targetUserLastName,
        row.targetUserPreferredName,
        row.targetName,
      );
      return {
        id: row.targetUserId,
        name,
        type: USER_TYPE.USER,
      };
    }

    // Public user target
    if (row.targetName) {
      return {
        id: row.targetUserId ?? undefined,
        name: row.targetName,
        type: (row.targetType as UserType) ?? USER_TYPE.PUBLIC,
      };
    }

    return undefined;
  }

  private buildAdminName(
    firstName: string | null,
    lastName: string | null,
    fallbackName: string | null,
  ): string {
    if (firstName) {
      return lastName ? `${firstName} ${lastName}`.trim() : firstName;
    }
    return fallbackName ?? 'Admin';
  }

  private buildUserName(
    firstName: string | null,
    lastName: string | null,
    preferredName: string | null,
    fallbackName: string | null,
  ): string {
    if (preferredName?.trim()) {
      return lastName ? `${preferredName} ${lastName}`.trim() : preferredName;
    }
    if (firstName?.trim()) {
      return lastName ? `${firstName} ${lastName}`.trim() : firstName;
    }
    return fallbackName ?? 'User';
  }

  private buildAttachments(
    messageId: string,
    attachmentsMap: Map<string, AttachmentRow[]>,
    signedUrls: AttachmentUrlOutput[],
  ): MessageObject['attachments'] {
    const attachments = attachmentsMap.get(messageId);
    if (!attachments || attachments.length === 0) {
      return [];
    }

    return attachments.map((attachment) => ({
      id: attachment.id,
      url:
        signedUrls.find((urlObj) => urlObj.id === attachment.s3FileId)?.url ??
        '',
      s3FileId: attachment.s3FileId,
      fileName: attachment.name,
      fileSize: attachment.size,
      mimeType: attachment.mimeType,
    }));
  }

  private getEventDescription(row: TimelineRow): string {
    const actorName = row.actorName ?? 'Someone';
    const targetName = row.targetName;
    const eventData = row.eventData;

    switch (row.eventType) {
      case SESSION_EVENT_TYPE.USER_JOIN:
        return `${actorName} joined the chat`;
      case SESSION_EVENT_TYPE.USER_LEFT:
        return `${actorName} left the chat`;
      case SESSION_EVENT_TYPE.ADMIN_JOINED:
        return `${actorName} joined the session`;
      case SESSION_EVENT_TYPE.ADMIN_LEFT: {
        const leftReasonRaw = eventData?.disconnectReason ?? eventData?.reason;
        const leftReasonStr =
          this.safeStringify(leftReasonRaw) === 'Unknown'
            ? null
            : this.safeStringify(leftReasonRaw);
        return leftReasonStr
          ? `${actorName} left the session: ${leftReasonStr}`
          : `${actorName} left the session`;
      }
      case SESSION_EVENT_TYPE.ENC_CHAT_SESSION:
        return `Chat session ended`;
      default:
        return `Event: ${row.eventType}`;
    }
  }

  private safeStringify(value: unknown, fallback = 'Unknown'): string {
    if (value == null) return fallback;
    if (typeof value === 'string') return value;
    if (typeof value === 'number' || typeof value === 'boolean')
      return String(value);
    try {
      const json = JSON.stringify(value);
      return json === undefined ? fallback : json;
    } catch {
      return fallback;
    }
  }
}

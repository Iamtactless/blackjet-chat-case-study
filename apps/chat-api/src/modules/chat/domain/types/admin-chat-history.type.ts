import { SessionEventType } from '../constants/chat.constants';
import { SessionParticipant } from '../entities/session-participant.entity';

export interface TimelineRow {
  id: string;
  eventType: SessionEventType;
  createdAt: Date;
  actorUserId: string | null;
  actorAdminId: string | null;
  actorName: string | null;
  actorType: string | null;
  actorUserFirstName: string | null;
  actorUserLastName: string | null;
  actorUserPreferredName: string | null;
  actorAdminFirstName: string | null;
  actorAdminLastName: string | null;
  targetUserId: string | null;
  targetAdminId: string | null;
  targetName: string | null;
  targetType: string | null;
  targetUserFirstName: string | null;
  targetUserLastName: string | null;
  targetUserPreferredName: string | null;
  targetAdminFirstName: string | null;
  targetAdminLastName: string | null;
  messageId: string | null;
  messageContent: string | null;
  messageStatus: string | null;
  messageEditedAt: Date | null;
  eventData: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  isRead: boolean;
}

export interface AttachmentRow {
  id: string;
  url: string;
  s3FileId: string;
  name: string;
  size: number;
  mimeType: string;
}

export interface GetAdminChatHistoryResult {
  timeline: TimelineRow[];
  total: number;
  unreadCount: number;
  assignmentInfo: SessionParticipant | null;
  attachmentsMap: Map<string, AttachmentRow[]>;
}

import { MainSchema } from '@blackjet/database';
import { UserType } from '@blackjet/auth';
import { generateUUID } from '@blackjet/uuid';

import { SessionEventType } from '../constants/chat.constants';

export interface SessionEventData {
  content?: string;
  messageType?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentSize?: number;

  // For connection events
  connectionId?: string;
  ipAddress?: string;
  userAgent?: string;
  disconnectReason?: string;
  reconnectAttempt?: number;

  // For admin events
  assignedBy?: string;
  assignmentMethod?: 'manual' | 'automatic' | 'transfer';
  previousAdminId?: string;

  // For session end events
  endReason?: string;
  endedBy?: string;
  duration?: number;
  messageCount?: number;

  // Additional flexible fields
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

export interface SessionEventMetadata {
  clientVersion?: string;
  platform?: string;
  location?: string;
  referrer?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

export class SessionEvent implements MainSchema.NewSessionEvent {
  constructor(
    public readonly id: string,
    public readonly sessionId: string,
    public readonly eventType: SessionEventType,
    public readonly actorUserId: string | null,
    public readonly actorAdminId: string | null,
    public readonly actorName: string | null,
    public readonly actorType: string | null,
    public readonly targetUserId: string | null,
    public readonly targetAdminId: string | null,
    public readonly targetName: string | null,
    public readonly targetType: string | null,
    public readonly messageId: string | null,
    public readonly eventData: SessionEventData | null,
    public readonly metadata: SessionEventMetadata | null,
    public readonly createdAt: Date,
  ) {}

  static fromDb(data: MainSchema.SessionEvent): SessionEvent {
    return new SessionEvent(
      data.id,
      data.sessionId,
      data.eventType,
      data.actorUserId,
      data.actorAdminId,
      data.actorName,
      data.actorType,
      data.targetUserId,
      data.targetAdminId,
      data.targetName,
      data.targetType,
      data.messageId,
      data.eventData,
      data.metadata,
      data.createdAt,
    );
  }

  static create(params: {
    sessionId: string;
    eventType: SessionEventType;
    actorUserId?: string;
    actorAdminId?: string;
    actorName?: string;
    actorType?: UserType | 'system';
    targetUserId?: string;
    targetAdminId?: string;
    targetName?: string;
    targetType?: string;
    messageId?: string;
    eventData?: SessionEventData;
    metadata?: SessionEventMetadata;
  }): SessionEvent {
    return new SessionEvent(
      generateUUID(),
      params.sessionId,
      params.eventType,
      params.actorType === 'user' ? params.actorUserId ?? null : null,
      params.actorType === 'admin' ? params.actorAdminId ?? null : null,
      params.actorName || null,
      params.actorType || null,
      params.targetUserId || null,
      params.targetAdminId || null,
      params.targetName || null,
      params.targetType || null,
      params.messageId || null,
      params.eventData || null,
      params.metadata || null,
      new Date(),
    );
  }
}

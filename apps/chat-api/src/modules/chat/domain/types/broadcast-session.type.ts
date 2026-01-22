import {
  SessionParticipantRole,
  SessionParticipantStatus,
  SessionStatus,
} from '../constants/chat.constants';

export interface SessionQueryResult {
  // Session fields
  sessionId: string;
  status: SessionStatus;
  createdAt: Date | null;
  lastActivityAt: Date;
  isPublicUser: boolean | null;
  publicUserName: string | null;
  publicUserIdentifier: string | null;
  metadata: unknown;
  totalMessages: number;
  lastMessageId: string | null;
  lastMessageAt: Date | null;
  lastMessagePreview: string | null;
  lastMessageSenderType: string | null;
  lastMessageSenderName: string | null;
  // User fields
  userId: string | null;
  userEmail: string | null;
  userFirstName: string | null;
  userMiddleName: string | null;
  userLastName: string | null;
  userPreferredName: string | null;
  userFullLegalName: string | null;
  // User membership fields
  userMembershipId: string | null;
  membershipActivationDate: Date | null;
  membershipEndedAt: Date | null;
  membershipNextRenewalDate: Date | null;
  // Membership plan fields
  membershipName: string | null;
  membershipAdminDisabledAt: Date | null;
  // Device fields
  devicePlatform: string | null;
  deviceId: string | null;
  deviceName: string | null;
}

export interface ParticipantQueryResult {
  oduserId: string | null;
  adminId: string | null;
  role: SessionParticipantRole;
  status: SessionParticipantStatus;
  lastSeenAt: Date | null;
  unreadCount: number;
  adminFirstName: string | null;
  adminLastName: string | null;
  adminEmail: string | null;
}

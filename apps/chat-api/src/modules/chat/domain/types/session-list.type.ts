import {
  SessionParticipantLeftReason,
  SessionParticipantStatus,
  SessionStatus,
} from '../constants/chat.constants';

export interface SessionListRow {
  // Session fields
  sessionId: string;
  sessionStatus: SessionStatus;
  sessionCreatedAt: Date | null;
  lastActivityAt: Date;
  isPublicUser: boolean;
  publicUserIdentifier: string | null;
  publicUserName: string | null;
  createdByUserId: string | null;

  // Denormalized session fields
  totalMessages: number;
  lastMessageId: string | null;
  lastMessageAt: Date | null;
  lastMessagePreview: string | null;
  lastMessageSenderType: string | null;
  lastMessageSenderName: string | null;
  assignedAdminIds: string[];

  // Admin's assignment info
  isCurrentlyAssigned: boolean;
  joinedAt: Date;
  leftAt: Date | null;
  leftReason: SessionParticipantLeftReason | null;
  messagesHandled: number;
  firstResponseAt: Date | null;
  unreadCount: number;

  // User info (for authenticated users)
  userId: string | null;
  userEmail: string | null;
  userFirstName: string | null;
  userMiddleName: string | null;
  userLastName: string | null;
  userPreferredName: string | null;

  // User presence (from customer participant row)
  customerStatus: SessionParticipantStatus | null;
  customerLastSeenAt: Date | null;

  // Membership info
  membershipName: string | null;
  membershipActivationDate: Date | null;
  membershipEndedAt: Date | null;

  // Device info
  devicePlatform: string | null;
  deviceId: string | null;
  deviceName: string | null;
}

export interface SupervisorSessionListRow {
  // Session fields
  sessionId: string;
  sessionStatus: SessionStatus;
  sessionCreatedAt: Date | null;
  lastActivityAt: Date;
  isPublicUser: boolean;
  publicUserIdentifier: string | null;
  publicUserName: string | null;
  createdByUserId: string | null;

  // Denormalized session fields
  totalMessages: number;
  unreadCount: number;
  lastMessageId: string | null;
  lastMessageAt: Date | null;
  lastMessagePreview: string | null;
  lastMessageSenderType: string | null;
  lastMessageSenderName: string | null;
  assignedAdminIds: string[];
  assignedAdminCount: number;
  firstAdminId: string | null;
  firstAdminAssignedAt: Date | null;

  // User info (for authenticated users)
  userId: string | null;
  userEmail: string | null;
  userFirstName: string | null;
  userMiddleName: string | null;
  userLastName: string | null;
  userPreferredName: string | null;

  // User presence (from customer participant row)
  customerStatus: SessionParticipantStatus | null;
  customerLastSeenAt: Date | null;

  // Membership info
  membershipName: string | null;
  membershipActivationDate: Date | null;
  membershipEndedAt: Date | null;

  // Device info
  devicePlatform: string | null;
  deviceId: string | null;
  deviceName: string | null;
}

export interface AdminParticipantRow {
  sessionId: string;
  adminId: string;
  firstName: string;
  lastName: string | null;
  email: string;
  joinedAt: Date;
}

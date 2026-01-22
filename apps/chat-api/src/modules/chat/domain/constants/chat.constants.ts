import { FileChunkConfig } from '../../infrastructure/services/file-chunk-manager.service';

export const DEFAULT_TIMEZONE = 'Australia/Sydney';

export const USER_TYPE = {
  PUBLIC: 'public',
  USER: 'user',
  ADMIN: 'admin',
} as const;

export const CACHE_KEY = {
  PRESENCE: 'presence',
};

export const SESSION_TYPE = {
  CUSTOMER: 'CUSTOMER',
} as const;

export type SessionType = keyof typeof SESSION_TYPE;

export const SESSION_STATUS = {
  ACTIVE: 'ACTIVE',
  RESOLVED: 'RESOLVED',
} as const;

export type SessionStatus = keyof typeof SESSION_STATUS;

export const SESSION_PARTICIPANT_ROLES = {
  CUSTOMER: 'CUSTOMER',
  ADMIN: 'ADMIN',
  SUPERVISOR: 'SUPERVISOR',
} as const;

export type SessionParticipantRole = keyof typeof SESSION_PARTICIPANT_ROLES;

export const SESSION_PARTICIPANT_STATUS = {
  ONLINE: 'ONLINE',
  IDLE: 'IDLE',
  OFFLINE: 'OFFLINE',
} as const;

export type SessionParticipantStatus = keyof typeof SESSION_PARTICIPANT_STATUS;

export const SESSION_PARTICIPANT_LEFT_REASONS = {
  DISCONNECTED: 'DISCONNECTED',
  STATUS_OFFLINE: 'STATUS_OFFLINE',
  MANUALLY_LEFT: 'MANUALLY_LEFT',
  SESSION_RESOLVED: 'SESSION_RESOLVED',
} as const;

export type SessionParticipantLeftReason =
  keyof typeof SESSION_PARTICIPANT_LEFT_REASONS;

export const ADMIN_STATUS = SESSION_PARTICIPANT_STATUS;

export type AdminStatus = SessionParticipantStatus;

export const GATEWAY_NAMESPACE = {
  USER: '/chat/user',
  ADMIN: '/chat/admin',
} as const;

export const SESSION_EVENT_TYPE = {
  TEXT: 'TEXT',
  ATTACHMENT: 'ATTACHMENT',
  USER_JOIN: 'USER_JOIN',
  USER_LEFT: 'USER_LEFT',
  ADMIN_JOINED: 'ADMIN_JOINED',
  ADMIN_LEFT: 'ADMIN_LEFT',
  ADDED_NEW_ADMIN: 'ADDED_NEW_ADMIN',
  END_CHAT_INITIATED: 'END_CHAT_INITIATED',
  END_CHAT_CANCELLED: 'END_CHAT_CANCELED',
  ENC_CHAT_SESSION: 'END_CHAT_SESSION',
  SYSTEM_MESSAGE: 'SYSTEM_MESSAGE',
} as const;

export type SessionEventType =
  (typeof SESSION_EVENT_TYPE)[keyof typeof SESSION_EVENT_TYPE];

export const MESSAGE_EVENT_TYPE = {
  MESSAGE: 'MESSAGE',
  EVENT: 'EVENT',
} as const;

export type MessageEventType =
  (typeof MESSAGE_EVENT_TYPE)[keyof typeof MESSAGE_EVENT_TYPE];

export const ADMIN_PERMISSION = {
  SUPERVISOR: 'chat-supervision',
  CUSTOMER_SERVICE: 'live-chat',
} as const;

export const MESSAGE_STATUS = {
  SENT: 'SENT',
  EDITED: 'EDITED',
  DELETED: 'DELETED',
} as const;

export type MessageStatus = keyof typeof MESSAGE_STATUS;

export const MESSAGE_TYPE = {
  TEXT: 'TEXT',
  ATTACHMENT: 'ATTACHMENT',
  SYSTEM: 'SYSTEM',
} as const;

export type MessageType = keyof typeof MESSAGE_TYPE;

export const MAX_EDIT_MESSAGE_DURATION_MS = 15 * 60 * 1000; // 15 minutes

export const ATTACHMENT_UPLOAD_STATUS = {
  PENDING: 'PENDING',
  UPLOADED: 'UPLOADED',
  FAILED: 'FAILED',
} as const;

export type AttachmentUploadStatus = keyof typeof ATTACHMENT_UPLOAD_STATUS;

export const DEFAULT_FILE_CHUNK_CONFIG: FileChunkConfig = {
  maxFileSize: 25 * 1024 * 1024, // 25MB
  maxChunkSize: 1024 * 1024, // 1MB
  uploadTimeout: 5 * 60 * 1000, // 5 minutes
  progressUpdateThreshold: 5, // 5%
};

export const UPLOAD_FILE_STATUS = {
  UPLOADING: 'uploading',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
} as const;

export type UploadFileStatus =
  (typeof UPLOAD_FILE_STATUS)[keyof typeof UPLOAD_FILE_STATUS];

export const RESPOND_END_CHAT = {
  CONTINUE: 'continue',
  END: 'end',
} as const;

export type RespondEndChat =
  (typeof RESPOND_END_CHAT)[keyof typeof RESPOND_END_CHAT];

export const WORKING_HOURS_LABEL = {
  CUSTOMER_AGENT_WORKING_TIME_START: 'CUSTOMER_AGENT_WORKING_TIME_START',
  CUSTOMER_AGENT_WORKING_TIME_END: 'CUSTOMER_AGENT_WORKING_TIME_END',
} as const;

export const APP_VARIABLE_NAMES = {
  AUTO_END_CHAT_SESSION_INACTIVITY_MINS:
    'AUTO_END_CHAT_SESSION_INACTIVITY_MINS',
  ADMIN_CHAT_HISTORY_LOOKBACK_DAYS: 'ADMIN_CHAT_HISTORY_LOOKBACK_DAYS',
  CUSTOMER_CHAT_OFFLINE_SEND_THRESHOLD_MINS:
    'CUSTOMER_CHAT_OFFLINE_SEND_THRESHOLD_MINS',
} as const;

export const APP_VARIABLE_DEFAULT_VALUES = {
  ADMIN_CHAT_HISTORY_LOOKBACK_DAYS: 30,
} as const;

export const MEMBERSHIP_STATUS = {
  ACTIVE: 'active',
  ENDED: 'ended',
  PENDING_ACTIVATION: 'pending_activation',
  FREE_MEMBER: 'free_member',
  PUBLIC_USER: 'public_user',
} as const;

export type MembershipStatus =
  (typeof MEMBERSHIP_STATUS)[keyof typeof MEMBERSHIP_STATUS];

export const GET_ADMIN_SESSION_LIST_ASSIGNMENT_FILTER = {
  ASSIGNED: 'assigned',
  HISTORY: 'history',
  ALL: 'all',
} as const;

export type GetAdminSessionListAssignmentFilter =
  (typeof GET_ADMIN_SESSION_LIST_ASSIGNMENT_FILTER)[keyof typeof GET_ADMIN_SESSION_LIST_ASSIGNMENT_FILTER];

export const GET_ADMIN_SESSION_LIST_SORT_BY = {
  LAST_ACTIVITY_AT: 'lastActivityAt',
  CREATED_AT: 'createdAt',
  JOINED_AT: 'joinedAt',
  LEFT_AT: 'leftAt',
} as const;

export type GetAdminSessionListSortBy =
  (typeof GET_ADMIN_SESSION_LIST_SORT_BY)[keyof typeof GET_ADMIN_SESSION_LIST_SORT_BY];

export const SORT_DIRECTION = {
  ASC: 'asc',
  DESC: 'desc',
} as const;

export type SortDirection =
  (typeof SORT_DIRECTION)[keyof typeof SORT_DIRECTION];

export const DEFAULT_PAGINATION = {
  LIMIT: 50,
  OFFSET: 0,
} as const;

export const GET_SUPERVISOR_SESSION_LIST_ASSIGNMENT_STATUS = {
  ALL: 'all',
  ASSIGNED: 'assigned',
  UNASSIGNED: 'unassigned',
} as const;

export type GetSupervisorSessionListAssignmentStatus =
  (typeof GET_SUPERVISOR_SESSION_LIST_ASSIGNMENT_STATUS)[keyof typeof GET_SUPERVISOR_SESSION_LIST_ASSIGNMENT_STATUS];

export const GET_SUPERVISOR_SESSION_LIST_SORT_BY = {
  LAST_ACTIVITY_AT: 'lastActivityAt',
  CREATED_AT: 'createdAt',
  TOTAL_MESSAGES: 'totalMessages',
  CUSTOMER_UNREAD_COUNT: 'customerUnreadCount',
} as const;

export type GetSupervisorSessionListSortBy =
  (typeof GET_SUPERVISOR_SESSION_LIST_SORT_BY)[keyof typeof GET_SUPERVISOR_SESSION_LIST_SORT_BY];

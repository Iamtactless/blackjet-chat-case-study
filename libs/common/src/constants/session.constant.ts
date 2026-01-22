export const SESSION_PARTICIPANT_STATUS = {
  ONLINE: 'ONLINE',
  IDLE: 'IDLE',
  OFFLINE: 'OFFLINE',
} as const;

export type SessionParticipantStatus = keyof typeof SESSION_PARTICIPANT_STATUS;

export const SESSION_PARTICIPANT_ROLES = {
  CUSTOMER: 'CUSTOMER',
  ADMIN: 'ADMIN',
  SUPERVISOR: 'SUPERVISOR',
} as const;

export type SessionParticipantRole = keyof typeof SESSION_PARTICIPANT_ROLES;

export const USER_TYPE = {
  PUBLIC: 'public',
  USER: 'user',
  ADMIN: 'admin',
} as const;

export type UserType = keyof typeof USER_TYPE;

export const SESSION_TYPE = {
  CUSTOMER: 'CUSTOMER',
} as const;

export type SessionType = keyof typeof SESSION_TYPE;

export const SESSION_STATUS = {
  ACTIVE: 'ACTIVE',
  RESOLVED: 'RESOLVED',
} as const;

export type SessionStatus = keyof typeof SESSION_STATUS;

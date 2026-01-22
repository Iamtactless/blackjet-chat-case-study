export const PERMISSION = {
  READ: 'read',
  WRITE: 'write',
  NULL: 'null',
} as const;

export type Permission = (typeof PERMISSION)[keyof typeof PERMISSION];

export const CUSTOMER_SERVICE_PERMISSION = 'live-chat';
export const SUPERVISOR_PERMISSION = 'chat-supervision';
